import { createRouter, createRootRoute } from "@tanstack/react-router";
import { App } from "./App";
import { currencyMarketRoute } from "./pages/CurrencyMarket/route";
import { homeRoute } from "./pages/Home";
import { castlesRoute } from "./pages/Castles";

export const rootRoute = createRootRoute({
  component: App,
});

const routeTree = rootRoute.addChildren([homeRoute, currencyMarketRoute, castlesRoute]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
