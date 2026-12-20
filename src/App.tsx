import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import Login from "./pages/Login";
import GetStarted from "./pages/GetStarted";
import DonorDashboard from "./pages/DonorDashboard";
import ShelterDashboard from "./pages/ShelterDashboard";
import VolunteerDashboard from "./pages/VolunteerDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import DonationDetails from "./pages/DonationDetails";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/login" element={<Login />} />
          <Route path="/get-started" element={<GetStarted />} />
          <Route path="/donate" element={<Navigate to="/donor" replace />} />
          <Route path="/request-help" element={<Navigate to="/shelter" replace />} />
          <Route path="/volunteer" element={<VolunteerDashboard />} />
          <Route path="/tracking" element={<VolunteerDashboard initialView="tracking" />} />
          <Route path="/donor" element={<DonorDashboard />} />
          <Route path="/shelter" element={<ShelterDashboard />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/donation/:id" element={<DonationDetails />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
