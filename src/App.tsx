import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Landing from "./pages/Landing";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";

const StaffBoard = import.meta.env.DEV && import.meta.env.MODE === "staff"
  ? lazy(() => import("./pages/StaffBoard")) : null;

const CloudStaffBoard = import.meta.env.VITE_AXE_CLOUD_BOARD === "true"
  ? lazy(() => import("./pages/CloudStaffBoard")) : null;
const StaffRoute = StaffBoard ?? CloudStaffBoard;

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/app" element={<Index />} />
          {StaffRoute && <Route path="/staff" element={<Suspense fallback={<p>Loading staff board…</p>}><StaffRoute /></Suspense>} />}
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
