import type { Difficulty, Question } from '../types/quiz';

/**
 * Real maths questions for the Mathematics category.
 *
 * Every question is built from random numbers and the answer is worked out by
 * the code, so it cannot be mis-filed or wrong. They work offline too.
 */

export type Rng = () => number;

export const MATH_CATEGORY = 'Science: Mathematics';

interface Draft {
  /** The question as a multiple choice question. */
  question: string;
  /** The right answer, already formatted. */
  answer: string;
  /** Wrong answers to prefer. Missing ones are made up for numbers. */
  wrong?: string[];
  /** The same fact as a true/false statement, given the answer to claim. */
  claim?: (value: string) => string;
}

interface BooleanDraft {
  statement: string;
  truth: boolean;
}

type Maker = (r: Rng) => Draft;

// ── helpers ────────────────────────────────────────────────────────────────

const int = (r: Rng, min: number, max: number) => min + Math.floor(r() * (max - min + 1));
const pick = <T,>(r: Rng, items: readonly T[]): T => items[Math.floor(r() * items.length)];

function shuffled<T>(r: Rng, items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** Numbers use a real minus sign so negatives read well. */
export const fmt = (n: number): string => (n < 0 ? `\u2212${Math.abs(n)}` : String(n));

/** A reduced fraction written as "p/q", or a whole number. */
function frac(p: number, q: number): string {
  const g = gcd(p, q) || 1;
  const [n, d] = [p / g, q / g];
  return d === 1 ? String(n) : `${n}/${d}`;
}

/** Plausible wrong numbers: near misses and the usual slips. */
function nearNumbers(r: Rng, answer: number): string[] {
  const pool = new Set<number>();
  [1, -1, 2, -2, 10, -10, 5, -5, 3, -3].forEach((d) => pool.add(answer + d));
  pool.add(answer * 2);
  if (answer % 2 === 0) pool.add(answer / 2);
  pool.add(-answer);
  const options = [...pool].filter(
    (n) => n !== answer && Number.isFinite(n) && (answer < 0 || n >= 0)
  );
  return shuffled(r, options).slice(0, 6).map(fmt);
}

/** Term such as 12x^3, 6x or 5. */
function term(coef: number, exp: number): string {
  if (exp === 0) return String(coef);
  const power = exp === 1 ? 'x' : `x^${exp}`;
  return `${coef === 1 ? '' : coef}${power}`;
}

const POLYGONS: ReadonlyArray<[string, number]> = [
  ['triangle', 3], ['quadrilateral', 4], ['pentagon', 5], ['hexagon', 6],
  ['heptagon', 7], ['octagon', 8], ['nonagon', 9], ['decagon', 10]
];

const PRIMES = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
const isPrime = (n: number) => {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return true;
};

// ── easy ───────────────────────────────────────────────────────────────────

const easy: Maker[] = [
  (r) => {
    const a = int(r, 10, 99), b = int(r, 10, 99);
    return { question: `What is ${a} + ${b}?`, answer: fmt(a + b), wrong: nearNumbers(r, a + b),
      claim: (v) => `${a} + ${b} = ${v}` };
  },
  (r) => {
    const b = int(r, 10, 60), a = b + int(r, 5, 60);
    return { question: `What is ${a} \u2212 ${b}?`, answer: fmt(a - b), wrong: nearNumbers(r, a - b),
      claim: (v) => `${a} \u2212 ${b} = ${v}` };
  },
  (r) => {
    const a = int(r, 3, 12), b = int(r, 3, 12);
    return { question: `What is ${a} \u00d7 ${b}?`, answer: fmt(a * b), wrong: nearNumbers(r, a * b),
      claim: (v) => `${a} \u00d7 ${b} = ${v}` };
  },
  (r) => {
    const b = int(r, 2, 12), q = int(r, 3, 15);
    return { question: `What is ${b * q} \u00f7 ${b}?`, answer: fmt(q), wrong: nearNumbers(r, q),
      claim: (v) => `${b * q} \u00f7 ${b} = ${v}` };
  },
  (r) => {
    const n = int(r, 2, 15);
    return { question: `What is ${n} squared?`, answer: fmt(n * n), wrong: nearNumbers(r, n * n),
      claim: (v) => `${n} squared is ${v}` };
  },
  (r) => {
    const total = int(r, 1, 20) * 20, p = pick(r, [10, 25, 50]);
    const ans = (total * p) / 100;
    return { question: `What is ${p}% of ${total}?`, answer: fmt(ans), wrong: nearNumbers(r, ans),
      claim: (v) => `${p}% of ${total} is ${v}` };
  },
  (r) => {
    const w = int(r, 3, 15), h = int(r, 3, 15);
    return { question: `A rectangle is ${w} cm wide and ${h} cm long. What is its area in cm\u00b2?`,
      answer: fmt(w * h), wrong: nearNumbers(r, w * h),
      claim: (v) => `A ${w} cm by ${h} cm rectangle has an area of ${v} cm\u00b2` };
  },
  (r) => {
    const s = int(r, 3, 20);
    return { question: `A square has sides of ${s} cm. What is its perimeter in cm?`,
      answer: fmt(4 * s), wrong: nearNumbers(r, 4 * s),
      claim: (v) => `A square with ${s} cm sides has a perimeter of ${v} cm` };
  },
  (r) => {
    const [name, sides] = pick(r, POLYGONS);
    return { question: `How many sides does a ${name} have?`, answer: fmt(sides),
      wrong: nearNumbers(r, sides), claim: (v) => `A ${name} has ${v} sides` };
  },
  (r) => {
    const a = int(r, 1, 30), d = int(r, 2, 9);
    return { question: `What number comes next: ${a}, ${a + d}, ${a + 2 * d}, ${a + 3 * d}, ...?`,
      answer: fmt(a + 4 * d), wrong: nearNumbers(r, a + 4 * d),
      claim: (v) => `The number after ${a}, ${a + d}, ${a + 2 * d}, ${a + 3 * d} is ${v}` };
  },
  (r) => {
    const n = int(r, 1000, 9999), place = pick(r, [10, 100] as const);
    const ans = Math.round(n / place) * place;
    return { question: `Round ${n} to the nearest ${place}.`, answer: fmt(ans),
      wrong: [fmt(Math.floor(n / place) * place), fmt(Math.ceil(n / place) * place + place),
              fmt(ans + place), fmt(ans - place)].filter((v) => v !== fmt(ans)),
      claim: (v) => `${n} rounded to the nearest ${place} is ${v}` };
  },
  (r) => {
    const w = int(r, 3, 15), h = int(r, 3, 15);
    return { question: `A rectangle is ${w} cm wide and ${h} cm long. What is its perimeter in cm?`,
      answer: fmt(2 * (w + h)), wrong: [fmt(w * h), fmt(w + h), ...nearNumbers(r, 2 * (w + h))]
        .filter((v) => v !== fmt(2 * (w + h))),
      claim: (v) => `A ${w} cm by ${h} cm rectangle has a perimeter of ${v} cm` };
  }
];

// ── medium ─────────────────────────────────────────────────────────────────

const medium: Maker[] = [
  (r) => {
    const a = int(r, 2, 9), x = pick(r, [-9, -7, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9, 11]);
    const b = int(r, 1, 20), c = a * x + b;
    return { question: `Solve for x: ${a}x + ${b} = ${c}`, answer: fmt(x), wrong: nearNumbers(r, x),
      claim: (v) => `If ${a}x + ${b} = ${c}, then x = ${v}` };
  },
  (r) => {
    const total = int(r, 2, 25) * 20, p = pick(r, [15, 20, 30, 40, 60, 75, 80]);
    const ans = (total * p) / 100;
    return { question: `What is ${p}% of ${total}?`, answer: fmt(ans), wrong: nearNumbers(r, ans),
      claim: (v) => `${p}% of ${total} is ${v}` };
  },
  (r) => {
    const price = int(r, 2, 25) * 20, p = pick(r, [10, 20, 25, 50]);
    const ans = (price * (100 + p)) / 100;
    return { question: `A price of $${price} goes up by ${p}%. What is the new price in dollars?`,
      answer: fmt(ans), wrong: [fmt(price + p), fmt(price * p / 100), ...nearNumbers(r, ans)]
        .filter((v) => v !== fmt(ans)),
      claim: (v) => `A $${price} price that rises by ${p}% becomes $${v}` };
  },
  (r) => {
    let b = int(r, 4, 20);
    const h = int(r, 3, 16);
    if ((b * h) % 2) b += 1;
    return { question: `What is the area of a triangle with base ${b} and height ${h}?`,
      answer: fmt((b * h) / 2), wrong: [fmt(b * h), ...nearNumbers(r, (b * h) / 2)]
        .filter((v) => v !== fmt((b * h) / 2)),
      claim: (v) => `A triangle with base ${b} and height ${h} has an area of ${v}` };
  },
  (r) => {
    const rad = int(r, 2, 12);
    return { question: `What is the area of a circle with radius ${rad}?`, answer: `${rad * rad}\u03c0`,
      wrong: [`${2 * rad}\u03c0`, `${rad}\u03c0`, `${rad * rad * 2}\u03c0`, `${rad * rad + 1}\u03c0`],
      claim: (v) => `A circle with radius ${rad} has an area of ${v}` };
  },
  (r) => {
    const rad = int(r, 2, 12);
    return { question: `What is the circumference of a circle with radius ${rad}?`, answer: `${2 * rad}\u03c0`,
      wrong: [`${rad}\u03c0`, `${rad * rad}\u03c0`, `${4 * rad}\u03c0`, `${2 * rad + 2}\u03c0`],
      claim: (v) => `A circle with radius ${rad} has a circumference of ${v}` };
  },
  (r) => {
    const a = int(r, 2, 9), b = int(r, 2, 9), c = int(r, 2, 9);
    return { question: `What is ${a} + ${b} \u00d7 ${c}?`, answer: fmt(a + b * c),
      wrong: [fmt((a + b) * c), ...nearNumbers(r, a + b * c)].filter((v) => v !== fmt(a + b * c)),
      claim: (v) => `${a} + ${b} \u00d7 ${c} = ${v}` };
  },
  (r) => {
    const a = int(r, 2, 9), b = int(r, 2, 9), c = int(r, 2, 9), d = int(r, 1, 12);
    const ans = (a + b) * c - d;
    return { question: `What is (${a} + ${b}) \u00d7 ${c} \u2212 ${d}?`, answer: fmt(ans),
      wrong: [fmt(a + b * c - d), ...nearNumbers(r, ans)].filter((v) => v !== fmt(ans)),
      claim: (v) => `(${a} + ${b}) \u00d7 ${c} \u2212 ${d} = ${v}` };
  },
  (r) => {
    const [base, exp] = pick(r, [[2, 5], [2, 6], [2, 7], [2, 8], [2, 10], [3, 3], [3, 4], [3, 5], [4, 3], [5, 3], [6, 3], [10, 4]] as const);
    const ans = base ** exp;
    return { question: `What is ${base}^${exp}?`, answer: fmt(ans),
      wrong: [fmt(base * exp), fmt(base ** (exp - 1)), fmt(base ** (exp + 1)), ...nearNumbers(r, ans)]
        .filter((v) => v !== fmt(ans)),
      claim: (v) => `${base}^${exp} = ${v}` };
  },
  (r) => {
    const n = int(r, 11, 25);
    return { question: `What is the square root of ${n * n}?`, answer: fmt(n), wrong: nearNumbers(r, n),
      claim: (v) => `The square root of ${n * n} is ${v}` };
  },
  (r) => {
    const n = pick(r, [3, 4, 5, 6, 7, 8, 9, 10]);
    return { question: `What is the cube root of ${n ** 3}?`, answer: fmt(n), wrong: nearNumbers(r, n),
      claim: (v) => `The cube root of ${n ** 3} is ${v}` };
  },
  (r) => {
    const g = int(r, 2, 12);
    const [m, n] = pick(r, [[2, 3], [3, 4], [3, 5], [4, 5], [5, 7], [2, 5], [3, 7], [4, 7], [5, 6]] as const);
    return { question: `What is the greatest common factor of ${g * m} and ${g * n}?`, answer: fmt(g),
      wrong: [fmt(g * m * n), fmt(g * m), fmt(g * n), fmt(1), fmt(g + 1), fmt(g * 2)].filter((v) => v !== fmt(g)),
      claim: (v) => `The greatest common factor of ${g * m} and ${g * n} is ${v}` };
  },
  (r) => {
    const [m, n] = pick(r, [[3, 4], [4, 5], [3, 5], [5, 6], [4, 9], [6, 7], [8, 9], [5, 7], [3, 8]] as const);
    return { question: `What is the lowest common multiple of ${m} and ${n}?`, answer: fmt(m * n),
      wrong: nearNumbers(r, m * n), claim: (v) => `The lowest common multiple of ${m} and ${n} is ${v}` };
  },
  (r) => {
    const nums = Array.from({ length: 4 }, () => int(r, 2, 20));
    const sum = nums.reduce((a, b) => a + b, 0);
    const fix = (4 - (sum % 4)) % 4;
    nums[3] += fix;
    const mean = nums.reduce((a, b) => a + b, 0) / 4;
    return { question: `What is the mean of ${nums.join(', ')}?`, answer: fmt(mean),
      wrong: nearNumbers(r, mean), claim: (v) => `The mean of ${nums.join(', ')} is ${v}` };
  },
  (r) => {
    const base = shuffled(r, Array.from({ length: 30 }, (_, i) => i + 1)).slice(0, 5);
    const median = [...base].sort((a, b) => a - b)[2];
    return { question: `What is the median of ${base.join(', ')}?`, answer: fmt(median),
      wrong: shuffled(r, base.filter((n) => n !== median)).slice(0, 3).map(fmt),
      claim: (v) => `The median of ${base.join(', ')} is ${v}` };
  },
  (r) => {
    const red = int(r, 1, 9), blue = int(r, 1, 9);
    const total = red + blue;
    return { question: `A bag holds ${red} red and ${blue} blue marbles. What is the chance of picking a red one?`,
      answer: frac(red, total),
      wrong: [frac(blue, total), frac(red, blue), frac(1, total), frac(red, total + 1), frac(total, red)],
      claim: (v) => `The chance of picking red from ${red} red and ${blue} blue marbles is ${v}` };
  },
  (r) => {
    const [name, sides] = pick(r, POLYGONS.slice(1));
    const ans = (sides - 2) * 180;
    return { question: `What is the sum of the interior angles of a ${name}?`, answer: `${ans}\u00b0`,
      wrong: [`${ans + 180}\u00b0`, `${ans - 180}\u00b0`, `${sides * 180}\u00b0`, `${sides * 90}\u00b0`],
      claim: (v) => `The interior angles of a ${name} add up to ${v}` };
  },
  (r) => {
    const [a, b, c] = pick(r, [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29]] as const);
    const k = pick(r, [1, 2, 3] as const);
    return { question: `A right triangle has legs of length ${a * k} and ${b * k}. How long is the hypotenuse?`,
      answer: fmt(c * k), wrong: [fmt((a + b) * k), fmt(c * k + 1), fmt(c * k - 1), fmt(a * k * 2)],
      claim: (v) => `A right triangle with legs ${a * k} and ${b * k} has hypotenuse ${v}` };
  },
  (r) => {
    const m = pick(r, [-4, -3, -2, -1, 2, 3, 4, 5]);
    const x1 = int(r, -3, 3), y1 = int(r, -5, 5), dx = int(r, 1, 4);
    const pts = `(${fmt(x1)}, ${fmt(y1)}) and (${fmt(x1 + dx)}, ${fmt(y1 + m * dx)})`;
    return { question: `What is the slope of the line through ${pts}?`,
      answer: fmt(m), wrong: [fmt(-m), ...nearNumbers(r, m)].filter((v) => v !== fmt(m)),
      claim: (v) => `The line through ${pts} has slope ${v}` };
  },
  (r) => {
    const n = int(r, 4, 8);
    const ans = Array.from({ length: n }, (_, i) => i + 1).reduce((a, b) => a * b, 1);
    return { question: `What is ${n}! (${n} factorial)?`, answer: fmt(ans),
      wrong: [fmt(ans / n), fmt(ans * n), fmt(n * n), fmt(n * (n + 1) / 2)].filter((v) => v !== fmt(ans)),
      claim: (v) => `${n}! = ${v}` };
  },
  (r) => {
    const n = int(r, 5, 12);
    const ans = (n * (n - 1)) / 2;
    return { question: `How many different pairs can be chosen from ${n} people?`, answer: fmt(ans),
      wrong: [fmt(n * (n - 1)), fmt(n * 2), fmt(n * n), ...nearNumbers(r, ans)].filter((v) => v !== fmt(ans)),
      claim: (v) => `${v} different pairs can be chosen from ${n} people` };
  },
  (r) => {
    const a = int(r, 2, 6), b = int(r, 2, 6);
    return { question: `Simplify: x^${a} \u00d7 x^${b}`, answer: `x^${a + b}`,
      wrong: [`x^${a * b}`, `x^${Math.abs(a - b) || a + b + 1}`, `x^${a + b + 1}`, `2x^${a + b}`],
      claim: (v) => `x^${a} \u00d7 x^${b} = ${v}` };
  },
  (r) => {
    const a = int(r, 30, 80), b = int(r, 20, 70);
    const ans = 180 - a - b;
    return { question: `Two angles of a triangle are ${a}\u00b0 and ${b}\u00b0. What is the third angle?`,
      answer: `${ans}\u00b0`, wrong: [`${360 - a - b}\u00b0`, `${ans + 10}\u00b0`, `${ans - 10}\u00b0`, `${90 - a}\u00b0`],
      claim: (v) => `A triangle with angles ${a}\u00b0 and ${b}\u00b0 has a third angle of ${v}` };
  },
  (r) => {
    const n = pick(r, [51, 57, 87, 91, 119, 133, 143, 161, 187, 209]);
    const p = pick(r, PRIMES);
    const others = shuffled(r, [51, 57, 87, 91, 119, 133, 143, 161, 187, 209].filter((x) => x !== n)).slice(0, 3);
    return { question: 'Which of these numbers is prime?', answer: fmt(p), wrong: others.map(fmt) };
  }
];

