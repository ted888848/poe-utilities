import { createRouter, createRootRoute } from "@tanstack/react-router";
import { App } from "./App";
import { currencyMarketRoute } from "./pages/CurrencyMarket/route";
import { homeRoute } from "./pages/Home";

export const rootRoute = createRootRoute({
  component: App,
});

const routeTree = rootRoute.addChildren([homeRoute, currencyMarketRoute]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
