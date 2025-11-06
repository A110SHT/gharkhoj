import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Shield, AlertTriangle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

interface RoleGuardProps {
  children: React.ReactNode;
  allowedRoles?: string[];
  requireAdmin?: boolean;
  fallback?: React.ReactNode;
  showFallback?: boolean;
}

const RoleGuard: React.FC<RoleGuardProps> = ({
  children,
  allowedRoles = [],
  requireAdmin = false,
  fallback,
  showFallback = true
}) => {
  const { userRole, isAdmin, user } = useAuth();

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
  const effectiveRole = normalize(userRole);
  const allowedNorm = allowedRoles.map(normalize).filter(Boolean) as string[];

  // Check if user has required admin privileges
  if (requireAdmin && !isAdmin) {
    if (!showFallback) return null;
    
    return fallback || (
      <Card className="max-w-md mx-auto mt-8">
        <CardContent className="flex flex-col items-center justify-center p-8 text-center">
          <Shield className="h-16 w-16 text-muted-foreground mb-4" />
          <h2 className="text-2xl font-bold text-muted-foreground mb-2">Admin Access Required</h2>
          <p className="text-muted-foreground">
            You need administrator privileges to access this feature.
          </p>
        </CardContent>
      </Card>
    );
  }

  // Check if user has one of the allowed roles
  if (allowedNorm.length > 0 && effectiveRole && !allowedNorm.includes(effectiveRole)) {
    if (!showFallback) return null;
    
    return fallback || (
      <Card className="max-w-md mx-auto mt-8">
        <CardContent className="flex flex-col items-center justify-center p-8 text-center">
          <AlertTriangle className="h-16 w-16 text-muted-foreground mb-4" />
          <h2 className="text-2xl font-bold text-muted-foreground mb-2">Access Restricted</h2>
          <p className="text-muted-foreground mb-2">
            This feature is only available to users with the following roles:
          </p>
          <div className="flex flex-wrap gap-2 justify-center">
            {allowedRoles.map((role) => (
              <span
                key={role}
                className="px-2 py-1 bg-muted text-muted-foreground rounded-md text-sm"
              >
                {role}
              </span>
            ))}
          </div>
          <p className="text-sm text-muted-foreground mt-4">
            Your current role: <span className="font-medium">{userRole || 'None'}</span>
          </p>
        </CardContent>
      </Card>
    );
  }

  // User has access, render children
  return <>{children}</>;
};

export default RoleGuard;