import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import RoleGuard from '@/components/RoleGuard';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Building2, Edit, Trash2, Plus, MapPin, Bed, Bath, Eye } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '@/components/PageHeader';
import ConfirmDialog from '@/components/ConfirmDialog';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { api, Property, resolveImageUrl } from '@/services/api';

const MyProperties = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState<{ open: boolean; id?: string; loading?: boolean }>({ open: false });
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);

  const STATUS_OPTIONS = ['Available', 'Pending', 'Rented', 'Sold'];

  const normalizeStatus = (status: string) => {
    const s = (status || '').toLowerCase();
    if (s === 'available' || s === 'active') return 'Available';
    if (s === 'pending') return 'Pending';
    if (s === 'rented') return 'Rented';
    if (s === 'sold') return 'Sold';
    return 'Available';
  };

  const fetchOwnerProperties = async () => {
    if (!user?.id) {
      setProperties([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const data = await api.properties.getByOwner(user.id);
      setProperties(data);
    } catch (error: any) {
      console.error('Failed to load properties:', error);
      toast({ title: 'Error', description: error?.message || 'Failed to load properties.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOwnerProperties();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const handleDeleteProperty = (propertyId: string) => {
    setConfirmDelete({ open: true, id: propertyId, loading: false });
  };

  const confirmDeleteAction = async () => {
    if (!confirmDelete.id) return;
    try {
      setConfirmDelete(prev => ({ ...prev, loading: true }));
      await api.properties.delete(confirmDelete.id);
      toast({ title: 'Success', description: 'Property deleted successfully.' });
      setConfirmDelete({ open: false, id: undefined, loading: false });
      fetchOwnerProperties();
    } catch (error: any) {
      console.error('Failed to delete property:', error);
      toast({ title: 'Error', description: error?.message || 'Failed to delete property.', variant: 'destructive' });
      setConfirmDelete(prev => ({ ...prev, loading: false }));
    }
  };

  const cancelDeleteAction = () => {
    setConfirmDelete({ open: false, id: undefined, loading: false });
  };

  const handleStatusChange = async (propertyId: string, newStatus: string) => {
    try {
      setUpdatingStatusId(propertyId);
      const updated = await api.properties.update(propertyId, { status: newStatus });
      setProperties(prev => prev.map(p => p.id === propertyId ? { ...p, status: updated.status } : p));
      toast({ title: 'Status updated', description: `Property marked as ${newStatus}.` });
    } catch (error: any) {
      console.error('Failed to update status:', error);
      toast({ title: 'Error', description: error?.message || 'Failed to update status.', variant: 'destructive' });
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const getStatusVariant = (status: string) => {
    switch ((status || '').toLowerCase()) {
      case 'available':
        return 'default';
      case 'pending':
        return 'secondary';
      case 'rented':
        return 'outline';
      case 'sold':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  return (
    <DashboardLayout>
      <RoleGuard allowedRoles={['Admin', 'Landlord']}>
      <div className="space-y-6">
        <PageHeader
          title="My Properties"
          description="Manage your property listings"
          action={
            <Button onClick={() => (window.location.href = '/dashboard/add-property')}>
              <Plus className="mr-2 h-4 w-4" />
              Add Property
            </Button>
          }
        />

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Properties</p>
                  <p className="text-2xl font-bold">{properties.length}</p>
                </div>
                <Building2 className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Active Listings</p>
                  <p className="text-2xl font-bold">{properties.filter(p => (p.status || '').toLowerCase() === 'available').length}</p>
                </div>
                <Building2 className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Recently Added</p>
                  <p className="text-2xl font-bold">{properties.slice(0, 5).length}</p>
                </div>
                <Building2 className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Properties List */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {loading ? (
            <Card><CardContent className="p-4 text-muted-foreground">Loading...</CardContent></Card>
          ) : properties.length === 0 ? (
            <Card><CardContent className="p-4 text-muted-foreground">No properties found.</CardContent></Card>
          ) : (
            properties.map((property) => (
              <Card key={property.id} className="overflow-hidden">
                <div className="aspect-video bg-muted relative">
                  <img 
                    src={resolveImageUrl(property.images?.[0]) || '/placeholder.svg'} 
                    alt={property.title}
                    className="w-full h-full object-cover"
                  />
                  <Badge 
                    variant={getStatusVariant(property.status || '')}
                    className="absolute top-2 left-2"
                  >
                    {(property.status || 'unknown').charAt(0).toUpperCase() + (property.status || 'unknown').slice(1)}
                  </Badge>
                </div>
                
                <CardContent className="p-4 space-y-3">
                  <div>
                    <h3 className="font-semibold text-lg">{property.title}</h3>
                    <p className="text-muted-foreground flex items-center gap-1">
                      <MapPin className="h-4 w-4" />
                      {property.address}{property.city ? `, ${property.city}` : ''}
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Bed className="h-4 w-4" />
                      {property.bedrooms} Bed
                    </span>
                    <span className="flex items-center gap-1">
                      <Bath className="h-4 w-4" />
                      {property.bathrooms} Bath
                    </span>
                    <Badge variant="outline">{property.propertyType}</Badge>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">Status:</span>
                      <Select
                        value={normalizeStatus(property.status || '')}
                        onValueChange={(val) => handleStatusChange(property.id, val)}
                        disabled={updatingStatusId === property.id}
                      >
                        <SelectTrigger className="w-[150px] h-8">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUS_OPTIONS.map(opt => (
                            <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <span className="text-xl font-bold text-primary">
                      ₹{Number(property.price).toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="flex items-center justify-end">
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => navigate(`/dashboard/edit-property/${property.id}`)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => navigate(`/property/${property.id}`)} aria-label="View property">
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => handleDeleteProperty(property.id)} className="gap-1">
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
      </RoleGuard>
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
    </DashboardLayout>
  );
};

export default MyProperties;