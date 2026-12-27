import { useCallback, useEffect, useRef, useState } from "react";
import { normalizeSymbol } from "./alloc";
import type { Quote, QuoteState, Quotes } from "./types";

async function fetchQuote(symbol: string): Promise<QuoteState> {
  const failed = `Couldn’t load a price for ${symbol}.`;
  try {
    const res = await fetch(`/api/quote?symbol=${encodeURIComponent(symbol)}`);
    const data = (await res.json()) as Quote & { error?: string };
    return res.ok ? { status: "ok", quote: data } : { status: "error", message: data.error ?? failed };
  } catch {
    return { status: "error", message: failed };
  }
}

/**
 * Prices keyed by symbol, so a slow answer can never land on a different row.
 * Each symbol is fetched once per visit, or again after `retry`.
 */
export function useQuotes(symbols: string[]) {
  const [quotes, setQuotes] = useState<Quotes>({});
  const requested = useRef(new Set<string>());
  const wanted = [...new Set(symbols.map(normalizeSymbol).filter(Boolean))].join(" ");

  const load = useCallback((symbol: string) => {
    if (requested.current.has(symbol)) return;
    requested.current.add(symbol);
    void fetchQuote(symbol).then((state) => setQuotes((prev) => ({ ...prev, [symbol]: state })));
  }, []);

  useEffect(() => {
    // Wait for a pause in typing before looking a symbol up.
    const timer = setTimeout(() => wanted.split(" ").filter(Boolean).forEach(load), 400);
    return () => clearTimeout(timer);
  }, [wanted, load]);

  const retry = () => {
    const failed = Object.keys(quotes).filter((symbol) => quotes[symbol]?.status === "error");
    setQuotes((prev) => Object.fromEntries(Object.entries(prev).filter(([, q]) => q.status === "ok")));
    failed.forEach((symbol) => requested.current.delete(symbol));
    wanted.split(" ").filter((symbol) => failed.includes(symbol)).forEach(load);
  };

  return { quotes, retry };
}

/** USD to CAD. The rate is null until it loads, never a made-up default. */
export function useFxRate() {
  const [rate, setRate] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const res = await fetch("/api/fx");
      const data = (await res.json()) as { rate?: number };
      if (!res.ok || !data.rate) throw new Error("No rate");
      setRate(data.rate);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => void load(), [load]);
  return { rate, failed, retry: load };
}
