import React, { useState, useEffect } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import RoleGuard from '@/components/RoleGuard';
import PageHeader from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Building, Users, Plus, Search, Edit, Trash2, MapPin, Home, Percent } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { api, Property } from '@/services/api';
import ConfirmDialog from '@/components/ConfirmDialog';

const PropertyManagement = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);
  const [confirmDelete, setConfirmDelete] = useState<{ open: boolean; id?: string; loading?: boolean }>({ open: false });

  useEffect(() => {
    fetchProperties();
  }, [currentPage]);

  const fetchProperties = async () => {
    try {
      setLoading(true);
      const response = await api.properties.getAll(currentPage, pageSize);
      setProperties(response.data);
      setTotalCount(response.totalCount);
    } catch (error: any) {
      console.error('Failed to fetch properties:', error);
      toast({
        title: "Error",
        description: "Failed to load properties. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProperty = async (propertyId: string) => {
    setConfirmDelete({ open: true, id: propertyId, loading: false });
  };

  const confirmDeleteAction = async () => {
    if (!confirmDelete.id) return;
    try {
      setConfirmDelete(prev => ({ ...prev, loading: true }));
      await api.properties.delete(confirmDelete.id);
      toast({
        title: "Success",
        description: "Property deleted successfully.",
      });
      setConfirmDelete({ open: false, id: undefined, loading: false });
      fetchProperties();
    } catch (error: any) {
      console.error('Failed to delete property:', error);
      toast({
        title: "Error",
        description: error?.message || "Failed to delete property. Please try again.",
        variant: "destructive",
      });
      setConfirmDelete(prev => ({ ...prev, loading: false }));
    }
  };

  const cancelDeleteAction = () => {
    setConfirmDelete({ open: false, id: undefined, loading: false });
  };

  const handleEditProperty = (propertyId: string) => {
    window.location.href = `/dashboard/edit-property/${propertyId}`;
  };

  // Filter properties based on search term (null-safe)
  const filteredProperties = properties.filter((property) => {
    const q = searchTerm.toLowerCase();
    const title = property.title?.toLowerCase() || '';
    const address = property.address?.toLowerCase() || '';
    const city = property.city?.toLowerCase() || '';
    return title.includes(q) || address.includes(q) || city.includes(q);
  });

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case 'available':
        return <Badge variant="default" className="bg-green-100 text-green-800">Available</Badge>;
      case 'rented':
        return <Badge variant="secondary" className="bg-blue-100 text-blue-800">Rented</Badge>;
      case 'maintenance':
        return <Badge variant="destructive" className="bg-yellow-100 text-yellow-800">Maintenance</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const totalPages = Math.ceil(totalCount / pageSize);

  return (
    <DashboardLayout>
      <RoleGuard allowedRoles={['Admin']}>
        <div className="space-y-6">
        <PageHeader
          title="Property Management"
          description="Manage your properties, track occupancy, and monitor performance"
          action={
            <Button onClick={() => (window.location.href = '/dashboard/add-property')}>
              <Plus className="mr-2 h-4 w-4" />
              Add Property
            </Button>
          }
        />

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Properties</CardTitle>
              <Building className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalCount}</div>
              <p className="text-xs text-muted-foreground">
                Active properties in portfolio
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Available Units</CardTitle>
              <Home className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {properties.filter(p => (p.status || '').toLowerCase() === 'available').length}
              </div>
              <p className="text-xs text-muted-foreground">
                Ready for new tenants
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Occupied Units</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {properties.filter(p => (p.status || '').toLowerCase() === 'rented').length}
              </div>
              <p className="text-xs text-muted-foreground">
                Currently rented
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Occupancy Rate</CardTitle>
              <Percent className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {totalCount > 0 ? Math.round((properties.filter(p => (p.status || '').toLowerCase() === 'rented').length / totalCount) * 100) : 0}%
              </div>
              <p className="text-xs text-muted-foreground">
                Overall occupancy
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Properties Table */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Properties</CardTitle>
              <div className="flex items-center space-x-2">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search properties..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8 w-[300px]"
                  />
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-muted-foreground">Loading properties...</div>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Property Name</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Bedrooms</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredProperties.map((property) => (
                      <TableRow key={property.id}>
                        <TableCell className="font-medium">{property.title}</TableCell>
                        <TableCell>
                          <div className="flex items-center">
                            <MapPin className="mr-1 h-3 w-3 text-muted-foreground" />
                            {property.city}, {property.state}
                          </div>
                        </TableCell>
                        <TableCell>{property.propertyType}</TableCell>
                        <TableCell>${property.price.toLocaleString()}</TableCell>
                        <TableCell>{getStatusBadge(property.status)}</TableCell>
                        <TableCell>{property.bedrooms}</TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Button variant="ghost" size="sm" onClick={() => handleEditProperty(property.id)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => handleDeleteProperty(property.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between space-x-2 py-4">
                    <div className="text-sm text-muted-foreground">
                      Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, totalCount)} of {totalCount} properties
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                        disabled={currentPage === 1}
                      >
                        Previous
                      </Button>
                      <div className="text-sm">
                        Page {currentPage} of {totalPages}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                        disabled={currentPage === totalPages}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
      <ConfirmDialog
        open={confirmDelete.open}
        title="Delete property?"
        description="This action cannot be undone. Property data will be permanently removed."
        confirmText={confirmDelete.loading ? 'Deleting...' : 'Delete'}
        cancelText="Cancel"
        onConfirm={confirmDeleteAction}
        onCancel={cancelDeleteAction}
        loading={!!confirmDelete.loading}
      />
      </RoleGuard>
    </DashboardLayout>
  );
};

export default PropertyManagement;