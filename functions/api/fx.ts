/** GET /api/fx: the latest daily USD to CAD rate from Frankfurter. */
export async function onRequestGet() {
  try {
    const res = await fetch("https://api.frankfurter.dev/v1/latest?base=USD&symbols=CAD", {
      signal: AbortSignal.timeout(6_000),
      cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": 300, "300-599": 0 } },
    } as RequestInit);
    const data = (await res.json()) as { date?: string; rates?: { CAD?: number } };
    const rate = data.rates?.CAD;
    if (!res.ok || !rate) throw new Error("No rate");
    return Response.json({ rate, date: data.date }, { headers: { "Cache-Control": "public, max-age=300" } });
  } catch {
    return Response.json(
      { error: "The exchange rate isn’t available right now." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
