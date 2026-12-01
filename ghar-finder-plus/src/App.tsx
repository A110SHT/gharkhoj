import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Outlet } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { PermissionProvider } from "@/contexts/PermissionContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import DashboardLayout from "@/components/DashboardLayout";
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
import DropdownDemo from "./pages/DropdownDemo";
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
import MyInvoice from "./pages/dashboard/MyInvoice";
import MyInvoiceManagement from "./pages/dashboard/MyInvoiceManagement";
import NotFound from "./pages/NotFound";
import DataTableDemo from "./pages/DataTableDemo";
import RoleManagement from "./pages/dashboard/RoleManagement";
import ClientMenu from "./pages/dashboard/ClientMenu";
import MenuEndpointMapping from "./pages/dashboard/MenuEndpointMapping";
import Permission from "./pages/dashboard/Permission";
import DropdownLists from "./pages/dashboard/DropdownLists";
import CheckPermission from "./pages/dashboard/CheckPermission";
import HomepageSettings from "./pages/dashboard/HomepageSettings";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <PermissionProvider>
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
            <Route path="/dropdown-demo" element={<DropdownDemo />} />
            <Route path="/tenant-link/verify" element={<TenantLinkVerify />} />
            {/* Dashboard nested layout */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <Outlet />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            >
              <Route index element={<Dashboard />} />
              <Route path="property-management" element={<PropertyManagement />} />
              <Route path="tenant-management" element={<TenantManagement />} />
              <Route path="user-management" element={<UserManagement />} />
              <Route path="role-management" element={<RoleManagement />} />
              <Route path="invoice-management" element={<InvoiceManagement />} />
              <Route path="my-invoice-management" element={<MyInvoiceManagement />} />
              <Route path="payment-management" element={<PaymentManagement />} />
              <Route path="search-properties" element={<SearchProperties />} />
              <Route path="saved-properties" element={<SavedProperties />} />
              <Route path="my-applications" element={<MyApplications />} />
              <Route path="my-properties" element={<MyProperties />} />
              <Route path="add-property" element={<AddProperty />} />
              <Route path="edit-property/:id" element={<EditProperty />} />
              <Route path="property-inquiries" element={<PropertyInquiries />} />
              <Route path="profile" element={<Profile />} />
              <Route path="settings" element={<Settings />} />
              <Route path="app-settings" element={<AppSettings />} />
              <Route path="usage-history" element={<UsageHistory />} />
              <Route path="my-usage-history" element={<MyUsageHistory />} />
              <Route path="my-invoices" element={<MyInvoice />} />
              <Route path="datatable-demo" element={<DataTableDemo />} />
              <Route path="client-menu" element={<ClientMenu />} />
              <Route path="menu-endpoint-mapping" element={<MenuEndpointMapping />} />
              <Route path="permissions" element={<Permission />} />
              <Route path="check-permission" element={<CheckPermission />} />
              <Route path="dropdown-lists" element={<DropdownLists />} />
              <Route path="homepage-settings" element={<HomepageSettings />} />
            </Route>

            {/* Alias route for typo path: /dashboared/my-properties */}
            <Route
              path="/dashboared/my-properties"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <MyProperties />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
        </PermissionProvider>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
