import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Building2, FileText, Heart, Home, MessageSquare, PlusCircle, Search, Settings, User, CreditCard, History, Shield } from 'lucide-react';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const { userRole, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  const adminMenuItems = [
    { name: 'Dashboardddddddd', path: '/dashboard', icon: Home },
    { name: 'All Properties', path: '/dashboard/property-management', icon: Building2 },
    { name: 'All Tenants', path: '/dashboard/tenant-management', icon: User },
    { name: 'User Management', path: '/dashboard/user-management', icon: Shield },
    { name: 'Role Management', path: '/dashboard/role-management', icon: Shield },
    { name: 'All Invoices', path: '/dashboard/invoice-management', icon: FileText },
    { name: 'All Payments', path: '/dashboard/payment-management', icon: CreditCard },
    { name: 'Usage History', path: '/dashboard/usage-history', icon: History },
    { name: 'Profile', path: '/dashboard/profile', icon: User },
    { name: 'Settings', path: '/dashboard/settings', icon: Settings },
    { name: 'App Settings', path: '/dashboard/app-settings', icon: Settings },
    { name: 'Homepage Settings', path: '/dashboard/homepage-settings', icon: Settings },
  ];

  const ownerMenuItems = [
    { name: 'Dashboard', path: '/dashboard', icon: Home },
    { name: 'My Properties', path: '/dashboard/my-properties', icon: Building2 },
    { name: 'Tenants', path: '/dashboard/tenant-management', icon: User },
    { name: 'Invoices', path: '/dashboard/invoice-management', icon: FileText },
    { name: 'Payments', path: '/dashboard/payment-management', icon: CreditCard },
    { name: 'Usage History', path: '/dashboard/usage-history', icon: History },
    { name: 'Add Property', path: '/dashboard/add-property', icon: PlusCircle },
    { name: 'Profile', path: '/dashboard/profile', icon: User },
    { name: 'Settings', path: '/dashboard/settings', icon: Settings },
  ];

  const seekerMenuItems = [
    { name: 'Dashboard', path: '/dashboard', icon: Home },
    { name: 'My Usage History', path: '/dashboard/my-usage-history', icon: History },
    { name: 'My Invoices', path: '/dashboard/invoice-management', icon: FileText },
    { name: 'Payments', path: '/dashboard/payment-management', icon: CreditCard },
    { name: 'Search Properties', path: '/dashboard/search-properties', icon: Search },
    { name: 'Saved Properties', path: '/dashboard/saved-properties', icon: Heart },
    { name: 'My Applications', path: '/dashboard/my-applications', icon: FileText },
    { name: 'Profile', path: '/dashboard/profile', icon: User },
    { name: 'Settings', path: '/dashboard/settings', icon: Settings },
  ];

  const normalize = (role?: string | null) => {
    if (!role) return null;
    const r = role.trim();
    const lower = r.toLowerCase();
    if (lower === 'admin') return 'Admin';
    if (lower === 'superadmin') return 'Admin';
    if (lower === 'tenant') return 'Tenant';
    if (lower === 'landlord' || lower === 'owner') return 'Landlord';
    if (lower === 'agent') return 'Agent';
    return r.charAt(0).toUpperCase() + r.slice(1).toLowerCase();
  };
  const role = normalize(userRole);
  const menuItems = isAdmin 
    ? adminMenuItems 
    : role === 'Tenant'
      ? seekerMenuItems 
      : ownerMenuItems;

  return (
    <div className="min-h-screen bg-background">
      <div className="flex h-screen">
        {/* Sidebar */}
        <div className="w-64 bg-card border-r border-border">
          <div className="flex h-16 items-center border-b border-border px-6">
            <Link to="/" className="flex items-center space-x-2">
              <Building2 className="h-6 w-6 text-primary" />
              <span className="text-xl font-bold">GharKhoj</span>
            </Link>
          </div>
          
          <nav className="flex-1 space-y-1 p-4">
            {menuItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`group flex items-center px-2 py-2 text-sm font-medium rounded-md transition-colors ${
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                  }`}
                >
                  <item.icon className="mr-3 h-4 w-4" />
                  {item.name}
                </Link>
              );
            })}
          </nav>
          
          <div className="border-t border-border p-4">
            <Button
              variant="ghost"
              onClick={handleLogout}
              className="w-full justify-start"
            >
              <Home className="mr-3 h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>

        {/* Main content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <main className="flex-1 overflow-x-hidden overflow-y-auto bg-background p-6">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
};

export default DashboardLayout;