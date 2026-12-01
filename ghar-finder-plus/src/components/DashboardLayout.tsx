import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Building2, FileText, Heart, Home, PlusCircle, Search, Settings, User, CreditCard, History, Shield, ChevronDown, ChevronRight, Menu, X } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { navigation, NavigationNode } from '@/services/navigation';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const { userRole, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuTree, setMenuTree] = React.useState<NavigationNode[]>([]);
  const [loadingMenu, setLoadingMenu] = React.useState<boolean>(false);
  const [menuError, setMenuError] = React.useState<string | null>(null);
  const [expanded, setExpanded] = React.useState<Record<string, boolean>>({});
  const [sidebarOpen, setSidebarOpen] = React.useState<boolean>(false);
  const [searchQuery, setSearchQuery] = React.useState<string>('');

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  // Fallback static menus
  const adminMenuItems = [
    { name: 'Dashboard', path: '/dashboard', icon: Home },
    { name: 'All Properties', path: '/dashboard/property-management', icon: Building2 },
    { name: 'All Tenants', path: '/dashboard/tenant-management', icon: User },
    { name: 'User Management', path: '/dashboard/user-management', icon: Shield },
    { name: 'Role Management', path: '/dashboard/role-management', icon: Shield },
    { name: 'Permission Management', path: '/dashboard/permission-management', icon: Shield },
    { name: 'All Invoices', path: '/dashboard/invoice-management', icon: FileText },
    { name: 'All Payments', path: '/dashboard/payment-management', icon: CreditCard },
    { name: 'Usage History', path: '/dashboard/usage-history', icon: History },
    { name: 'Profile', path: '/dashboard/profile', icon: User },
    { name: 'Client Menu', path: '/dashboard/client-menu', icon: Settings },
    { name: 'Settings', path: '/dashboard/settings', icon: Settings },
    { name: 'App Settings', path: '/dashboard/app-settings', icon: Settings },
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

  // Load dynamic menu from backend
  React.useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoadingMenu(true);
      setMenuError(null);
      try {
        const tree = await navigation.get();
        if (mounted) setMenuTree(tree || []);
      } catch (e: any) {
        if (mounted) setMenuError(e?.message || 'Failed to load menu');
      } finally {
        if (mounted) setLoadingMenu(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [role, isAdmin]);

  // Initialize sidebar state based on viewport (open on desktop, closed on mobile)
  React.useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const update = () => setSidebarOpen(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Close mobile sidebar on route change
  React.useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    if (mq.matches) setSidebarOpen(false);
  }, [location.pathname]);

  const toggleExpand = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Persist expanded/collapsed state
  React.useEffect(() => {
    try {
      const raw = localStorage.getItem('sidebar:expanded');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          setExpanded(parsed);
        }
      }
    } catch { /* ignore */ }
  }, []);

  React.useEffect(() => {
    try {
      localStorage.setItem('sidebar:expanded', JSON.stringify(expanded));
    } catch { /* ignore */ }
  }, [expanded]);

  const getIcon = (idOrPath?: string) => {
    const p = (idOrPath || '').toLowerCase();
    if (p.includes('dashboard')) return Home;
    if (p.includes('my-properties') || p.includes('property')) return Building2;
    if (p.includes('tenant')) return User;
    if (p.includes('user-management')) return Shield;
    if (p.includes('role-management')) return Shield;
    if (p.includes('permission')) return Shield;
    if (p.includes('invoice')) return FileText;
    if (p.includes('payment')) return CreditCard;
    if (p.includes('my-usage-history') || p.includes('usage-history')) return History;
    if (p.includes('profile')) return User;
    if (p.includes('client-menu')) return Settings;
    if (p.includes('app-settings') || p.includes('settings')) return Settings;
    if (p.includes('add-property')) return PlusCircle;
    if (p.includes('search')) return Search;
    if (p.includes('saved')) return Heart;
    return FileText;
  };

  // Filter out non-navigational action types (e.g., Button, Widget)
  const filterTree = (nodes: NavigationNode[]): NavigationNode[] =>
    (nodes || [])
      .filter((n) => n.type === 'Menu' || n.type === 'Page')
      .map((n) => ({ ...n, children: filterTree(n.children || []) }));

  const effectiveMenuDynamic = filterTree(menuTree);
  const extras: NavigationNode[] = isAdmin ? [{
    id: 'static-dropdown-lists',
    key: 'Dropdown Lists',
    displayName: 'Dropdown Lists',
    path: '/dashboard/dropdown-lists',
    type: 'Page',
    sortOrder: 999,
    icon: 'Settings',
    children: []
  }, {
    id: 'static-homepage-settings',
    key: 'Homepage Settings',
    displayName: 'Homepage Settings',
    path: '/dashboard/homepage-settings',
    type: 'Page',
    sortOrder: 1000,
    icon: 'Settings',
    children: []
  }] : [];
  const effectiveMenu = [...effectiveMenuDynamic, ...extras];

  // Determine deep active state (self or any descendant matches route)
  const isNodeActive = (node: NavigationNode, pathname: string): boolean => {
    const selfActive = node.path
      ? (pathname === node.path || pathname.startsWith(node.path + '/'))
      : false;
    const childActive = (node.children || []).some((c) => isNodeActive(c, pathname));
    return selfActive || childActive;
  };

  // Auto-expand ancestors of the active route
  React.useEffect(() => {
    const idsToExpand = new Set<string>();
    const walk = (node: NavigationNode): boolean => {
      const active = isNodeActive(node, location.pathname);
      const anyChildActive = (node.children || []).map(walk).some(Boolean);
      if (active && (node.children || []).length > 0) {
        idsToExpand.add(node.id);
      }
      return active || anyChildActive;
    };
    effectiveMenu.forEach(walk);
    if (idsToExpand.size > 0) {
      setExpanded((prev) => {
        const next = { ...prev };
        idsToExpand.forEach((id) => { next[id] = true; });
        return next;
      });
    }
  }, [location.pathname, effectiveMenu]);

  // Filter menu by search query
  const matchesQuery = (node: NavigationNode, q: string): boolean => {
    const label = (node.displayName || node.key || '').toLowerCase();
    const path = (node.path || '').toLowerCase();
    const query = q.trim().toLowerCase();
    if (!query) return true;
    const selfMatch = label.includes(query) || path.includes(query);
    const childMatch = (node.children || []).some((c) => matchesQuery(c, q));
    return selfMatch || childMatch;
  };

  const filterBySearch = (nodes: NavigationNode[], q: string): NavigationNode[] => {
    return (nodes || []).map((n) => ({ ...n, children: filterBySearch(n.children || [], q) }))
      .filter((n) => matchesQuery(n, q));
  };

  const filteredMenu = filterBySearch(effectiveMenu, searchQuery);

  const renderNodes = (nodes: NavigationNode[], level: number = 0): React.ReactNode => {
    return nodes.map((node) => {
      const isActiveLeaf = node.path ? (location.pathname === node.path || location.pathname.startsWith(node.path + '/')) : false;
      const isActiveDeep = isNodeActive(node, location.pathname);
      const DynamicIcon = node.icon ? (LucideIcons as any)[node.icon] : null;
      const Icon = DynamicIcon || getIcon(node.path || node.key);
      const label = node.displayName || node.key;
      const hasChildren = !!(node.children && node.children.length > 0);
      const isExpanded = expanded[node.id] ?? false;

      return (
        <div key={node.id}>
          {/* Row */}
          <div className="flex items-center justify-between">
            {node.path ? (
              <Link
                to={node.path}
                onClick={(e) => {
                  if (hasChildren) {
                    e.preventDefault();
                    toggleExpand(node.id);
                  }
                }}
                className={`group flex items-center w-full px-2 py-2 text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                  (isActiveLeaf || isActiveDeep)
                    ? 'bg-accent/10 text-foreground shadow-[inset_2px_0_0_0_hsl(var(--accent))]'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                aria-current={isActiveLeaf ? 'page' : undefined}
                aria-expanded={hasChildren ? isExpanded : undefined}
              >
                {/* Show icon only for top-level items */}
                {level === 0 ? <Icon className="mr-3 h-4 w-4" /> : null}
                {label} 
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => hasChildren ? toggleExpand(node.id) : undefined}
                className={`group flex items-center w-full px-2 py-2 text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                  isActiveDeep
                    ? 'bg-accent/10 text-foreground shadow-[inset_2px_0_0_0_hsl(var(--accent))]'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                aria-expanded={hasChildren ? isExpanded : undefined}
              >
                {level === 0 ? <Icon className="mr-3 h-4 w-4" /> : null}
                {label}
              </button>
            )}
            {hasChildren ? (
              <Button
                variant="ghost"
                size="icon"
                aria-label={isExpanded ? 'Collapse' : 'Expand'}
                onClick={() => toggleExpand(node.id)}
              >
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </Button>
            ) : null}
          </div>

          {/* Children */}
          {hasChildren ? (
            <div className={`ml-4 grid transition-all duration-200 ease-out ${isExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
              <div className="overflow-hidden">
                {renderNodes(node.children, level + 1)}
              </div>
            </div>
          ) : null}
        </div>
      );
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="flex h-screen">
        {/* Sidebar */}
        {/* Overlay for mobile */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-30 bg-black/40 md:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        <div
          className={
            `fixed inset-y-0 left-0 z-40 w-64 bg-card border-r border-border transform transition-transform duration-200 ` +
            `${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:static md:translate-x-0`
          }
          aria-label="Sidebar navigation"
        >
          <div className="flex h-16 items-center border-b border-border px-6 justify-between">
            <Link to="/" className="flex items-center space-x-2">
              <Building2 className="h-6 w-6 text-primary" />
              <span className="text-xl font-bold">GharKhoj</span>
            </Link>
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label="Close menu"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
          
          {/* Sidebar search */}
          <div className="p-4">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search menu..."
                className="pl-8 h-9"
                aria-label="Search menu"
              />
            </div>
          </div>
          <nav className="flex-1 space-y-1 p-4 overflow-y-auto" role="navigation">
            {menuError && menuTree.length === 0 && (
              <p className="text-sm text-destructive">{menuError}</p>
            )}
            {loadingMenu && menuTree.length === 0 && (
              <p className="text-sm text-muted-foreground">Loading menu...</p>
            )}
            {!loadingMenu && !menuError && menuTree.length === 0 && (
              <p className="text-sm text-muted-foreground">No menu items configured for your role.</p>
            )}
            {renderNodes(filteredMenu)}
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
          {/* Mobile top bar */}
          <div className="md:hidden flex h-14 items-center border-b border-border px-4 justify-between bg-card">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Open menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <Link to="/" className="flex items-center space-x-2">
              <Building2 className="h-5 w-5 text-primary" />
              <span className="text-base font-semibold">GharKhoj</span>
            </Link>
            <div className="w-8" />
          </div>
          <main className="flex-1 overflow-x-hidden overflow-y-auto bg-background p-6">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
};

export default DashboardLayout;