// ── hard ───────────────────────────────────────────────────────────────────

const hard: Maker[] = [
  (r) => {
    let r1 = 0, r2 = 0;
    do { r1 = int(r, -9, 9); r2 = int(r, -9, 9); } while (!r1 || !r2 || Math.abs(r1) === Math.abs(r2));
    const b = -(r1 + r2), c = r1 * r2;
    const eq = `x\u00b2 ${b < 0 ? '\u2212' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}x ${c < 0 ? '\u2212' : '+'} ${Math.abs(c)} = 0`;
    const show = (p: number, q: number) => {
      const [lo, hi] = [p, q].sort((x, y) => x - y);
      return `x = ${fmt(lo)} or x = ${fmt(hi)}`;
    };
    return { question: `What are the solutions of ${eq}?`, answer: show(r1, r2),
      wrong: [show(-r1, -r2), show(r1, -r2), show(-r1, r2)],
      claim: (v) => `The solutions of ${eq} are ${v}` };
  },
  (r) => {
    const a = int(r, 2, 9), n = int(r, 2, 6);
    const ans = term(a * n, n - 1);
    return { question: `What is the derivative of ${term(a, n)}?`, answer: ans,
      wrong: [term(a, n - 1), term(a * n, n), term(n, n - 1), term(a * (n - 1), n - 1), term(a * n + a, n - 1)]
        .filter((v) => v !== ans),
      claim: (v) => `The derivative of ${term(a, n)} is ${v}` };
  },
  (r) => {
    const k = int(r, 1, 5) * 2, upper = int(r, 2, 6);
    const ans = (k * upper * upper) / 2;
    return { question: `What is the integral of ${k}x from x = 0 to x = ${upper}?`, answer: fmt(ans),
      wrong: [fmt(k * upper), fmt(ans * 2), fmt(ans + k), fmt(upper * upper)].filter((v) => v !== fmt(ans)),
      claim: (v) => `The integral of ${k}x from 0 to ${upper} is ${v}` };
  },
  (r) => {
    const [base, exp] = pick(r, [[2, 5], [2, 6], [2, 8], [3, 3], [3, 4], [5, 3], [10, 2], [10, 3], [4, 3]] as const);
    return { question: `What is log base ${base} of ${base ** exp}?`, answer: fmt(exp),
      wrong: [fmt(base), fmt(base ** exp / base), fmt(exp + 1), fmt(exp - 1)].filter((v) => v !== fmt(exp)),
      claim: (v) => `log base ${base} of ${base ** exp} is ${v}` };
  },
  (r) => {
    const n = pick(r, [10, 20, 30, 40, 50, 60, 80, 100]);
    const ans = (n * (n + 1)) / 2;
    return { question: `What is the sum of the whole numbers from 1 to ${n}?`, answer: fmt(ans),
      wrong: [fmt(n * n), fmt(ans + n), fmt(ans - n), fmt(n * (n - 1) / 2)].filter((v) => v !== fmt(ans)),
      claim: (v) => `1 + 2 + ... + ${n} = ${v}` };
  },
  (r) => {
    const n = int(r, 4, 10);
    return { question: `What is the sum of the first ${n} terms of 1, 2, 4, 8, ...?`, answer: fmt(2 ** n - 1),
      wrong: [fmt(2 ** n), fmt(2 ** n + 1), fmt(2 ** (n - 1)), fmt(2 ** n - 2)],
      claim: (v) => `The first ${n} terms of 1, 2, 4, 8, ... add up to ${v}` };
  },
  (r) => {
    const n = int(r, 5, 60);
    const ans = ['1', 'i', '\u22121', '\u2212i'][n % 4];
    return { question: `What is i^${n}, where i is the imaginary unit?`, answer: ans,
      wrong: ['1', 'i', '\u22121', '\u2212i'].filter((v) => v !== ans),
      claim: (v) => `i^${n} = ${v}` };
  },
  (r) => {
    const m = int(r, 3, 13), a = int(r, 50, 500);
    return { question: `What is ${a} mod ${m}? (the remainder when ${a} is divided by ${m})`,
      answer: fmt(a % m), wrong: shuffled(r, Array.from({ length: m }, (_, i) => i).filter((i) => i !== a % m)).slice(0, 4).map(fmt),
      claim: (v) => `${a} mod ${m} = ${v}` };
  },
  (r) => {
    const a = int(r, 1, 9), b = int(r, 1, 9), c = int(r, 1, 9), d = int(r, 1, 9);
    const det = a * d - b * c;
    return { question: `What is the determinant of the matrix [[${a}, ${b}], [${c}, ${d}]]?`, answer: fmt(det),
      wrong: [fmt(a * d + b * c), fmt(b * c - a * d), fmt(a * d), ...nearNumbers(r, det)].filter((v) => v !== fmt(det)),
      claim: (v) => `The determinant of [[${a}, ${b}], [${c}, ${d}]] is ${v}` };
  },
  (r) => {
    const [name, sides] = pick(r, POLYGONS.slice(3));
    const ans = (sides * (sides - 3)) / 2;
    return { question: `How many diagonals does a ${name} have?`, answer: fmt(ans),
      wrong: [fmt(sides * (sides - 3)), fmt(sides), fmt(sides * (sides - 1) / 2), ...nearNumbers(r, ans)]
        .filter((v) => v !== fmt(ans)),
      claim: (v) => `A ${name} has ${v} diagonals` };
  },
  (r) => {
    const k = int(r, 2, 9);
    return { question: `Expand (x + ${k})\u00b2.`, answer: `x\u00b2 + ${2 * k}x + ${k * k}`,
      wrong: [`x\u00b2 + ${k * k}`, `x\u00b2 + ${k}x + ${k * k}`, `x\u00b2 + ${2 * k}x + ${2 * k}`, `x\u00b2 + ${2 * k}x`],
      claim: (v) => `(x + ${k})\u00b2 = ${v}` };
  },
  (r) => {
    const table: ReadonlyArray<[string, string]> = [
      ['sin 30\u00b0', '1/2'], ['cos 60\u00b0', '1/2'], ['sin 90\u00b0', '1'], ['cos 0\u00b0', '1'],
      ['tan 45\u00b0', '1'], ['cos 90\u00b0', '0'], ['sin 0\u00b0', '0'], ['cos 180\u00b0', '\u22121'],
      ['sin 45\u00b0', '\u221a2/2'], ['cos 30\u00b0', '\u221a3/2'], ['sin 60\u00b0', '\u221a3/2'], ['tan 60\u00b0', '\u221a3']
    ];
    const [name, value] = pick(r, table);
    const all = ['0', '1/2', '1', '\u221a2/2', '\u221a3/2', '\u221a3', '\u22121'];
    return { question: `What is the exact value of ${name}?`, answer: value,
      wrong: all.filter((v) => v !== value), claim: (v) => `${name} = ${v}` };
  }
];

