export const SITES = {
  rrsp: { url: "https://rrsptopup.pages.dev/", name: "RRSP refund" },
  portfolio: { url: "https://smartportfolio.pages.dev/", name: "Portfolio" },
};

export type SiteId = keyof typeof SITES;
