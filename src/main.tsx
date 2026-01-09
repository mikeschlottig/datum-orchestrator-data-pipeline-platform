import '@/lib/errorReporter';
import { enableMapSet } from "immer";
enableMapSet();
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  createBrowserRouter,
  RouterProvider,
} from "react-router-dom";
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { RouteErrorBoundary } from '@/components/RouteErrorBoundary';
import '@/index.css'
import { HomePage } from '@/pages/HomePage'
import { GraphPage } from '@/pages/GraphPage'
import { AssetsPage } from '@/pages/AssetsPage'
import { RunsPage } from '@/pages/RunsPage'
import { IntegrationsPage } from '@/pages/IntegrationsPage'
import { AppLayout } from '@/components/layout/AppLayout'
import { Toaster } from "@/components/ui/sonner";
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 5,
      retry: 1,
    },
  },
});
const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout container><HomePage /></AppLayout>,
    errorElement: <RouteErrorBoundary />,
  },
  {
    path: "/graph",
    element: <AppLayout fullWidth><GraphPage /></AppLayout>,
    errorElement: <RouteErrorBoundary />,
  },
  {
    path: "/assets",
    element: <AppLayout container><AssetsPage /></AppLayout>,
    errorElement: <RouteErrorBoundary />,
  },
  {
    path: "/runs",
    element: <AppLayout container><RunsPage /></AppLayout>,
    errorElement: <RouteErrorBoundary />,
  },
  {
    path: "/integrations",
    element: <AppLayout container><IntegrationsPage /></AppLayout>,
    errorElement: <RouteErrorBoundary />,
  },
]);
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary>
        <RouterProvider router={router} />
        <Toaster position="bottom-right" theme="dark" />
      </ErrorBoundary>
    </QueryClientProvider>
  </StrictMode>,
)