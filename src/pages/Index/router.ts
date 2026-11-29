import { createRoute } from "@tanstack/react-router";
import { rootRoute } from "@/router";
import { Index } from "./page";

export const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: Index,
});
