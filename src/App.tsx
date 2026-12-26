import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Link, useSearchParams } from "react-router-dom";
import Landing from "./pages/Landing";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";

const StaffBoard = import.meta.env.DEV && import.meta.env.MODE === "staff"
  ? lazy(() => import("./pages/StaffBoard")) : null;

const CloudStaffBoard = import.meta.env.VITE_AXE_CLOUD_BOARD === "true"
  ? lazy(() => import("./pages/CloudStaffBoard")) : null;
const StaffRoute = StaffBoard ?? CloudStaffBoard;

const queryClient = new QueryClient();

function Dashboard() {
  const [params] = useSearchParams();
  if (!StaffRoute) return <Index />;
  const shared = params.get('board') === 'shared';
  return <>
    <nav aria-label="Dashboard mode" className="flex flex-wrap items-center gap-3 border-b bg-background px-4 py-3 text-sm">
      <span className="font-bold">Dashboard view</span>
      <Link className="rounded border px-2 py-1 aria-[current=page]:bg-muted" to="/app" aria-current={!shared ? 'page' : undefined}>Local dashboard</Link>
      <Link className="rounded border px-2 py-1 aria-[current=page]:bg-muted" to="/app?board=shared" aria-current={shared ? 'page' : undefined}>Shared lanes</Link>
    </nav>
    {shared ? <Suspense fallback={<p>Loading shared lanes…</p>}><StaffRoute /></Suspense> : <Index />}
  </>;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/app" element={<Dashboard />} />
          {StaffRoute && <Route path="/staff" element={<><nav aria-label="Staff board view" className="border-b bg-background px-4 py-3 text-sm"><Link to="/app?board=shared" className="underline">Open shared lanes in dashboard</Link></nav><Suspense fallback={<p>Loading staff board…</p>}><StaffRoute /></Suspense></>} />}
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
