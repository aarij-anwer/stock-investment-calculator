import type { Quotes, Row } from "./types";

export interface Holding {
  symbol: string;
  weight: number;
  priceCad: number;
}

export interface Purchase {
  symbol: string;
  shares: number;
  cost: number;
}

export interface Allocation {
  purchases: Purchase[];
  spent: number;
  leftover: number;
}

export type Priced =
  | { status: "ready"; holdings: Holding[] }
  | { status: "loading" }
  | { status: "blocked"; reason: "symbol" | "quote" | "fx"; message: string };

export const normalizeSymbol = (symbol: string) => symbol.trim().toUpperCase();

/**
 * Prices every row with a weight, in CAD. It is all or nothing: leaving out a row
 * without a price would quietly spend its share of the money on the others.
 */
export function priceHoldings(rows: Row[], quotes: Quotes, usdToCad: number | null, fxFailed: boolean): Priced {
  const weighted = rows.filter((row) => row.weightPct > 0);
  if (weighted.length === 0 || weighted.some((row) => !normalizeSymbol(row.symbol))) {
    return { status: "blocked", reason: "symbol", message: "Enter a symbol for every row with a percentage." };
  }

  const states = weighted.map((row) => ({
    symbol: normalizeSymbol(row.symbol),
    weight: row.weightPct,
    state: quotes[normalizeSymbol(row.symbol)],
  }));
  const failed = states.find(({ state }) => state?.status === "error");
  if (failed?.state?.status === "error") {
    return { status: "blocked", reason: "quote", message: failed.state.message };
  }

  const holdings = new Map<string, Holding>();
  for (const { symbol, weight, state } of states) {
    if (state?.status !== "ok") return { status: "loading" };
    const { price, currency } = state.quote;
    if (currency === "USD" && usdToCad === null) {
      return fxFailed
        ? { status: "blocked", reason: "fx", message: "Couldn’t load the USD to CAD exchange rate." }
        : { status: "loading" };
    }
    const priceCad = currency === "USD" ? price * usdToCad! : price;
    // The same symbol on two rows is one purchase.
    holdings.set(symbol, { symbol, priceCad, weight: weight + (holdings.get(symbol)?.weight ?? 0) });
  }
  return { status: "ready", holdings: [...holdings.values()] };
}

/** Splits `budget` across the holdings by weight. */
export function allocate(
  budget: number,
  holdings: Holding[],
  { fractional = false, priority = "" }: { fractional?: boolean; priority?: string } = {},
): Allocation {
  const total = holdings.reduce((sum, h) => sum + h.weight, 0);
  // Fractions of a cent make no difference, but floating point error could cost a whole share.
  const wholeShares = (cad: number, price: number) => Math.floor(cad / price + 1e-9);

  const purchases = holdings.map(({ symbol, weight, priceCad }) => {
    const target = total > 0 ? (budget * weight) / total : 0;
    const shares = fractional
      ? wholeShares(target, priceCad / 10_000) / 10_000
      : wholeShares(target, priceCad);
    return { symbol, shares, weight, priceCad };
  });
  let leftover = budget - purchases.reduce((sum, p) => sum + p.shares * p.priceCad, 0);

  if (!fractional) {
    // Leftover cash buys at most one more of each, so no holding drifts far from its weight.
    const order = [...purchases].sort(
      (a, b) =>
        Number(b.symbol === priority) - Number(a.symbol === priority) || b.weight - a.weight,
    );
    for (const purchase of order) {
      if (purchase.weight > 0 && leftover + 1e-6 >= purchase.priceCad) {
        purchase.shares += 1;
        leftover -= purchase.priceCad;
      }
    }
  }

  leftover = Math.max(0, leftover);
  return {
    purchases: purchases.map(({ symbol, shares, priceCad }) => ({
      symbol,
      shares,
      cost: shares * priceCad,
    })),
    spent: budget - leftover,
    leftover,
  };
}
