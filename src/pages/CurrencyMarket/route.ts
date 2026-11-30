import { createRoute } from "@tanstack/react-router";
import { rootRoute } from "@/router";
import type { POEVersion } from "@/types";
import { currencyMarketSortIds, type CurrencyMarketSortId } from "./components/table-search";
import { DEFAULT_MINIMUM_VOLUME, DEFAULT_STATISTICS_HOURS } from "./consts";
import { CurrencyMarket } from "./page";

interface CurrencyMarketSearch {
  version: POEVersion;
  league: string | undefined;
  sort: CurrencyMarketSortId | undefined;
  desc: boolean;
  minVolume: number | "";
  hours: number | "";
}

export const currencyMarketRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/currency-market",
  validateSearch: (search: Record<string, unknown>): CurrencyMarketSearch => ({
    version: search.version === "poe2" ? "poe2" : "poe1",
    league: typeof search.league === "string" ? search.league : undefined,
    sort: currencyMarketSortIds.includes(search.sort as CurrencyMarketSortId) ? (search.sort as CurrencyMarketSortId) : undefined,
    desc: search.desc === true || search.desc === "true",
    minVolume:
      search.minVolume === ""
        ? ""
        : typeof search.minVolume === "number" && Number.isFinite(search.minVolume) && search.minVolume >= 0
          ? search.minVolume
          : DEFAULT_MINIMUM_VOLUME,
    hours:
      search.hours === ""
        ? ""
        : typeof search.hours === "number" && Number.isInteger(search.hours) && search.hours >= 1 && search.hours <= 24
          ? search.hours
          : DEFAULT_STATISTICS_HOURS,
  }),
  component: CurrencyMarket,
});
