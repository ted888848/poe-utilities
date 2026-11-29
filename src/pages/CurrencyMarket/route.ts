import { createRoute } from "@tanstack/react-router";
import type { POEVersion } from "@/types";
import { rootRoute } from "@/router";
import { currencyMarketSortIds, type CurrencyMarketSortId } from "./components/table-search";
import { CurrencyMarket } from "./page";

interface CurrencyMarketSearch {
  version: POEVersion | undefined;
  league: string | undefined;
  sort: CurrencyMarketSortId | undefined;
  desc: boolean;
  minVolume: number | undefined;
}

export const currencyMarketRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/currency-market",
  validateSearch: (search: Record<string, unknown>): CurrencyMarketSearch => ({
    version: search.version === "poe2" ? "poe2" : search.version === "poe1" ? "poe1" : undefined,
    league: typeof search.league === "string" ? search.league : undefined,
    sort: currencyMarketSortIds.includes(search.sort as CurrencyMarketSortId)
      ? (search.sort as CurrencyMarketSortId)
      : undefined,
    desc: search.desc === true || search.desc === "true",
    minVolume:
      typeof search.minVolume === "number" && Number.isFinite(search.minVolume) && search.minVolume >= 0
        ? search.minVolume
        : undefined,
  }),
  component: CurrencyMarket,
});
