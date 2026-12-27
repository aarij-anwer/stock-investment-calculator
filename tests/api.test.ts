import { afterEach, describe, expect, it, vi } from "vitest";
import { onRequestGet as getFx } from "../functions/api/fx";
import { onRequestGet as getQuote } from "../functions/api/quote";

const yahoo = (regularMarketPrice: number, currency: string) =>
  Response.json({ chart: { result: [{ meta: { regularMarketPrice, currency } }] } });

/** Answers by Yahoo symbol, or by "twelve" for Twelve Data. Anything else is a 404. */
function stub(answers: Record<string, () => Response>) {
  const mock = vi.fn(async (url: string) => {
    const symbol = url.includes("twelvedata") ? "twelve" : /chart\/([^?]+)/.exec(url)?.[1];
    return answers[symbol ?? ""]?.() ?? new Response("{}", { status: 404 });
  });
  vi.stubGlobal("fetch", mock);
  return mock;
}

async function quote(symbol: string, env = {}) {
  const request = new Request(`https://site.test/api/quote?symbol=${encodeURIComponent(symbol)}`);
  const res = await getQuote({ request, env });
  return { status: res.status, body: await res.json() };
}

afterEach(() => vi.unstubAllGlobals());

describe("quote", () => {
  it("returns the price and currency", async () => {
    stub({ SPUS: () => yahoo(55.04, "USD") });
    expect(await quote("spus")).toEqual({
      status: 200,
      body: { resolved: "SPUS", price: 55.04, currency: "USD" },
    });
  });

  it("falls back to a Canadian listing", async () => {
    stub({ "XEQT.TO": () => yahoo(40, "CAD") });
    expect((await quote("XEQT")).body).toMatchObject({ resolved: "XEQT.TO" });
  });

  it("finds share classes", async () => {
    stub({ "BRK-B": () => yahoo(500, "USD"), "TECK-B.TO": () => yahoo(60, "CAD") });
    expect((await quote("BRK.B")).status).toBe(200);
    expect((await quote("TECK.B.TO")).status).toBe(200);
  });

  it("refuses other currencies", async () => {
    stub({ "VOD.L": () => yahoo(127, "GBp") });
    const { status, body } = await quote("VOD.L");
    expect(status).toBe(422);
    expect(body.error).toContain("GBp");
  });

  it("says when nothing is listed", async () => {
    stub({});
    expect((await quote("NOPE")).status).toBe(404);
  });

  it("uses Twelve Data when Yahoo is blocked and a key is set", async () => {
    const blocked = () => new Response("", { status: 429 });
    stub({ SPUS: blocked, twelve: () => Response.json({ close: "55.1", currency: "USD" }) });
    expect((await quote("SPUS")).status).toBe(502);
    expect((await quote("SPUS", { TWELVE_DATA_API_KEY: "k" })).body).toMatchObject({ price: 55.1 });
  });

  it("rejects anything that isn't a symbol", async () => {
    const mock = stub({});
    expect((await quote("../x?y")).status).toBe(400);
    expect(mock).not.toHaveBeenCalled();
  });
});

describe("fx", () => {
  it("returns the rate", async () => {
    vi.stubGlobal("fetch", async () => Response.json({ date: "2026-12-24", rates: { CAD: 1.4364 } }));
    expect(await (await getFx()).json()).toEqual({ rate: 1.4364, date: "2026-12-24" });
  });

  it("fails rather than returning a default", async () => {
    vi.stubGlobal("fetch", async () => new Response("oops", { status: 500 }));
    expect((await getFx()).status).toBe(502);
  });
});
