import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppProvider } from "@/contexts/AppContext";
import ExecutiveDashboard from "./pages/ExecutiveDashboard";
import SchoolsList from "./pages/SchoolsList";
import SchoolDetail from "./pages/SchoolDetail";
import Comparatives from "./pages/Comparatives";
import Components from "./pages/Components";
import About from "./pages/About";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AppProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<ExecutiveDashboard />} />
            <Route path="/escolas" element={<SchoolsList />} />
            <Route path="/escolas/:slug" element={<SchoolDetail />} />
            <Route path="/comparativos" element={<Comparatives />} />
            <Route path="/componentes" element={<Components />} />
            <Route path="/sobre" element={<About />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AppProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
