import { expect, it } from "vitest";
import { normalizeTo100, rebalanceAfterChange } from "./weights";

const rows = (...weights: number[]) => weights.map((weightPct, i) => ({ symbol: `S${i}`, weightPct }));
const weights = (list: { weightPct: number }[]) => list.map((row) => row.weightPct);

it("scales to 100", () => {
  expect(weights(normalizeTo100(rows(1, 1, 1)))).toEqual([34, 33, 33]);
  expect(weights(normalizeTo100(rows(0, 0)))).toEqual([100, 0]);
});

it("takes an increase from the other rows but not the priority row", () => {
  expect(weights(rebalanceAfterChange(rows(50, 25, 15, 10), 1, 35, 0))).toEqual([50, 35, 9, 6]);
});

it("gives a decrease to the priority row", () => {
  expect(weights(rebalanceAfterChange(rows(50, 25, 25), 1, 5, 0))).toEqual([70, 5, 25]);
});
