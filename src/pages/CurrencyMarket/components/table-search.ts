export const currencyMarketSortIds = [
  "item",
  "primaryPrice",
  "divinePrice",
  "divineEquivalent",
  "tradeDirection",
  "priceSpread",
  "primaryVolume24h",
  "divineVolume24h",
  "estimatedIncome24h",
] as const;

export type CurrencyMarketSortId = (typeof currencyMarketSortIds)[number];
