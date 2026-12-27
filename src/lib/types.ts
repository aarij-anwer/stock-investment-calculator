export type Currency = "USD" | "CAD";

export interface Row {
  symbol: string;
  weightPct: number;
}

/** What /api/quote returns for a symbol it can price. */
export interface Quote {
  /** The listing that was found, such as XEQT.TO for XEQT. */
  resolved: string;
  price: number;
  currency: Currency;
}

/** A symbol with no entry yet is still loading. */
export type QuoteState = { status: "ok"; quote: Quote } | { status: "error"; message: string };
export type Quotes = Record<string, QuoteState>;
