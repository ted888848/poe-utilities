import { createRoute } from "@tanstack/react-router";
import { rootRoute } from "@/router";
import { Castles } from "./page";

export const castlesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/castles",
  component: Castles,
});
