import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CommunityPack } from './community-pack.entity.js';
import type { CreateCommunityPackDto } from './dto/create-community-pack.dto.js';
import { SEED_PACKS } from './community-packs.seed.js';

export interface PackListItem {
  id: string;
  name: string;
  description: string;
  authorDisplayName: string | null;
  questionCount: number;
  tags: string[];
  downloadCount: number;
  createdAt: Date;
}

export interface PackDetail extends PackListItem {
  questions: unknown[];
}

type SortBy = 'newest' | 'popular' | 'name' | 'questions';

@Injectable()
export class CommunityPacksService implements OnModuleInit {
  constructor(
    @InjectRepository(CommunityPack)
    private readonly repo: Repository<CommunityPack>,
  ) {}

  /** Seed curated starter packs once, when the table is still empty. */
  async onModuleInit(): Promise<void> {
    try {
      const count = await this.repo.count();
      if (count > 0) return;
      const rows = SEED_PACKS.map((pack) =>
        this.repo.create({
          name: pack.name,
          description: pack.description,
          tags: pack.tags,
          questionsJson: JSON.stringify(pack.questions),
          questionCount: pack.questions.length,
          author: null,
          authorDisplayName: 'QuizRush Team',
          downloadCount: 0,
        }),
      );
      await this.repo.save(rows);
    } catch {
      // Seeding is best-effort: a DB hiccup at boot must not crash the app.
    }
  }

  async findAll(opts: {
    search?: string;
    tags?: string[];
    sort?: SortBy;
    minQuestions?: number;
    limit?: number;
    offset?: number;
  }): Promise<{ items: PackListItem[]; total: number }> {
    const {
      search,
      tags,
      sort = 'newest',
      minQuestions,
      limit = 20,
      offset = 0,
    } = opts;

    const qb = this.repo.createQueryBuilder('p');

    if (search?.trim()) {
      qb.andWhere('p.name ILIKE :search', { search: `%${search.trim()}%` });
    }

    if (tags?.length) {
      // Filter packs that contain ALL requested tags.
      tags
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
        .forEach((tag, i) => {
          qb.andWhere(`p.tags ILIKE :tag${i}`, { [`tag${i}`]: `%${tag}%` });
        });
    }

    if (minQuestions && minQuestions > 0) {
      qb.andWhere('p.questionCount >= :minQuestions', { minQuestions });
    }

    switch (sort) {
      case 'popular':
        qb.orderBy('p.downloadCount', 'DESC');
        break;
      case 'name':
        qb.orderBy('p.name', 'ASC');
        break;
      case 'questions':
        qb.orderBy('p.questionCount', 'DESC');
        break;
      case 'newest':
      default:
        qb.orderBy('p.createdAt', 'DESC');
        break;
    }

    qb.select([
      'p.id',
      'p.name',
      'p.description',
      'p.authorDisplayName',
      'p.questionCount',
      'p.tags',
      'p.downloadCount',
      'p.createdAt',
    ]);
    qb.skip(offset).take(limit);

    const [rows, total] = await qb.getManyAndCount();
    return {
      total,
      items: rows.map((r) => this.toListItem(r)),
    };
  }

  async findOne(id: string): Promise<PackDetail> {
    const pack = await this.repo.findOne({ where: { id } });
    if (!pack) throw new NotFoundException('Pack not found');
    const questions = JSON.parse(pack.questionsJson) as unknown[];
    return { ...this.toListItem(pack), questions };
  }

  async create(
    dto: CreateCommunityPackDto,
    authorId: string,
    authorDisplayName: string,
  ): Promise<PackDetail> {
    const pack = this.repo.create({
      name: dto.name,
      description: dto.description ?? '',
      tags: (dto.tags ?? '').toLowerCase(),
      questionsJson: JSON.stringify(dto.questions),
      questionCount: dto.questions.length,
      author: { id: authorId },
      authorDisplayName,
      downloadCount: 0,
    });
    const saved = await this.repo.save(pack);
    return this.findOne(saved.id);
  }

  /** Increment download counter and return the full pack. */
  async download(id: string): Promise<PackDetail> {
    const pack = await this.repo.findOne({ where: { id } });
    if (!pack) throw new NotFoundException('Pack not found');
    pack.downloadCount += 1;
    await this.repo.save(pack);
    const questions = JSON.parse(pack.questionsJson) as unknown[];
    return { ...this.toListItem(pack), questions };
  }

  async remove(id: string, userId: string): Promise<void> {
    const pack = await this.repo.findOne({
      where: { id },
      relations: { author: true },
    });
    if (!pack) throw new NotFoundException('Pack not found');
    if (pack.author?.id !== userId) {
      throw new ForbiddenException('You can only delete your own packs');
    }
    await this.repo.remove(pack);
  }

  // ── Private helpers ───────────────────────────────────────────────

  private toListItem(r: CommunityPack): PackListItem {
    return {
      id: r.id,
      name: r.name,
      description: r.description,
      authorDisplayName: r.authorDisplayName,
      questionCount: r.questionCount,
      tags: r.tags
        ? r.tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        : [],
      downloadCount: r.downloadCount,
      createdAt: r.createdAt,
    };
  }
}
