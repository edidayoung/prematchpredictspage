import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    // Preload routes on hover for instant navigation
    defaultPreload: 'intent',
    // Faster pending component display
    defaultPendingMs: 100,
    defaultPendingMinMs: 500,
  });

  return router;
};
