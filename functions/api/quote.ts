/**
 * GET /api/quote?symbol=SPUS
 *
 * Yahoo comes first because it covers US and Canadian listings and says which currency
 * a price is in. Twelve Data is a backup for US listings when TWELVE_DATA_API_KEY is set.
 */

interface Env {
  TWELVE_DATA_API_KEY?: string;
}

type Lookup =
  | { status: "found"; price: number; currency: string }
  | { status: "missing" }
  | { status: "unavailable" };

/** Tried in order after the symbol as typed: Toronto, Cboe Canada and the CSE. */
const CANADIAN_SUFFIXES = [".TO", ".NE", ".CN"];
const CACHE_SECONDS = 300;

const request = (url: string) =>
  fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0" },
    signal: AbortSignal.timeout(6_000),
    // Cloudflare keeps good answers for five minutes, shared by all visitors.
    cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": CACHE_SECONDS, "300-599": 0 } },
  } as RequestInit);

async function fromYahoo(symbol: string): Promise<Lookup> {
  try {
    const res = await request(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1d&interval=1d`,
    );
    if (res.status === 404) return { status: "missing" };
    if (!res.ok) return { status: "unavailable" };
    const data = (await res.json()) as {
      chart?: { result?: { meta?: { regularMarketPrice?: number; currency?: string } }[] };
    };
    const meta = data.chart?.result?.[0]?.meta;
    if (!meta?.regularMarketPrice || !meta.currency) return { status: "missing" };
    return { status: "found", price: meta.regularMarketPrice, currency: meta.currency };
  } catch {
    return { status: "unavailable" };
  }
}

async function fromTwelveData(symbol: string, key: string | undefined): Promise<Lookup> {
  if (!key || CANADIAN_SUFFIXES.some((suffix) => symbol.endsWith(suffix))) {
    return { status: "unavailable" };
  }
  try {
    const res = await request(
      `https://api.twelvedata.com/quote?symbol=${encodeURIComponent(symbol)}&apikey=${key}`,
    );
    const data = (await res.json()) as { close?: string; currency?: string };
    const price = Number(data.close);
    if (!res.ok || !(price > 0) || !data.currency) return { status: "unavailable" };
    return { status: "found", price, currency: data.currency };
  } catch {
    return { status: "unavailable" };
  }
}

const reply = (body: object, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": status === 200 ? `public, max-age=${CACHE_SECONDS}` : "no-store" },
  });

export async function onRequestGet({ request: req, env }: { request: Request; env: Env }) {
  const symbol = (new URL(req.url).searchParams.get("symbol") ?? "").trim().toUpperCase();
  if (!/^[A-Z0-9.^=-]{1,20}$/.test(symbol)) {
    return reply({ error: "That isn’t a valid symbol." }, 400);
  }

  // Yahoo writes share classes with a dash, so BRK.B is BRK-B.
  const yahooSymbol = symbol.replace(/\.([AB])(?=$|\.)/, "-$1");
  const candidates = yahooSymbol.includes(".")
    ? [yahooSymbol]
    : [yahooSymbol, ...CANADIAN_SUFFIXES.map((suffix) => yahooSymbol + suffix)];
  for (const resolved of candidates) {
    let found = await fromYahoo(resolved);
    if (found.status === "unavailable") found = await fromTwelveData(resolved, env.TWELVE_DATA_API_KEY);
    if (found.status === "missing") continue;
    // Stop here rather than try other listings, which could be a different company.
    if (found.status === "unavailable") {
      return reply({ error: `Prices aren’t available right now, so ${symbol} couldn’t be loaded.` }, 502);
    }
    if (found.currency !== "USD" && found.currency !== "CAD") {
      return reply(
        { error: `${symbol} trades in ${found.currency}. Only USD and CAD listings work here.` },
        422,
      );
    }
    return reply({ resolved, price: found.price, currency: found.currency });
  }
  return reply({ error: `No listing found for ${symbol}.` }, 404);
}
