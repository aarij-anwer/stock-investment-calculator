# Smart Portfolio Allocator

**[smartportfolio.pages.dev](https://smartportfolio.pages.dev/)**

Enter an amount in Canadian dollars, pick a mix of funds, and see how many whole or fractional shares of each to buy.

Sister site: [RRSP Refund Calculator](https://github.com/aarij-anwer/rrsp-refund-calculator), at [rrsptopup.pages.dev](https://rrsptopup.pages.dev/). It can pass a refund here as the amount to invest.

The site uses Google Analytics to measure visits and basic interactions, but the amount you enter is not sent. Custom portfolios are saved in your browser. Symbols are sent to the price service to look them up.

## Run it

```bash
pnpm install
pnpm dev
```

`pnpm dev` uses the deployed site's prices. `pnpm preview` builds the site and runs the price functions locally too. `pnpm test` runs the tests, and `pnpm build` typechecks and builds to `dist/`.

`src/shared/` is copied from the RRSP repo. Make changes there first, then copy the folder here.

## How shares are worked out

- Nothing is shown until every holding with a percentage has a price.
- Whole shares are rounded down. Leftover cash then buys at most one more of each holding, starting with the one marked “First”, then the largest percentage. Whatever remains is shown as left over.
- Fractional shares are rounded down to four decimals.
- Only listings in USD and CAD are supported.

## Prices

[`functions/api/quote.ts`](functions/api/quote.ts) gets prices from Yahoo Finance. Set `TWELVE_DATA_API_KEY` in Cloudflare Pages to use Twelve Data as a backup for US listings. [`functions/api/fx.ts`](functions/api/fx.ts) gets the daily USD to CAD rate from Frankfurter. Both are cached for five minutes.

## Deploy

Cloudflare Pages, with build command `pnpm build` and output directory `dist`. `vercel.json` stops Vercel from building this version, so the old site stays up until it is redirected.

It is an estimate, not investment advice.
