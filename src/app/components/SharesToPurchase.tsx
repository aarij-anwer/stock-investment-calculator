'use client';

import React from 'react';
import Spinner from './Spinner';

type Allocation = null | {
  shares: Record<string, number>;
  spent: number;
  leftover: number;
};

export default function SharesToPurchase({
  allocation,
  symbols,
  loading,
  failedSymbols,
  onRetry,
  cadPriceOf,
  amount,
  fractional,
  setFractional,
}: {
  allocation: Allocation;
  symbols: string[];
  loading: boolean;
  failedSymbols: string[];
  onRetry: () => void;
  cadPriceOf: (sym: string) => number;
  amount: number;
  fractional: boolean;
  setFractional: (val: boolean) => void;
}) {
  return (
    <>
      <h3 className="text-xl lg:text-2xl font-semibold text-neutral-700 dark:text-neutral-300 mb-3">
        Shares to Purchase
      </h3>

      <p role="status" className="sr-only">
        {loading ? 'Loading prices' : ''}
      </p>

      {!loading && failedSymbols.length > 0 ? (
        <div role="alert" className="text-neutral-700 dark:text-neutral-300">
          <p>
            Couldn’t get a price for{' '}
            <strong>{failedSymbols.join(', ')}</strong>, so there’s no split to
            show yet. Check the symbol or try again.
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 px-4 py-2 rounded-md border border-neutral-300 dark:border-neutral-600 hover:bg-neutral-50 dark:hover:bg-neutral-800/60 cursor-pointer"
          >
            Try again
          </button>
        </div>
      ) : !loading && !allocation ? (
        <p className="text-neutral-600 dark:text-neutral-300">
          Enter an amount and at least one symbol.
        </p>
      ) : (
        <div className="overflow-x-auto border border-neutral-200 dark:border-neutral-700 rounded-lg">
          <table className="w-full border-collapse text-neutral-900 dark:text-neutral-100">
            <thead className="bg-neutral-50 dark:bg-neutral-800">
              <tr className="border-b border-neutral-200 dark:border-neutral-700">
                <Th>Symbol</Th>
                <Th>Shares</Th>
                <Th>Cost (CAD)</Th>
              </tr>
            </thead>

            <tbody className="bg-white dark:bg-neutral-900">
              {(loading ? symbols : Object.keys(allocation!.shares)).map(
                (sym, i) => {
                  const qty = loading ? 0 : allocation!.shares[sym];
                  const cost = qty * cadPriceOf(sym);
                  const displayQty = fractional ? qty.toFixed(2) : qty;
                  return (
                    <tr
                      key={sym}
                      className={[
                        'border-t border-neutral-200 dark:border-neutral-700',
                        // optional zebra striping with good dark defaults:
                        i % 2 === 1
                          ? 'bg-neutral-50 dark:bg-neutral-900/60'
                          : '',
                      ].join(' ')}
                    >
                      <Td>{sym}</Td>
                      <Td>{loading ? <Spinner /> : displayQty}</Td>
                      <Td>{loading ? <Spinner /> : `$${cost.toFixed(2)}`}</Td>
                    </tr>
                  );
                }
              )}
            </tbody>

            <tfoot>
              <tr className="border-t border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800">
                <Td className="font-medium text-left">Budget</Td>
                <Td>&nbsp;</Td>
                <Td className="text-right font-medium">
                  ${amount.toFixed(2)} CAD
                </Td>
              </tr>
              <tr className="border-t border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800">
                <Td className="font-medium text-left">Total spent</Td>
                <Td>&nbsp;</Td>
                <Td className="text-right font-medium">
                  {loading ? (
                    <Spinner />
                  ) : (
                    `$${allocation!.spent.toFixed(2)} CAD`
                  )}
                </Td>
              </tr>
              <tr className="border-t border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800">
                <Td className="font-medium text-left">Leftover</Td>
                <Td>&nbsp;</Td>
                <Td className="text-right font-medium">
                  {loading ? (
                    <Spinner />
                  ) : (
                    `$${allocation!.leftover.toFixed(2)} CAD`
                  )}
                </Td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </>
  );
}

/* Local cells */
function Th({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <th
      className={[
        'text-center text-sm font-medium px-3 py-2',
        'text-neutral-700 dark:text-neutral-200',
        className,
      ].join(' ')}
    >
      {children}
    </th>
  );
}

function Td({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <td
      className={[
        'text-center p-2 align-middle',
        'text-neutral-800 dark:text-neutral-100',
        className,
      ].join(' ')}
    >
      {children}
    </td>
  );
}
