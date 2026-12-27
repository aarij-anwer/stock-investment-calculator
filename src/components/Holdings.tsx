import { normalizeSymbol } from "../lib/alloc";
import type { Quotes, Row } from "../lib/types";
import { normalizeTo100, rawToInt, rebalanceAfterChange } from "../lib/weights";
import type { Portfolio } from "../portfolio";
import { dollarsAndCents } from "../shared/money";
import NumericInput from "./NumericInput";

const MAX_ROWS = 10;

interface Props {
  portfolio: Portfolio;
  onChange: (portfolio: Portfolio) => void;
  quotes: Quotes;
  /** Presets are read-only. */
  editable: boolean;
  fractional: boolean;
}

export function Holdings({ portfolio, onChange, quotes, editable, fractional }: Props) {
  const { rows, priority } = portfolio;
  const showPriority = editable && !fractional;

  const update = (next: Row[]) => onChange({ rows: next, priority });
  const remove = (index: number) => {
    const next = rows.filter((_, i) => i !== index);
    const shifted = index < priority ? priority - 1 : priority;
    onChange({ rows: normalizeTo100(next), priority: index === priority ? 0 : shifted });
  };

  const cell = "px-1.5 py-1.5 sm:px-2";
  return (
    <>
      <table className="-mx-1.5 w-[calc(100%+0.75rem)] text-left tabular-nums sm:-mx-2 sm:w-[calc(100%+1rem)]">
        <thead className="text-sm text-soft">
          <tr>
            <th scope="col" className={`${cell} font-medium`}>Symbol</th>
            <th scope="col" className={`${cell} text-right font-medium`}>Price</th>
            <th scope="col" className={`${cell} text-right font-medium`}>Mix</th>
            {showPriority && (
              <th scope="col" className={`${cell} text-center font-medium`}>First</th>
            )}
            {editable && (
              <th scope="col" className={cell}>
                <span className="sr-only">Remove</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const symbol = normalizeSymbol(row.symbol);
            const state = quotes[symbol];
            const name = symbol || `row ${i + 1}`;
            return (
              <tr key={i}>
                <td className={cell}>
                  {editable ? (
                    <input
                      value={row.symbol}
                      onChange={(e) =>
                        update(rows.map((r, j) => (j === i ? { ...r, symbol: e.target.value } : r)))
                      }
                      aria-label={`Symbol for row ${i + 1}`}
                      placeholder="SPUS"
                      autoCapitalize="characters"
                      autoComplete="off"
                      spellCheck={false}
                      className="well h-11 w-full min-w-22 px-2 sm:px-3 font-medium uppercase placeholder:text-soft/45 focus:outline-none"
                    />
                  ) : (
                    <span className="block py-1.5 font-medium">{symbol}</span>
                  )}
                </td>
                <td className={`${cell} text-right`}>
                  {!symbol ? null : !state ? (
                    <span className="text-soft">Loading</span>
                  ) : state.status === "error" ? (
                    <span className="text-owe">No price</span>
                  ) : (
                    <>
                      {dollarsAndCents(state.quote.price)}
                      <span className="block text-[13px] text-soft">
                        {state.quote.resolved !== symbol && (
                          <span className="block">{state.quote.resolved}</span>
                        )}
                        {state.quote.currency}
                      </span>
                    </>
                  )}
                </td>
                <td className={`${cell} text-right`}>
                  {editable ? (
                    <NumericInput
                      min={0}
                      max={100}
                      value={row.weightPct}
                      onNumberChange={(value) =>
                        update(rebalanceAfterChange(rows, i, rawToInt(value), priority))
                      }
                      aria-label={`Percentage for ${name}`}
                      className="well h-11 w-14 text-center font-medium focus:outline-none"
                    />
                  ) : (
                    `${row.weightPct}%`
                  )}
                </td>
                {showPriority && (
                  <td className={`${cell} text-center`}>
                    <input
                      type="radio"
                      name="priority"
                      checked={i === priority}
                      onChange={() => onChange({ rows, priority: i })}
                      aria-label={`Buy ${name} first with leftover cash`}
                      className="block size-5 mx-auto accent-accent"
                    />
                  </td>
                )}
                {editable && (
                  <td className={`${cell} text-right`}>
                    <button
                      type="button"
                      onClick={() => remove(i)}
                      disabled={rows.length === 1}
                      aria-label={`Remove ${name}`}
                      className="grid size-9 place-items-center rounded-full text-soft hover:bg-page hover:text-owe disabled:invisible"
                    >
                      <svg aria-hidden viewBox="0 0 16 16" className="size-4">
                        <path d="m4 4 8 8m0-8-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                      </svg>
                    </button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      {showPriority && (
        <p className="mt-2 text-sm text-pretty text-soft">
          “First” gets leftover cash before the others, and keeps its percentage when you raise another.
        </p>
      )}
      {editable && rows.length < MAX_ROWS && (
        <button
          type="button"
          onClick={() => update([...rows, { symbol: "", weightPct: 0 }])}
          className="mt-3 rounded-md text-sm font-medium text-accent hover:underline"
        >
          Add a row
        </button>
      )}
    </>
  );
}
