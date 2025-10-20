import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import DashboardLayout from '@/components/DashboardLayout';
import PageHeader from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Building2, Eye, Heart, MessageSquare, PlusCircle, TrendingUp } from 'lucide-react';
import { api, Property, Tenant } from '@/services/api';

const Dashboard = () => {
  const { user, userRole } = useAuth();
  const [myTenant, setMyTenant] = useState<Tenant | null>(null);
  const [myProperty, setMyProperty] = useState<Property | null>(null);
  const [loadingTenancy, setLoadingTenancy] = useState<boolean>(false);

  const renderSeekerDashboard = () => (
    <div className="space-y-6">
      <PageHeader 
        title={`Welcome back, ${user?.email?.split('@')[0]}!`}
        description="Find your perfect home today"
      />

      {/* Rented Property Details (Tenant view) */}
      <Card>
        <CardHeader>
          <CardTitle>Your Rental</CardTitle>
        </CardHeader>
        <CardContent>
          {loadingTenancy ? (
            <p className="text-sm text-muted-foreground">Loading your rental details...</p>
          ) : myTenant && myProperty ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-semibold">{myProperty.title}</h3>
                {myTenant.unitNumber ? (
                  <Badge variant="secondary">Unit {myTenant.unitNumber}</Badge>
                ) : null}
              </div>
              <p className="text-sm text-muted-foreground">
                {myProperty.address}, {myProperty.city}, {myProperty.state} {myProperty.zipCode}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3">
                <div>
                  <p className="text-sm text-muted-foreground">Monthly Rent</p>
                  <p className="text-base font-medium">₹{(myTenant.monthlyRent ?? myProperty.price ?? 0).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Security Deposit</p>
                  <p className="text-base font-medium">₹{(myTenant.securityDeposit ?? 0).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Lease</p>
                  <p className="text-base font-medium">
                    {myTenant.leaseStartDate ? new Date(myTenant.leaseStartDate).toLocaleDateString() : '—'}
                    {' '}to{' '}
                    {myTenant.leaseEndDate ? new Date(myTenant.leaseEndDate).toLocaleDateString() : '—'}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No rental linked to your account yet.</p>
          )}
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Saved Properties</CardTitle>
            <Heart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">12</div>
            <p className="text-xs text-muted-foreground">+2 from last week</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Applications</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">5</div>
            <p className="text-xs text-muted-foreground">3 pending responses</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Profile Views</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">28</div>
            <p className="text-xs text-muted-foreground">This month</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Luxury Apartment in Downtown</p>
              <p className="text-sm text-muted-foreground">Application submitted</p>
            </div>
            <Badge variant="secondary">Pending</Badge>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Modern Villa in Suburbs</p>
              <p className="text-sm text-muted-foreground">Saved to favorites</p>
            </div>
            <Badge variant="outline">Saved</Badge>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Cozy Studio Near Park</p>
              <p className="text-sm text-muted-foreground">Viewed property details</p>
            </div>
            <Badge variant="outline">Viewed</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderOwnerDashboard = () => (
    <div className="space-y-6">
      <PageHeader 
        title="Property Management"
        description="Manage your properties and inquiries"
        action={
          <Button onClick={() => window.location.href = '/dashboard/add-property'}>
            <PlusCircle className="mr-2 h-4 w-4" />
            Add Property
          </Button>
        }
      />

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Properties</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">8</div>
            <p className="text-xs text-muted-foreground">+1 this month</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Views</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1,240</div>
            <p className="text-xs text-muted-foreground">+20% from last month</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Inquiries</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">23</div>
            <p className="text-xs text-muted-foreground">5 new this week</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Revenue</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹45,000</div>
            <p className="text-xs text-muted-foreground">This month</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Properties */}
      <Card>
        <CardHeader>
          <CardTitle>Your Properties</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Luxury Penthouse - Mumbai</p>
              <p className="text-sm text-muted-foreground">₹2.5 Cr • 45 views this week</p>
            </div>
            <Badge variant="default">Active</Badge>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Modern Apartment - Delhi</p>
              <p className="text-sm text-muted-foreground">₹1.2 Cr • 32 views this week</p>
            </div>
            <Badge variant="secondary">Pending</Badge>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Villa in Goa</p>
              <p className="text-sm text-muted-foreground">₹3.8 Cr • 67 views this week</p>
            </div>
            <Badge variant="default">Active</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const normalizeRole = (role?: string | null): string | null => {
    if (!role) return null;
    const r = role.trim();
    const lower = r.toLowerCase();
    if (lower === 'admin') return 'Admin';
    if (lower === 'tenant') return 'Tenant';
    if (lower === 'landlord' || lower === 'owner') return 'Landlord';
    if (lower === 'agent') return 'Agent';
    return r.charAt(0).toUpperCase() + r.slice(1).toLowerCase();
  };
  const effectiveRole = normalizeRole(userRole);

  useEffect(() => {
    const loadTenancy = async () => {
      if (effectiveRole !== 'Tenant') return;
      setLoadingTenancy(true);
      try {
        const tenant = await api.tenants.getMe();
        setMyTenant(tenant);
        if (tenant?.propertyId) {
          const property = await api.properties.getById(tenant.propertyId);
          setMyProperty(property);
        } else {
          setMyProperty(null);
        }
      } catch (err) {
        setMyTenant(null);
        setMyProperty(null);
      } finally {
        setLoadingTenancy(false);
      }
    };
    loadTenancy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveRole]);

  return (
    <DashboardLayout>
      {effectiveRole === 'Tenant' ? renderSeekerDashboard() : renderOwnerDashboard()}
    </DashboardLayout>
  );
};

export default Dashboard;