import type { Row } from "./lib/types";

export const STRATEGIES = ["Aggressive", "Balanced", "Defensive", "Custom"] as const;
export type Strategy = (typeof STRATEGIES)[number];

export interface Portfolio {
  rows: Row[];
  /** The row that gets leftover cash first. */
  priority: number;
}

export interface Session extends Portfolio {
  amount: number | null;
  fractional: boolean;
  strategy: Strategy;
}

const PRESETS: Record<Strategy, Row[]> = {
  Aggressive: [
    { symbol: "SPTE", weightPct: 40 },
    { symbol: "SPUS", weightPct: 40 },
    { symbol: "SPWO", weightPct: 10 },
    { symbol: "SPRE", weightPct: 10 },
  ],
  Balanced: [
    { symbol: "SPUS", weightPct: 40 },
    { symbol: "SPWO", weightPct: 25 },
    { symbol: "SPTE", weightPct: 20 },
    { symbol: "SPRE", weightPct: 15 },
  ],
  Defensive: [
    { symbol: "SPSK", weightPct: 40 },
    { symbol: "SPRE", weightPct: 40 },
    { symbol: "SPUS", weightPct: 15 },
    { symbol: "SPTE", weightPct: 5 },
  ],
  Custom: [
    { symbol: "SPUS", weightPct: 50 },
    { symbol: "SPRE", weightPct: 25 },
    { symbol: "SPSK", weightPct: 15 },
    { symbol: "BTCC.TO", weightPct: 10 },
  ],
};

const SAVED_KEY = "customPortfolio";
const SESSION_KEY = "portfolio-form";

function read(storage: () => Storage, key: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(storage().getItem(key) ?? "{}");
    return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  } catch {
    return {}; // Storage is blocked or unreadable.
  }
}

function write(storage: () => Storage, key: string, value: object): boolean {
  try {
    storage().setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function readPortfolio(data: Record<string, unknown>): Portfolio | null {
  const saved: unknown[] = Array.isArray(data.rows) ? data.rows : [];
  const rows = saved.flatMap((row) => {
    const { symbol, weightPct } = (row ?? {}) as Partial<Row>;
    return typeof symbol === "string" && Number.isFinite(weightPct)
      ? [{ symbol, weightPct: weightPct! }]
      : [];
  });
  if (rows.length === 0) return null;
  // Portfolios saved by the first version of the site call it prioritizeIdx.
  const priority = Number(data.priority ?? data.prioritizeIdx ?? 0);
  return { rows, priority: rows[priority] ? priority : 0 };
}

export function openStrategy(strategy: Strategy): Portfolio {
  const saved = strategy === "Custom" ? readPortfolio(read(() => localStorage, SAVED_KEY)) : null;
  return saved ?? { rows: PRESETS[strategy], priority: 0 };
}

export const saveCustom = (portfolio: Portfolio) => write(() => localStorage, SAVED_KEY, portfolio);
export const saveSession = (session: Session) => write(() => sessionStorage, SESSION_KEY, session);

/**
 * Where to start: an amount passed from the RRSP calculator and a ?strategy= link win,
 * then whatever was open in this tab, then the defaults.
 */
export function startingSession(search: string, amountFromRrsp?: number): Session {
  const data = read(() => sessionStorage, SESSION_KEY);
  const find = (name: unknown) =>
    STRATEGIES.find((s) => s.toLowerCase() === String(name ?? "").toLowerCase());
  const last = find(data.strategy);
  const strategy = find(new URLSearchParams(search).get("strategy")) ?? last ?? "Aggressive";
  const amount = data.amount === null ? null : Number.isFinite(data.amount) ? Number(data.amount) : 750;

  return {
    ...((strategy === last && readPortfolio(data)) || openStrategy(strategy)),
    amount: amountFromRrsp ?? amount,
    fractional: data.fractional === true,
    strategy,
  };
}
