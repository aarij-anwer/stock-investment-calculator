'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AllocationResult,
  Currency,
  FetchState,
  Row,
  TickerInput,
} from './types';

/* ------------------------------ Utilities ------------------------------ */

export function normalizeSymbol(sym: string): string {
  return (sym || '').trim().toUpperCase();
}

export function totalWeight(rows: Row[]): number {
  return rows.reduce(
    (sum, r) => sum + (Number.isFinite(r.weightPct) ? Number(r.weightPct) : 0),
    0
  );
}

export function cadPriceOfRow(row: Row, usdToCad: number): number {
  if (!row || typeof row.price !== 'number' || row.price <= 0) return 0;
  return row.currency === 'USD' ? row.price * usdToCad : row.price;
}

export function cadPriceLookup(
  rows: Row[],
  usdToCad: number
): (symbol: string) => number {
  return (symbol: string) => {
    const s = normalizeSymbol(symbol);
    const row = rows.find((r) => normalizeSymbol(r.symbol) === s);
    return row ? cadPriceOfRow(row, usdToCad) : 0;
  };
}

export function buildTickerInputs(rows: Row[]): TickerInput[] {
  return rows
    .filter(
      (r) =>
        r.symbol &&
        typeof r.price === 'number' &&
        Number.isFinite(r.price) &&
        r.price > 0
    )
    .map((r) => ({
      symbol: normalizeSymbol(r.symbol),
      currency: (r.currency === 'USD' ? 'USD' : 'CAD') as Currency,
      price: r.price as number,
      weightPct: Number(r.weightPct) || 0,
    }));
}

/* ----------------------------- Core (pure) ----------------------------- */

export function allocateShares(
  budgetCad: number,
  inputs: TickerInput[],
  usdToCad: number,
  prioritize?: string
): AllocationResult {
  const shares: Record<string, number> = {};
  if (!Array.isArray(inputs) || inputs.length === 0 || budgetCad <= 0) {
    return { shares, spent: 0, leftover: Math.max(0, budgetCad) };
  }

  const prio = prioritize ? normalizeSymbol(prioritize) : undefined;
  const sumW = inputs.reduce(
    (s, i) => s + (Number.isFinite(i.weightPct) ? Number(i.weightPct) : 0),
    0
  );

  const weights = inputs.map((i) => ({
    sym: normalizeSymbol(i.symbol),
    cadPrice: i.currency === 'USD' ? i.price * usdToCad : i.price,
    weight: sumW > 0 ? i.weightPct / sumW : 1 / inputs.length,
  }));

  // Initial floor allocation
  let spent = 0;
  for (const w of weights) {
    if (w.cadPrice <= 0) continue;
    const targetCad = budgetCad * w.weight;
    const qty = Math.floor(targetCad / w.cadPrice);
    const q = Number.isFinite(qty) && qty > 0 ? qty : 0;
    if (q > 0) {
      shares[w.sym] = (shares[w.sym] ?? 0) + q;
      spent += q * w.cadPrice;
    } else {
      shares[w.sym] = shares[w.sym] ?? 0;
    }
  }

  // Greedy fill with leftover
  let leftover = Math.max(0, budgetCad - spent);
  const ordered = [...weights].sort((a, b) => {
    if (prio && (a.sym === prio || b.sym === prio)) {
      return a.sym === prio ? -1 : 1;
    }
    return b.weight - a.weight;
  });

  let progressed = true;
  while (progressed) {
    progressed = false;
    for (const w of ordered) {
      if (w.cadPrice > 0 && leftover + 1e-8 >= w.cadPrice) {
        shares[w.sym] = (shares[w.sym] ?? 0) + 1;
        leftover -= w.cadPrice;
        spent += w.cadPrice;
        progressed = true;
      }
    }
  }

  return { shares, spent, leftover };
}

export function allocateSharesFractional(
  budgetCad: number,
  inputs: TickerInput[],
  usdToCad: number,
  prioritize?: string
): AllocationResult {
  const shares: Record<string, number> = {};
  if (!Array.isArray(inputs) || inputs.length === 0 || budgetCad <= 0) {
    return { shares, spent: 0, leftover: Math.max(0, budgetCad) };
  }

  const sumW = inputs.reduce(
    (s, i) => s + (Number.isFinite(i.weightPct) ? Number(i.weightPct) : 0),
    0
  );

  const weights = inputs.map((i) => ({
    sym: normalizeSymbol(i.symbol),
    cadPrice: i.currency === 'USD' ? i.price * usdToCad : i.price,
    weight: sumW > 0 ? i.weightPct / sumW : 1 / inputs.length,
  }));

  let spent = 0;
  for (const w of weights) {
    if (w.cadPrice <= 0) continue;
    const targetCad = budgetCad * w.weight;
    const qty = targetCad / w.cadPrice;
    if (Number.isFinite(qty) && qty > 0) {
      shares[w.sym] = qty;
      spent += qty * w.cadPrice;
    } else {
      shares[w.sym] = 0;
    }
  }

  const leftover = Math.max(0, budgetCad - spent);
  return { shares, spent, leftover };
}

/* ---------------------------- React utilities --------------------------- */

