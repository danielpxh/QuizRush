import type { CustomPack, CustomQuestion, Question } from '../types/quiz';

let seq = 0;
function uid(prefix: string): string {
  seq += 1;
  return `${prefix}_${Date.now().toString(36)}_${seq}`;
}

export function newPack(name: string): CustomPack {
  const now = Date.now();
  return {
    id: uid('pack'),
    name: name.trim() || 'Untitled pack',
    createdAt: now,
    updatedAt: now,
    questions: [],
  };
}

export function newQuestion(): CustomQuestion {
  return {
    id: uid('cq'),
    type: 'multiple',
    difficulty: 'easy',
    question: '',
    correctAnswer: '',
    incorrectAnswers: ['', '', ''],
  };
}

/** Insert or replace a pack by id, stamping updatedAt. Returns a new array. */
export function upsertPack(packs: CustomPack[], pack: CustomPack): CustomPack[] {
  const stamped = { ...pack, updatedAt: Date.now() };
  const idx = packs.findIndex((p) => p.id === pack.id);
  if (idx === -1) return [stamped, ...packs];
  const next = [...packs];
  next[idx] = stamped;
  return next;
}

export function deletePack(packs: CustomPack[], id: string): CustomPack[] {
  return packs.filter((p) => p.id !== id);
}

/** A question is playable if it has text, a correct answer, and (for multiple) at least one wrong answer. */
export function isQuestionComplete(q: CustomQuestion): boolean {
  if (!q.question.trim() || !q.correctAnswer.trim()) return false;
  if (q.type === 'boolean') return true;
  return q.incorrectAnswers.some((a) => a.trim().length > 0);
}

/** Count the questions in a pack that are actually playable. */
export function playableCount(pack: CustomPack): number {
  return pack.questions.filter(isQuestionComplete).length;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Convert a pack into a shuffled set of playable Question objects, dropping
 * incomplete entries and empty incorrect answers.
 */
export function packToQuestions(pack: CustomPack): Question[] {
  const complete = pack.questions.filter(isQuestionComplete);
  return shuffle(complete).map((q) => {
    const correct = q.correctAnswer.trim();
    if (q.type === 'boolean') {
      return {
        id: q.id,
        category: pack.name,
        type: 'boolean' as const,
        difficulty: q.difficulty,
        question: q.question.trim(),
        correctAnswer: correct,
        answers: ['True', 'False'],
      };
    }
    const incorrect = q.incorrectAnswers
      .map((a) => a.trim())
      .filter((a) => a.length > 0);
    return {
      id: q.id,
      category: pack.name,
      type: 'multiple' as const,
      difficulty: q.difficulty,
      question: q.question.trim(),
      correctAnswer: correct,
      answers: shuffle([correct, ...incorrect]),
    };
  });
}
