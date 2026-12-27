import { useEffect, useState } from "react";
import { Choices } from "./components/Choices";
import { Holdings } from "./components/Holdings";
import { Results } from "./components/Results";
import { allocate, normalizeSymbol, priceHoldings } from "./lib/alloc";
import { useFxRate, useQuotes } from "./lib/useMarket";
import {
  openStrategy,
  saveCustom,
  saveSession,
  startingSession,
  STRATEGIES,
  type Strategy,
} from "./portfolio";
import { MoneyInput } from "./shared/MoneyInput";
import { SiteHeader } from "./shared/SiteHeader";

declare global {
  interface Window {
    /** Set in index.html when the RRSP calculator passes a refund along. */
    amountFromRrsp?: number;
  }
}

export default function App() {
  const [session, setSession] = useState(() =>
    startingSession(window.location.search, window.amountFromRrsp),
  );
  const [saveMessage, setSaveMessage] = useState("");
  const { amount, fractional, strategy, rows, priority } = session;
  useEffect(() => void saveSession(session), [session]);

  const { quotes, retry: retryQuotes } = useQuotes(rows.map((row) => row.symbol));
  const fx = useFxRate();
  const priced = priceHoldings(rows, quotes, fx.rate, fx.failed);
  const editable = strategy === "Custom";

  const change = (changes: Partial<typeof session>) => {
    setSaveMessage("");
    setSession((prev) => ({ ...prev, ...changes }));
  };
  const pickStrategy = (next: Strategy) => {
    change({ strategy: next, ...openStrategy(next) });
    window.history.replaceState(null, "", `?strategy=${next.toLowerCase()}`);
  };

  let results;
  if (!amount) {
    results = <p className="card p-5 text-center text-soft sm:p-12">Enter an amount to invest.</p>;
  } else if (priced.status === "loading") {
    results = <p className="card p-5 text-center text-soft sm:p-12">Loading prices…</p>;
  } else if (priced.status === "blocked") {
    results = (
      <div className="card p-5 text-center sm:p-12">
        <p className="text-pretty">{priced.message}</p>
        {priced.reason !== "symbol" && (
          <button
            type="button"
            onClick={priced.reason === "fx" ? fx.retry : retryQuotes}
            className="mt-4 rounded-full bg-accent px-5 py-2.5 font-medium text-on-accent transition hover:brightness-110 active:scale-95"
          >
            Try again
          </button>
        )}
      </div>
    );
  } else {
    const usesRate = priced.holdings.some(({ symbol }) => {
      const state = quotes[symbol];
      return state?.status === "ok" && state.quote.currency === "USD";
    });
    results = (
      <Results
        allocation={allocate(amount, priced.holdings, {
          fractional,
          priority: normalizeSymbol(rows[priority]?.symbol ?? ""),
        })}
        rate={usesRate ? fx.rate : null}
      />
    );
  }

  return (
    <div className="page">
      <SiteHeader current="portfolio" />
      <header>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">
          Smart Portfolio Allocator
        </h1>
        <p className="mt-1 max-w-prose text-soft sm:mt-2">
          Pick a mix of funds and see how many shares of each to buy, in Canadian dollars.
        </p>
      </header>

      <main className="mt-4 grid grid-cols-1 gap-3 sm:mt-8 sm:gap-6 lg:grid-cols-2 lg:items-start">
        <form onSubmit={(e) => e.preventDefault()} className="card grid gap-5 p-4 sm:p-6">
          <div>
            <label htmlFor="amount" className="text-sm font-medium">
              Amount to invest (CAD)
            </label>
            <MoneyInput
              id="amount"
              value={amount}
              onChange={(value) => change({ amount: value })}
              placeholder="750"
              className="mt-1.5 h-14 text-xl"
            />
          </div>
          <Choices
            legend="Shares"
            name="shares"
            options={["Whole", "Fractional"]}
            value={fractional ? "Fractional" : "Whole"}
            onChange={(value) => change({ fractional: value === "Fractional" })}
            className="grid-cols-2"
          />
          <Choices
            legend="Strategy"
            name="strategy"
            options={STRATEGIES}
            value={strategy}
            onChange={pickStrategy}
            className="grid-cols-2 sm:grid-cols-4"
          />
          <div>
            <Holdings
              portfolio={{ rows, priority }}
              onChange={change}
              quotes={quotes}
              editable={editable}
              fractional={fractional}
            />
            {editable && (
              <div className="mt-4 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setSaveMessage(
                      saveCustom({ rows, priority })
                        ? "Saved in this browser."
                        : "Couldn’t save. Your browser is blocking storage.",
                    )
                  }
                  className="rounded-full border border-accent px-5 py-2.5 font-medium text-accent transition hover:bg-tint active:scale-95"
                >
                  Save portfolio
                </button>
                <p role="status" className="text-sm text-soft">
                  {saveMessage}
                </p>
              </div>
            )}
          </div>
        </form>
        <div aria-live="polite">{results}</div>
      </main>

      <footer className="mt-8 space-y-2 text-center text-sm text-soft sm:mt-12">
        <p>
          Prices can be delayed, and the exchange rate is updated once a day. Your broker’s prices
          and fees will differ.
        </p>
        <p>
          The strategies are examples, not investment advice. This site uses Google Analytics to
          measure visits, but the amount you enter is not sent.
        </p>
      </footer>
    </div>
  );
}
