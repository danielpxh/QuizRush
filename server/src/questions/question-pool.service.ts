import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { QuestionsService, type QuestionRow } from './questions.service.js';

/**
 * Server-side question pool.
 *
 * Keeps 200 questions in memory per "slot" (each unique combination of
 * categoryId × difficulty × type that has been requested). A cron job
 * refills every slot every 10 minutes so the DB is queried on a schedule
 * rather than on every incoming user request.
 *
 * When a request arrives:
 *   1. Pop `amount` questions from the pool for that slot.
 *   2. If the pool drops below the low-water mark, schedule an immediate
 *      background refill (doesn't block the response).
 *   3. If the pool is completely empty (first request or refill in progress),
 *      fall through to a direct DB query so the user is never blocked.
 */
@Injectable()
export class QuestionPoolService implements OnModuleInit {
  private readonly logger = new Logger(QuestionPoolService.name);

  /** Pre-warmed pool size per slot. */
  private readonly POOL_SIZE = 200;
  /** Refill when remaining drops below this. */
  private readonly LOW_WATER = 50;

  /** key → shuffled question array */
  private pools = new Map<string, QuestionRow[]>();
  /** keys currently being refilled (avoid duplicate concurrent fills) */
  private filling = new Set<string>();

  constructor(private readonly questions: QuestionsService) {}

  /** Warm the most common slots on startup so the first requests are instant. */
  async onModuleInit() {
    this.logger.log('Warming question pool on startup…');
    await this.refillAll();
  }

  /** Cron: refill all known slots every 10 minutes. */
  @Cron(CronExpression.EVERY_10_MINUTES)
  async scheduledRefill() {
    this.logger.log('Scheduled question pool refill…');
    await this.refillAll();
  }

  /**
   * Serve `amount` questions for the given filters.
   * Returns from the pool when possible; falls back to a direct DB query
   * only on a cold start before the pool has been filled.
   */
  async serve(
    amount: number,
    categoryId: number,
    difficulty: string,
    type: string,
  ): Promise<QuestionRow[]> {
    const key = this.slotKey(categoryId, difficulty, type);
    const pool = this.pools.get(key) ?? [];

    if (pool.length >= amount) {
      const served = pool.splice(0, amount);
      this.pools.set(key, pool);
      // If pool dipped below the low-water mark, kick off a background refill.
      if (pool.length < this.LOW_WATER) {
        void this.refillSlot(key, categoryId, difficulty, type);
      }
      return served;
    }

    // Pool is empty or not warm yet — query DB directly and refill in background.
    this.logger.warn(`Pool miss for key "${key}", falling through to DB`);
    const rows = await this.questions.find(
      Math.max(amount, this.POOL_SIZE),
      categoryId,
      difficulty,
      type,
    );
    const served = rows.slice(0, amount);
    // Bank the rest for subsequent requests.
    const existing = this.pools.get(key) ?? [];
    this.pools.set(key, uniqueById([...existing, ...rows.slice(amount)]));
    return served;
  }

  // ─── private ─────────────────────────────────────────────────────────────

  private slotKey(categoryId: number, difficulty: string, type: string): string {
    return `${categoryId}|${difficulty}|${type}`;
  }

  /**
   * Refill every slot that has been requested at least once, plus the
   * common default slot (any category / any difficulty / any type).
   */
  private async refillAll(): Promise<void> {
    // Always ensure the most common "any/any/any" slot is warm.
    const defaultSlots: Array<[number, string, string]> = [
      [0, 'any', 'any'],
      [0, 'easy', 'any'],
      [0, 'medium', 'any'],
      [0, 'hard', 'any'],
    ];
    const knownKeys = [...this.pools.keys()];

    // Parse known keys back into tuples.
    const knownSlots: Array<[number, string, string]> = knownKeys.map((k) => {
      const [cat, diff, type] = k.split('|');
      return [Number(cat), diff, type];
    });

    const all = [
      ...defaultSlots,
      ...knownSlots.filter(
        ([c, d, t]) =>
          !defaultSlots.some(([dc, dd, dt]) => dc === c && dd === d && dt === t),
      ),
    ];

    await Promise.all(
      all.map(([cat, diff, type]) =>
        this.refillSlot(this.slotKey(cat, diff, type), cat, diff, type),
      ),
    );
  }

  private async refillSlot(
    key: string,
    categoryId: number,
    difficulty: string,
    type: string,
  ): Promise<void> {
    if (this.filling.has(key)) return; // already in progress
    this.filling.add(key);
    try {
      const rows = await this.questions.find(
        this.POOL_SIZE,
        categoryId,
        difficulty,
        type,
      );
      if (rows.length > 0) {
        // Merge with what's left in the pool so we don't discard unconsumed questions.
        const existing = this.pools.get(key) ?? [];
        // A refill can return rows the pool still holds: never store a question twice.
        this.pools.set(key, shuffle(uniqueById([...existing, ...rows])));
        this.logger.debug(
          `Pool "${key}" refilled: ${this.pools.get(key)!.length} questions ready`,
        );
      }
    } catch (err) {
      this.logger.error(`Failed to refill pool "${key}": ${String(err)}`);
    } finally {
      this.filling.delete(key);
    }
  }
}

function uniqueById(rows: QuestionRow[]): QuestionRow[] {
  return [...new Map(rows.map((r) => [r.id, r])).values()];
}

function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
