import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import Index from "./pages/Index";
import Properties from "./pages/Properties";
import Agencies from "./pages/Agencies";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import EmailVerification from "./pages/EmailVerification";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import TenantLinkVerify from "./pages/TenantLinkVerify";
import PropertyDetail from "./pages/PropertyDetail";
import AgencyProfile from "./pages/AgencyProfile";
import SearchResults from "./pages/SearchResults";
import Dashboard from "./pages/Dashboard";
import PropertyManagement from "./pages/dashboard/PropertyManagement";
import TenantManagement from "./pages/dashboard/TenantManagement";
import UserManagement from "./pages/dashboard/UserManagement";
import InvoiceManagement from "./pages/dashboard/InvoiceManagement";
import PaymentManagement from "./pages/dashboard/PaymentManagement";
import SearchProperties from "./pages/dashboard/SearchProperties";
import SavedProperties from "./pages/dashboard/SavedProperties";
import MyApplications from "./pages/dashboard/MyApplications";
import MyProperties from "./pages/dashboard/MyProperties";
import AddProperty from "./pages/dashboard/AddProperty";
import EditProperty from "./pages/dashboard/EditProperty";
import PropertyInquiries from "./pages/dashboard/PropertyInquiries";
import Profile from "./pages/dashboard/Profile";
import Settings from "./pages/dashboard/Settings";
import AppSettings from "./pages/dashboard/AppSettings";
import UsageHistory from "./pages/dashboard/UsageHistory";
import MyUsageHistory from "./pages/dashboard/MyUsageHistory";
import NotFound from "./pages/NotFound";
import DataTableDemo from "./pages/DataTableDemo";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/properties" element={<Properties />} />
            <Route path="/property/:id" element={<PropertyDetail />} />
            <Route path="/agencies" element={<Agencies />} />
            <Route path="/agency/:id" element={<AgencyProfile />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/verify-email" element={<EmailVerification />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/search" element={<SearchResults />} />
            <Route path="/tenant-link/verify" element={<TenantLinkVerify />} />
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            
            {/* Dashboard Routes */}
            <Route path="/dashboard/property-management" element={<ProtectedRoute><PropertyManagement /></ProtectedRoute>} />
            <Route path="/dashboard/tenant-management" element={<ProtectedRoute><TenantManagement /></ProtectedRoute>} />
            <Route path="/dashboard/user-management" element={<ProtectedRoute><UserManagement /></ProtectedRoute>} />
            <Route path="/dashboard/invoice-management" element={<ProtectedRoute><InvoiceManagement /></ProtectedRoute>} />
            <Route path="/dashboard/payment-management" element={<ProtectedRoute><PaymentManagement /></ProtectedRoute>} />
            <Route path="/dashboard/search-properties" element={<ProtectedRoute><SearchProperties /></ProtectedRoute>} />
            <Route path="/dashboard/saved-properties" element={<ProtectedRoute><SavedProperties /></ProtectedRoute>} />
            <Route path="/dashboard/my-applications" element={<ProtectedRoute><MyApplications /></ProtectedRoute>} />
            <Route path="/dashboard/my-properties" element={<ProtectedRoute><MyProperties /></ProtectedRoute>} />
            <Route path="/dashboard/add-property" element={<ProtectedRoute><AddProperty /></ProtectedRoute>} />
            <Route path="/dashboard/edit-property/:id" element={<ProtectedRoute><EditProperty /></ProtectedRoute>} />
            <Route path="/dashboard/property-inquiries" element={<ProtectedRoute><PropertyInquiries /></ProtectedRoute>} />
            <Route path="/dashboard/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/dashboard/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
            <Route path="/dashboard/app-settings" element={<ProtectedRoute><AppSettings /></ProtectedRoute>} />
            <Route path="/dashboard/usage-history" element={<ProtectedRoute><UsageHistory /></ProtectedRoute>} />
            <Route path="/dashboard/my-usage-history" element={<ProtectedRoute><MyUsageHistory /></ProtectedRoute>} />
            <Route path="/dashboard/datatable-demo" element={<DataTableDemo />} />
            
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