const BY_LEVEL: Record<Difficulty, Maker[]> = { easy, medium, hard };

// ── true/false only ───────────────────────────────────────────────────────

const statements: Array<(r: Rng) => BooleanDraft> = [
  (r) => {
    const n = int(r, 10, 200);
    return { statement: `${n} is an even number.`, truth: n % 2 === 0 };
  },
  (r) => {
    const n = int(r, 12, 120);
    return { statement: `${n} is divisible by 3.`, truth: n % 3 === 0 };
  },
  (r) => {
    const n = int(r, 10, 99);
    return { statement: `${n} is a prime number.`, truth: isPrime(n) };
  },
  () => ({ statement: 'The angles of any triangle add up to 180\u00b0.', truth: true }),
  () => ({ statement: 'The angles of any triangle add up to 360\u00b0.', truth: false }),
  () => ({ statement: 'A negative number multiplied by a negative number is positive.', truth: true }),
  () => ({ statement: 'Zero is a prime number.', truth: false }),
  () => ({ statement: 'Every square has four equal sides.', truth: true }),
  () => ({ statement: 'A rectangle that is not a square has four equal sides.', truth: false })
];

// ── building questions ────────────────────────────────────────────────────

let seq = 0;

function toQuestion(
  r: Rng,
  level: Difficulty,
  type: 'multiple' | 'boolean',
  make: Maker
): Question | null {
  const draft = make(r);
  if (type === 'multiple') {
    const wrong = [...new Set(draft.wrong ?? [])].filter((w) => w !== draft.answer);
    if (wrong.length < 3) return null;
    return {
      id: `m_${seq++}`,
      category: MATH_CATEGORY,
      type: 'multiple',
      difficulty: level,
      question: draft.question,
      correctAnswer: draft.answer,
      answers: shuffled(r, [draft.answer, ...shuffled(r, wrong).slice(0, 3)])
    };
  }
  if (!draft.claim) return null;
  const wrong = [...new Set(draft.wrong ?? [])].filter((w) => w !== draft.answer);
  const makeTrue = r() < 0.5 || wrong.length === 0;
  const shown = makeTrue ? draft.answer : pick(r, wrong);
  return {
    id: `m_${seq++}`,
    category: MATH_CATEGORY,
    type: 'boolean',
    difficulty: level,
    question: `True or false: ${draft.claim(shown)}.`,
    correctAnswer: makeTrue ? 'True' : 'False',
    answers: ['True', 'False']
  };
}

