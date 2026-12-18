export const currencyMarketSortIds = [
  "item",
  "primaryPrice",
  "chaosPrice",
  "divinePrice",
  "tradeDirection",
  "priceSpread",
  "primaryVolume24h",
  "chaosVolume24h",
  "divineVolume24h",
  "estimatedIncome24h",
] as const;

export type CurrencyMarketSortId = (typeof currencyMarketSortIds)[number];
