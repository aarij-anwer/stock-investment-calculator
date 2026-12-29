# Smart Portfolio Allocator

**Try it: [smart-portfolio-allocator.vercel.app](https://smart-portfolio-allocator.vercel.app/)**

Enter an amount in Canadian dollars, pick a strategy, and see how many shares of each ETF to buy at current prices. US prices are converted to CAD.

It is for information only, not financial advice.

## Strategies

| Strategy | Mix |
| --- | --- |
| Aggressive | SPTE 40%, SPUS 40%, SPWO 10%, SPRE 10% |
| Balanced | SPUS 40%, SPWO 25%, SPTE 20%, SPRE 15% |
| Defensive | SPSK 40%, SPRE 40%, SPUS 15%, SPTE 5% |
| Custom | Your own mix of up to 10 symbols |

A saved Custom mix is kept in your browser's local storage.

## Linking to it

| Parameter | Example | Effect |
| --- | --- | --- |
| `amount` | `?amount=5000` | Fills in the amount in CAD. Defaults to 750 if missing or invalid. |
| `strategy` | `?strategy=balanced` | Picks the strategy. Defaults to `aggressive`. |

The [RRSP Refund Calculator](https://rrsptopup.pages.dev/) ([source](https://github.com/aarij-anwer/rrsp-refund-calculator)) uses `amount` to pass a tax refund here.

## Run it

```bash
npm install
npm run dev
```

Then open [localhost:3000](http://localhost:3000). `npm run build` makes a production build, and `npm run lint` checks the code.

No API keys are needed. These optional ones, set in `.env.local`, add backup price sources:

- `TWELVE_DATA_API_KEY`
- `ALPHA_VANTAGE_API_KEY`

## How it works

- **Fractional shares** (the default) split the amount exactly by weight.
- **Whole shares** round each holding down, then spend what's left on more shares, starting with the priority holding.
- **Prices** come from Yahoo Finance, falling back to Stooq, Twelve Data, Alpha Vantage and Investing.com. They are cached for 5 minutes and may be delayed. No split is shown until every holding has a price.
- **The exchange rate** comes from Frankfurter, falling back to exchangerate.host. If both fail, the page uses 1.40.

A symbol with no suffix is tried as a US listing first, then on Canadian exchanges. Add the suffix to choose one, such as `BTCC.TO`.

The allocation logic is in [`src/lib/alloc.ts`](src/lib/alloc.ts), and the price and exchange rate lookups are in [`src/app/api`](src/app/api).
