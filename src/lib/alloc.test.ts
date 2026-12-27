import { describe, expect, it } from "vitest";
import { allocate, priceHoldings, type Holding } from "./alloc";
import type { Currency, Quotes } from "./types";

const holding = (symbol: string, priceCad: number, weight: number): Holding => ({ symbol, priceCad, weight });
const ok = (price: number, currency: Currency = "CAD") =>
  ({ status: "ok", quote: { resolved: "", price, currency } }) as const;
const shares = (...args: Parameters<typeof allocate>) =>
  Object.fromEntries(allocate(...args).purchases.map((p) => [p.symbol, p.shares]));

describe("priceHoldings", () => {
  const rows = [
    { symbol: " a ", weightPct: 50 },
    { symbol: "B", weightPct: 50 },
  ];

  it("waits for every price instead of dropping a holding", () => {
    expect(priceHoldings(rows, { A: ok(10) }, 1.4, false).status).toBe("loading");
  });

  it("stops and says which price failed", () => {
    const quotes: Quotes = { A: ok(10), B: { status: "error", message: "No listing found for B." } };
    expect(priceHoldings(rows, quotes, 1.4, false)).toMatchObject({
      status: "blocked",
      reason: "quote",
      message: "No listing found for B.",
    });
  });

  it("never guesses the exchange rate", () => {
    const quotes = { A: ok(10), B: ok(10, "USD") };
    expect(priceHoldings(rows, quotes, null, false).status).toBe("loading");
    expect(priceHoldings(rows, quotes, null, true)).toMatchObject({ status: "blocked", reason: "fx" });
    expect(priceHoldings(rows, { A: ok(10), B: ok(10) }, null, true).status).toBe("ready");
  });

  it("converts USD prices", () => {
    expect(priceHoldings(rows, { A: ok(10), B: ok(10, "USD") }, 1.4, false)).toEqual({
      status: "ready",
      holdings: [holding("A", 10, 50), holding("B", 14, 50)],
    });
  });

  it("ignores rows at 0%, and joins repeated symbols", () => {
    const repeated = [...rows, { symbol: "A", weightPct: 20 }, { symbol: "", weightPct: 0 }];
    expect(priceHoldings(repeated, { A: ok(10), B: ok(10) }, null, false)).toMatchObject({
      holdings: [holding("A", 10, 70), holding("B", 10, 50)],
    });
  });

  it("asks for a symbol when a weighted row has none", () => {
    expect(priceHoldings([{ symbol: "", weightPct: 100 }], {}, 1.4, false)).toMatchObject({
      reason: "symbol",
    });
  });
});

describe("allocate", () => {
  it("never buys a 0% holding, even with priority", () => {
    const holdings = [holding("A", 400, 100), holding("Z", 10, 0)];
    expect(shares(750, holdings, { priority: "Z" })).toEqual({ A: 1, Z: 0 });
  });

  it("buys at most one extra of each with leftover cash", () => {
    const holdings = [holding("A", 400, 50), holding("B", 10, 10), holding("C", 290, 40)];
    expect(shares(750, holdings, { priority: "A" })).toEqual({ A: 0, B: 8, C: 2 });
  });

  it("gives leftover cash to the priority holding first", () => {
    const holdings = [holding("A", 60, 60), holding("B", 70, 40)];
    expect(shares(170, holdings)).toEqual({ A: 2, B: 0 });
    expect(shares(170, holdings, { priority: "B" })).toEqual({ A: 1, B: 1 });
  });

  it("accounts for every dollar", () => {
    const { purchases, spent, leftover } = allocate(750, [holding("A", 33.33, 70), holding("B", 19.19, 30)]);
    expect(purchases.reduce((sum, p) => sum + p.cost, 0)).toBeCloseTo(spent);
    expect(spent + leftover).toBeCloseTo(750);
  });

  it("doesn't lose a share to rounding error", () => {
    expect(shares(0.3, [holding("A", 0.1, 100)])).toEqual({ A: 3 });
  });

  it("rounds fractional shares down so they fit the budget", () => {
    const result = allocate(100, [holding("A", 30, 100)], { fractional: true });
    expect(result.purchases[0]!.shares).toBe(3.3333);
    expect(result.leftover).toBeCloseTo(0.001);
  });
});
