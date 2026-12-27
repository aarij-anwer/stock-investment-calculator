const wholeDollars = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
  maximumFractionDigits: 0,
});
const cents = new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" });
const plain = new Intl.NumberFormat("en-CA", {
  minimumFractionDigits: 2,
  trailingZeroDisplay: "stripIfInteger",
});

/** Whole dollars, without ever printing "-$0". */
export const dollars = (n: number) => wholeDollars.format(Math.round(n) || 0);
export const dollarsAndCents = (n: number) => cents.format(n);
/** For showing inside an input that already has a $ sign. */
export const inputAmount = (n: number) => plain.format(n);

/** Reads typed or pasted amounts such as "$85,000.50". Blank or unreadable gives null. */
export function parseMoney(text: string): number | null {
  const cleaned = text.replace(/[^\d.]/g, "");
  const value = Number.parseFloat(cleaned);
  return Number.isFinite(value) ? value : null;
}

/**
 * Tidies an amount while it is being typed: "$1234.567" becomes "1,234.56".
 * Leading zeros stay, so the first digit of 100,000 can be deleted and retyped.
 */
export function formatTyping(text: string): string {
  const [whole = "", ...rest] = text.replace(/[^\d.]/g, "").split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, ",");
  return rest.length > 0 ? `${grouped}.${rest.join("").slice(0, 2)}` : grouped;
}
