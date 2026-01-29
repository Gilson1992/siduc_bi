import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppProvider } from "@/contexts/AppContext";
import { Suspense, lazy } from "react";
import { ShellLayout } from "@/components/ShellLayout";

// Presence pages (existing)
const ExecutiveDashboard = lazy(() => import("./pages/ExecutiveDashboard"));
const SchoolsList = lazy(() => import("./pages/SchoolsList"));
const SchoolDetail = lazy(() => import("./pages/SchoolDetail"));
const Comparatives = lazy(() => import("./pages/Comparatives"));
const Components = lazy(() => import("./pages/Components"));
const About = lazy(() => import("./pages/About"));
const NotFound = lazy(() => import("./pages/NotFound"));

// i-Diário page (new)
const IDiario = lazy(() => import("./pages/IDiario"));

const queryClient = new QueryClient();

const RouteFallback = () => (
  <div className="min-h-[50vh] flex items-center justify-center">
    <p className="text-sm text-muted-foreground">Carregando…</p>
  </div>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AppProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              {/* Shell Layout with Sidebar */}
              <Route element={<ShellLayout />}>
                {/* Presence routes (existing - unchanged) */}
                <Route path="/" element={<ExecutiveDashboard />} />
                <Route path="/escolas" element={<SchoolsList />} />
                <Route path="/escolas/:slug" element={<SchoolDetail />} />
                <Route path="/comparativos" element={<Comparatives />} />
                <Route path="/componentes" element={<Components />} />
                <Route path="/sobre" element={<About />} />
                
                {/* i-Diário route (new) */}
                <Route path="/i-diario" element={<IDiario />} />
              </Route>
              
              {/* 404 - outside shell */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AppProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
