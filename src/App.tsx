import { ThemeProvider, createTheme } from "@mui/material/styles";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Outlet } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { Sidebar } from "./components/Sidebar";
import { queryClient } from "./lib/query-client";
const darkTheme = createTheme({
  palette: {
    mode: "dark",
  },
});
export function App() {
  return (
    <ThemeProvider theme={darkTheme}>
      <QueryClientProvider client={queryClient}>
        <div className="flex min-h-screen bg-gray-800 text-gray-100">
          <Sidebar />
          <main className="min-h-screen flex-1 p-6">
            <Outlet />
          </main>
        </div>
        <TanStackRouterDevtools />
        <ReactQueryDevtools />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