export function useDebounced<T>(value: T, delay = 400): T {
  const [v, setV] = useState<T>(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return v;
}

/** Poll USD→CAD. Falls back to initial on error. */
export function useFxRate(initial = 1.4) {
  const [rate, setRate] = useState(initial);
  const [provider, setProvider] = useState<string | null>(null);
  // Only true until the first attempt finishes, not on each poll
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const fetchFx = async () => {
      try {
        if (!mounted) return;
        const res = await fetch('/api/fx?base=USD&quote=CAD', {
          cache: 'no-store',
        });
        if (!res.ok) throw new Error('fx error');
        const data = (await res.json()) as { rate?: number; provider?: string };
        if (typeof data.rate === 'number' && Number.isFinite(data.rate)) {
          setRate(data.rate);
          setProvider(data.provider ?? null);
        }
      } catch {
        // keep old rate on failure
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchFx();
    const id = setInterval(fetchFx, 5 * 60 * 1000);
    return () => {
      mounted = false;
      clearInterval(id);
    };
  }, []);

  return { rate, provider, loading, setRate };
}

type Quote =
  | {
      status: 'ok';
      price: number;
      currency?: Currency;
      resolved?: string;
      fetchedAt: number;
    }
  | { status: 'error' };

const QUOTE_TTL_MS = 5 * 60 * 1000;
const QUOTE_TIMEOUT_MS = 30 * 1000;

async function fetchQuote(symbol: string): Promise<Quote> {
  try {
    const res = await fetch(`/api/quote?symbol=${encodeURIComponent(symbol)}`, {
      signal: AbortSignal.timeout(QUOTE_TIMEOUT_MS),
    });
    if (!res.ok) return { status: 'error' };
    const { price, currency, resolved } = (await res.json()) as {
      resolved?: string;
      price?: number;
      currency?: Currency;
    };
    if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) {
      return { status: 'error' };
    }
    return { status: 'ok', price, currency, resolved, fetchedAt: Date.now() };
  } catch {
    return { status: 'error' };
  }
}

/**
 * Prices for the current rows. Quotes are kept by symbol rather than by row, so
 * a slow response can't end up on a different holding after the rows change.
 */
export function useQuotes(rows: Row[]) {
  const [quotes, setQuotes] = useState<Record<string, Quote>>({});
  const quotesRef = useRef(quotes);
  const inFlight = useRef(new Set<string>());

  const update = useCallback(
    (change: (prev: Record<string, Quote>) => Record<string, Quote>) => {
      quotesRef.current = change(quotesRef.current);
      setQuotes(quotesRef.current);
    },
    []
  );

  const load = useCallback(
    async (symbol: string) => {
      const known = quotesRef.current[symbol];
      const fresh =
        known?.status === 'ok' && Date.now() - known.fetchedAt < QUOTE_TTL_MS;
      if (fresh || inFlight.current.has(symbol)) return;

      inFlight.current.add(symbol);
      if (known) {
        // Go back to loading instead of showing an old price or error
        update((prev) => {
          const next = { ...prev };
          delete next[symbol];
          return next;
        });
      }
      const quote = await fetchQuote(symbol);
      inFlight.current.delete(symbol);
      update((prev) => ({ ...prev, [symbol]: quote }));
    },
    [update]
  );

  const symbolKey = [...new Set(rows.map((r) => normalizeSymbol(r.symbol)))]
    .filter(Boolean)
    .join('|');
  const debouncedKey = useDebounced(symbolKey, 400);

  useEffect(() => {
    if (debouncedKey) debouncedKey.split('|').forEach(load);
  }, [debouncedKey, load]);

  const pricedRows = useMemo(
    () =>
      rows.map((r) => {
        const quote = quotes[normalizeSymbol(r.symbol)];
        const ok = quote?.status === 'ok' ? quote : undefined;
        return {
          ...r,
          price: ok?.price,
          currency: ok?.currency,
          resolved: ok?.resolved,
        };
      }),
    [rows, quotes]
  );

  const fetchStatuses = useMemo(
    () =>
      rows.map((r): FetchState => {
        const symbol = normalizeSymbol(r.symbol);
        return symbol ? (quotes[symbol]?.status ?? 'loading') : 'idle';
      }),
    [rows, quotes]
  );

  const retry = () =>
    symbolKey
      .split('|')
      .filter((symbol) => quotes[symbol]?.status === 'error')
      .forEach(load);

  return { pricedRows, fetchStatuses, retry };
}

/* ---------------------------- Memoized helpers --------------------------- */

export function useTickerInputs(rows: Row[]) {
  return useMemo(() => buildTickerInputs(rows), [rows]);
}

export function useAllocation(
  amountCad: number,
  usdToCad: number,
  tickerInputs: TickerInput[],
  prioritize?: string,
  fractional = false
) {
  return useMemo(() => {
    if (!tickerInputs || tickerInputs.length === 0 || amountCad <= 0)
      return null;
    return fractional
      ? allocateSharesFractional(amountCad, tickerInputs, usdToCad, prioritize)
      : allocateShares(amountCad, tickerInputs, usdToCad, prioritize);
  }, [amountCad, usdToCad, tickerInputs, prioritize, fractional]);
}