function toStatement(r: Rng, level: Difficulty, make: (r: Rng) => BooleanDraft): Question {
  const s = make(r);
  return {
    id: `m_${seq++}`,
    category: MATH_CATEGORY,
    type: 'boolean',
    difficulty: level,
    question: `True or false: ${s.statement}`,
    correctAnswer: s.truth ? 'True' : 'False',
    answers: ['True', 'False']
  };
}

export interface MathOptions {
  difficulty: Difficulty | 'any';
  type: 'multiple' | 'boolean' | 'any';
}

/** Make `amount` different maths questions matching the options. */
export function generateMathQuestions(
  amount: number,
  options: MathOptions = { difficulty: 'any', type: 'any' },
  r: Rng = Math.random
): Question[] {
  const out: Question[] = [];
  const seen = new Set<string>();
  let guard = 0;
  while (out.length < amount && guard++ < amount * 40 + 200) {
    const level: Difficulty =
      options.difficulty === 'any'
        ? pick(r, ['easy', 'easy', 'medium', 'medium', 'medium', 'hard', 'hard'] as Difficulty[])
        : options.difficulty;
    const type: 'multiple' | 'boolean' =
      options.type === 'any' ? (r() < 0.8 ? 'multiple' : 'boolean') : options.type;

    let q: Question | null;
    if (type === 'boolean' && r() < 0.2) {
      q = toStatement(r, level, pick(r, statements));
    } else {
      q = toQuestion(r, level, type, pick(r, BY_LEVEL[level]));
    }
    if (!q || seen.has(q.question)) continue;
    seen.add(q.question);
    out.push(q);
  }
  return out;
}
