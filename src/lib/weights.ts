import type { Row } from "./types";

// Whole-number weights that always add up to 100.

const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0);

export function rawToInt(value: number) {
  return Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : 0;
}

const withWeights = (rows: Row[], weights: number[]): Row[] =>
  rows.map((row, i) => ({ ...row, weightPct: weights[i] ?? 0 }));

/** Splits a whole number in proportion to `parts`, giving spare units to the largest remainders. */
function split(amount: number, parts: number[]): number[] {
  const total = sum(parts);
  if (total <= 0) return parts.map(() => 0);
  const exact = parts.map((part) => (part * amount) / total);
  const result = exact.map(Math.floor);
  const byRemainder = exact
    .map((x, i) => ({ i, remainder: x - Math.floor(x) }))
    .sort((a, b) => b.remainder - a.remainder);
  for (const { i } of byRemainder.slice(0, amount - sum(result))) result[i]! += 1;
  return result;
}

export function normalizeTo100(rows: Row[]): Row[] {
  const weights = rows.map((row) => rawToInt(row.weightPct));
  if (sum(weights) === 0) return withWeights(rows, rows.map((_, i) => (i === 0 ? 100 : 0)));
  return withWeights(rows, split(100, weights));
}

/** Changes one weight and adjusts the others to match, touching the priority row last. */
export function rebalanceAfterChange(
  rows: Row[],
  changed: number,
  value: number,
  priority: number,
): Row[] {
  const weights = rows.map((row) => rawToInt(row.weightPct));
  const current = weights[changed] ?? 0;
  const others = rows.map((_, i) => i).filter((i) => i !== changed && i !== priority);

  if (value > current) {
    // Taken from the other rows in proportion, but never from the priority row.
    const available = others.map((i) => weights[i]!);
    const taken = Math.min(value - current, 100 - current, sum(available));
    split(taken, available).forEach((amount, k) => (weights[others[k]!]! -= amount));
    weights[changed] = current + taken;
  } else if (changed !== priority) {
    weights[priority]! += current - value;
    weights[changed] = value;
  } else if (others.length > 0) {
    for (let k = 0; k < current - value; k++) weights[others[k % others.length]!]! += 1;
    weights[changed] = value;
  }
  return withWeights(rows, weights);
}
