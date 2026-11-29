import { createRoute } from "@tanstack/react-router";
import { rootRoute } from "@/router";
import { CurrencyMarket } from "./page";

export const currencyMarketRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/currency-market",
  component: CurrencyMarket,
});
