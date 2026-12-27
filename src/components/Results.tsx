import type { Allocation } from "../lib/alloc";
import { dollarsAndCents } from "../shared/money";

const shareCount = new Intl.NumberFormat("en-CA", { maximumFractionDigits: 4 });

interface Props {
  allocation: Allocation;
  /** USD to CAD, when any holding needed it. */
  rate: number | null;
}

export function Results({ allocation, rate }: Props) {
  const { purchases, spent, leftover } = allocation;
  const cell = "px-2.5 py-2.5 sm:px-4";

  return (
    <section aria-labelledby="results" className="card p-4 sm:p-6">
      <h2 id="results" className="text-lg font-semibold tracking-tight">
        Shares to buy
      </h2>
      <table className="-mx-2.5 mt-2 w-[calc(100%+1.25rem)] text-left tabular-nums sm:-mx-4 sm:w-[calc(100%+2rem)]">
        <thead className="text-sm text-soft">
          <tr>
            <th scope="col" className={`${cell} font-medium`}>Symbol</th>
            <th scope="col" className={`${cell} text-right font-medium`}>Shares</th>
            <th scope="col" className={`${cell} text-right font-medium`}>Cost in CAD</th>
          </tr>
        </thead>
        <tbody>
          {purchases.map(({ symbol, shares, cost }) => (
            <tr key={symbol}>
              <th scope="row" className={`${cell} font-semibold`}>{symbol}</th>
              <td className={`${cell} text-right text-lg font-semibold text-accent`}>
                {shareCount.format(shares)}
              </td>
              <td className={`${cell} text-right`}>{dollarsAndCents(cost)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="mt-3 grid grid-cols-2 gap-2.5 sm:gap-3">
        {[
          { label: "Spent", value: spent },
          { label: "Left over", value: leftover },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-2xl bg-page px-4 py-3">
            <dt className="text-sm text-soft">{label}</dt>
            <dd className="text-lg font-medium tabular-nums">{dollarsAndCents(value)}</dd>
          </div>
        ))}
      </dl>
      {rate !== null && (
        <p className="mt-3 text-sm text-soft">US prices use 1 USD = {rate.toFixed(4)} CAD.</p>
      )}
    </section>
  );
}
