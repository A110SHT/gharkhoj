import React, { useState, useEffect } from 'react';
import RoleGuard from '@/components/RoleGuard';
import PageHeader from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Users, DollarSign, TrendingUp, UserPlus, Search, Edit, Trash2, Phone, Mail, MapPin, Calendar, CheckCircle, Clock, MessageSquare, Send, Link as LinkIcon, Copy } from 'lucide-react';
import ConfirmDialog from '@/components/ConfirmDialog';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { api, TenantLinkRequest } from '@/services/api';
import { supabase } from '@/integrations/supabase/client';
import { usageHistoriesApi } from '@/services/usageHistories';

// Tenant interface definition
interface Tenant {
  id: string;
  name: string;
  email: string;
  phone: string;
  propertyId: string;
  property_name?: string;
  userId?: string;
  userName?: string;
  unit_number: string;
  monthly_rent: number;
  lease_start_date: string;
  lease_end_date: string;
  status: 'active' | 'inactive' | 'pending';
  security_deposit: number;
  createdAt?: string;
  updatedAt?: string;
}

// Request interface for tenant requests
interface TenantRequest {
  id: string;
  tenant_name: string;
  property_name: string;
  request_type: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed';
  created_date: string;
  priority: 'low' | 'medium' | 'high';
}

const TenantManagement = () => {
  const { user, userRole: role } = useAuth();
  const userRole = role || 'tenant';
  const isLandlord = (userRole || '').toLowerCase() === 'landlord';
  const isAdmin = (userRole || '').toLowerCase() === 'admin';
  const { toast } = useToast();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [requests, setRequests] = useState<TenantRequest[]>([]);
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [archiveLoadingId, setArchiveLoadingId] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isRequestDialogOpen, setIsRequestDialogOpen] = useState(false);
  const [editHasLinkedUser, setEditHasLinkedUser] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [newTenant, setNewTenant] = useState({
    name: '',
    email: '',
    phone: '',
    property_id: '',
    unit_number: '',
    monthly_rent: '',
    lease_start_date: '',
    lease_end_date: '',
    security_deposit: ''
  });
  const [newRequest, setNewRequest] = useState({
    request_type: '',
    description: '',
    priority: 'medium'
  });

  // Edit dialog state
  const [editTenant, setEditTenant] = useState<{
    id: string;
    name: string;
    email: string;
    phone: string;
    property_id: string;
    unit_number: string;
    monthly_rent: string;
    lease_start_date: string;
    lease_end_date: string;
    security_deposit: string;
  } | null>(null);
  const [editEffectiveFrom, setEditEffectiveFrom] = useState<string>(new Date().toISOString().split('T')[0]);
  const [editOriginalMonthlyRent, setEditOriginalMonthlyRent] = useState<number>(0);
  const [editLoading, setEditLoading] = useState<boolean>(false);

  // Invite/link management state
  const [selectedInvitePropertyId, setSelectedInvitePropertyId] = useState<string>('');
  const [tenantLinkRequests, setTenantLinkRequests] = useState<TenantLinkRequest[]>([]);
  const [linksLoading, setLinksLoading] = useState<boolean>(false);
  const [inviteForm, setInviteForm] = useState<{ propertyId: string; email: string; phone: string; message: string; unit_number: string }>({
    propertyId: '',
    email: '',
    phone: '',
    message: '',
    unit_number: ''
  });
  const [generatedInviteLink, setGeneratedInviteLink] = useState<string>('');
  // Confirm delete state
  const [confirmDelete, setConfirmDelete] = useState<{ open: boolean; tenantId?: string; loading?: boolean }>({ open: false });

  // API data fetching
  useEffect(() => {
    fetchData();
  }, [userRole, currentPage, user?.id]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      // Load properties first to avoid filtering race conditions
      await fetchProperties();
      // Then load tenants and other ancillary data
      await fetchTenants();
      await fetchRequests();
    } catch (error) {
      console.error('Error fetching data:', error);
      setError('Failed to load data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fetchTenants = async () => {
    try {
      // Tenants should not see the directory at all
      if ((userRole || '').toLowerCase() === 'tenant') {
        setTenants([]);
        setTotalPages(1);
        return;
      }

      const normalize = (t: any) => ({
        id: t.id ?? t.Id,
        name: t.name ?? t.Name ?? '',
        email: t.email ?? t.Email ?? '',
        phone: t.phone ?? t.Phone ?? '',
        propertyId: t.propertyId ?? t.PropertyId,
        property_name: t.property?.title ?? t.propertyTitle ?? t.PropertyTitle ?? '',
        userId: t.userId ?? t.UserId,
        userName: t.user?.fullName ?? t.userName ?? t.UserName ?? '',
        unit_number: t.unit_number ?? t.unitNumber ?? t.UnitNumber ?? '',
        monthly_rent: t.monthlyRent ?? t.MonthlyRent ?? 0,
        lease_start_date: t.leaseStartDate ?? t.LeaseStartDate ?? '',
        lease_end_date: t.leaseEndDate ?? t.LeaseEndDate ?? '',
        status: (t.status ?? t.Status ?? 'active').toLowerCase(),
        security_deposit: t.securityDeposit ?? t.SecurityDeposit ?? 0,
        createdAt: t.createdAt ?? t.CreatedAt ?? '',
        updatedAt: t.updatedAt ?? t.UpdatedAt ?? '',
      });

      if (isLandlord && user?.id) {
        // Only load tenants for properties owned by the current user
        const owned = await api.properties.getByOwner(user.id);
        const propertyIds = (Array.isArray(owned) ? owned : []).map(p => p.id as string);
        if (propertyIds.length === 0) {
          setTenants([]);
          setTotalPages(1);
          return;
        }
        const lists = await Promise.all(
          propertyIds.map(pid => api.tenants.getByProperty(pid).catch(() => []))
        );
        const flattened = ([] as any[]).concat(...lists);
        setTenants(flattened.map(normalize));
        // Aggregated list; treat as single page for now
        setTotalPages(1);
        return;
      }

      // Admins can see all tenants
      if (isAdmin) {
        const response = await api.tenants.getAll(currentPage, 10);
        const data = Array.isArray(response.data) ? response.data : [];
        setTenants(data.map(normalize));
        setTotalPages(response.totalPages ?? 1);
        return;
      }

      // Other roles: show none
      setTenants([]);
      setTotalPages(1);
    } catch (error) {
      console.error('Error fetching tenants:', error);
      setTenants([]);
    }
  };

  const fetchProperties = async () => {
    try {
      if (isLandlord) {
        const owned = await api.properties.getMine();
        const list = Array.isArray(owned) ? owned : [];
        setProperties(list);
        if (list.length > 0) {
          const firstId = (list[0].id as string);
          setSelectedInvitePropertyId(prev => prev || firstId);
          setInviteForm(prev => ({ ...prev, propertyId: prev.propertyId || firstId }));
          await fetchTenantLinkRequests(firstId);
        } else {
          setSelectedInvitePropertyId('');
          setInviteForm(prev => ({ ...prev, propertyId: '' }));
        }
      } else {
        setProperties([]);
        setSelectedInvitePropertyId('');
        setInviteForm(prev => ({ ...prev, propertyId: '' }));
      }
    } catch (error) {
      console.error('Error fetching properties:', error);
      setProperties([]);
    }
  };

  const fetchRequests = async () => {
    // TODO: Implement requests API when available
    // For now, use empty array
    setRequests([]);
  };

  useEffect(() => {
    if (userRole !== 'tenant' && selectedInvitePropertyId) {
      fetchTenantLinkRequests(selectedInvitePropertyId);
    }
  }, [selectedInvitePropertyId, userRole]);

  const fetchTenantLinkRequests = async (propertyId: string) => {
    setLinksLoading(true);
    try {
      const requests = await api.tenantLinks.getByProperty(propertyId);
      setTenantLinkRequests(requests);
    } catch (error) {
      console.error('Error fetching tenant link requests:', error);
      setTenantLinkRequests([]);
    } finally {
      setLinksLoading(false);
    }
  };

  const createTenant = async () => {
    if (!newTenant.name || !newTenant.email || !newTenant.property_id) {
      setError('Please fill in all required fields');
      return;
    }

    // Prevent adding a second active tenant to a full-house property
    const property = (Array.isArray(properties) ? properties : []).find((p: any) => p.id === newTenant.property_id);
    const scope = (property?.rentalScope || '').toLowerCase();
    if (scope === 'full_house') {
      const existingActive = (Array.isArray(tenants) ? tenants : []).some(t => t.propertyId === newTenant.property_id && (t.status || '').toLowerCase() === 'active');
      if (existingActive) {
        const message = 'Selected full-house property already has an active tenant';
        setError(message);
        toast({ title: 'Not allowed', description: message, variant: 'destructive' });
        return;
      }
    }

    setLoading(true);
    try {
      const tenantData = {
        name: newTenant.name,
        email: newTenant.email,
        phone: newTenant.phone,
        propertyId: newTenant.property_id,
        monthlyRent: parseFloat(newTenant.monthly_rent) || 0,
        securityDeposit: parseFloat(newTenant.security_deposit) || 0,
        leaseStartDate: newTenant.lease_start_date,
        leaseEndDate: newTenant.lease_end_date,
        status: 'active' as const,
        unitNumber: newTenant.unit_number
      };

      await api.tenants.create(tenantData);

      // For full-house properties, mark property status as Rented upon successful tenant creation
      if (scope === 'full_house') {
        try {
          await api.properties.update(newTenant.property_id, { status: 'Rented' } as any);
        } catch (e) {
          console.warn('Failed to update property status to Rented:', e);
        }
      }

      await fetchTenants(); // Refresh the list
      setIsDialogOpen(false);
      resetTenantForm();
      setError(null);
      
      toast({
        title: "Tenant Added",
        description: "New tenant has been successfully added",
      });
    } catch (error) {
      console.error('Error creating tenant:', error);
      setError('Failed to create tenant. Please try again.');
      toast({
        title: "Error",
        description: "Failed to add tenant",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const openEditDialog = (tenant: Tenant) => {
    setEditTenant({
      id: tenant.id,
      name: tenant.name || '',
      email: tenant.email || '',
      phone: tenant.phone || '',
      property_id: tenant.propertyId || '',
      unit_number: tenant.unit_number || '',
      monthly_rent: String(tenant.monthly_rent ?? ''),
      lease_start_date: tenant.lease_start_date || '',
      lease_end_date: tenant.lease_end_date || '',
      security_deposit: String(tenant.security_deposit ?? ''),
    });
    setEditEffectiveFrom(new Date().toISOString().split('T')[0]);
    setEditOriginalMonthlyRent(tenant.monthly_rent || 0);
    setEditHasLinkedUser(!!tenant.userId);
    setIsEditDialogOpen(true);
  };

  const updateTenant = async () => {
    if (!editTenant) return;
    const {
      id,
      name,
      email,
      phone,
      property_id,
      unit_number,
      monthly_rent,
      lease_start_date,
      lease_end_date,
      security_deposit,
    } = editTenant;

    setEditLoading(true);
    try {
      const updatePayload = {
        name,
        email,
        phone,
        unitNumber: unit_number || undefined,
        monthlyRent: monthly_rent ? parseFloat(monthly_rent) : undefined,
        securityDeposit: security_deposit ? parseFloat(security_deposit) : undefined,
        leaseStartDate: lease_start_date ? new Date(lease_start_date).toISOString() : undefined,
        leaseEndDate: lease_end_date ? new Date(lease_end_date).toISOString() : undefined,
      } as any;

      // If tenant has a linked user, avoid sending personal fields
      if (editHasLinkedUser) {
        delete updatePayload.name;
        delete updatePayload.email;
        delete updatePayload.phone;
      }

      await api.tenants.update(id, updatePayload);

      // Log rent change in usage_history if monthly_rent changed
      const newRent = monthly_rent ? parseFloat(monthly_rent) : editOriginalMonthlyRent;
      if (!isNaN(newRent) && newRent !== editOriginalMonthlyRent && property_id) {
        try {
          await usageHistoriesApi.create({
            tenantId: id as any,
            propertyId: property_id as any,
            chargeType: 5, // Other (Rent mapped)
            amount: newRent,
            usageDate: editEffectiveFrom ? new Date(editEffectiveFrom).toISOString() : new Date().toISOString(),
            effectiveFrom: editEffectiveFrom ? new Date(editEffectiveFrom).toISOString() : undefined,
            unit: 'month',
            quantity: 1,
            description: 'Monthly Rent',
          } as any);
        } catch (sbError: any) {
          console.warn('Rent change log failed:', sbError?.message || sbError);
          // Continue; do not block tenant update on logging failures
        }
      }

      toast({
        title: 'Tenant Updated',
        description: 'Tenant details have been successfully updated',
      });
      setIsEditDialogOpen(false);
      setEditTenant(null);
      await fetchTenants();
    } catch (error: any) {
      console.error('Error updating tenant:', error);
      toast({
        title: 'Error',
        description: error?.message ? String(error.message) : 'Failed to update tenant',
        variant: 'destructive',
      });
    } finally {
      setEditLoading(false);
    }
  };

  const openConfirmDelete = (tenantId: string) => {
    setConfirmDelete({ open: true, tenantId, loading: false });
  };

  const confirmDeleteAction = async () => {
    const id = confirmDelete.tenantId;
    if (!id) return;
    setConfirmDelete(prev => ({ ...prev, loading: true }));
    try {
      await api.tenants.delete(id);
      await fetchTenants();
      setError(null);
      toast({ title: 'Tenant Removed', description: 'Tenant has been successfully removed' });
    } catch (error) {
      const message = (error as any)?.message || 'Failed to delete tenant. Please try again.';
      // If blocked due to usage histories, try to clean them up automatically
      if (message.toLowerCase().includes('usage histories')) {
        try {
          const resp = await usageHistoriesApi.getByTenant(id, 1, 1000);
          const items = (resp as any).items ?? (resp as any).UsageHistories ?? [];
          for (const item of items) {
            if (item?.id) {
              await usageHistoriesApi.delete(item.id);
            }
          }
          // Retry deletion after cleanup
          await api.tenants.delete(id);
          await fetchTenants();
          setError(null);
          toast({ title: 'Tenant Removed', description: 'Tenant and usage history removed successfully' });
        } catch (cleanupErr) {
          console.error('Error cleaning usage histories:', cleanupErr);
          setError(message);
          toast({ title: 'Error', description: message, variant: 'destructive' });
        }
      } else {
        console.error('Error deleting tenant:', error);
        setError(message);
        toast({ title: 'Error', description: message, variant: 'destructive' });
      }
    } finally {
      setConfirmDelete({ open: false, tenantId: undefined, loading: false });
    }
  };

  const cancelDeleteAction = () => {
    setConfirmDelete({ open: false, tenantId: undefined, loading: false });
  };

  const archiveTenant = async (id: string) => {
    setArchiveLoadingId(id);
    try {
      await api.tenants.update(id, { status: 'inactive' } as any);
      toast({ title: 'Archived', description: 'Tenant status set to inactive' });
      await fetchTenants();
    } catch (error: any) {
      const message = error?.message || 'Failed to archive tenant';
      toast({ title: 'Error', description: message, variant: 'destructive' });
    } finally {
      setArchiveLoadingId(null);
    }
  };

  const submitRequest = async () => {
    if (!newRequest.request_type || !newRequest.description) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    await new Promise(resolve => setTimeout(resolve, 1000));

    try {
      // TODO: Implement request submission when API is available
      console.log('Request submitted:', newRequest);
      setIsRequestDialogOpen(false);
      resetRequestForm();
      
      toast({
        title: "Request Submitted",
        description: "Your request has been sent to the property owner",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to submit request",
        variant: "destructive",
      });
    }
    setLoading(false);
  };

  const resetTenantForm = () => {
    setNewTenant({
      name: '',
      email: '',
      phone: '',
      property_id: '',
      unit_number: '',
      monthly_rent: '',
      lease_start_date: '',
      lease_end_date: '',
      security_deposit: ''
    });
  };

  const resetRequestForm = () => {
    setNewRequest({
      request_type: '',
      description: '',
      priority: 'medium'
    });
  };

  const resetInviteForm = () => {
    setInviteForm({ propertyId: selectedInvitePropertyId || '', email: '', phone: '', message: '', unit_number: '' });
    setGeneratedInviteLink('');
  };

  const initiateTenantInvite = async () => {
    if (!inviteForm.propertyId || (!inviteForm.email && !inviteForm.phone)) {
      toast({ title: 'Validation Error', description: 'Select a property and provide email or phone', variant: 'destructive' });
      return;
    }
    if (isUnitsScope(inviteForm.propertyId) && !inviteForm.unit_number) {
      toast({ title: 'Validation Error', description: 'Select or enter a unit for the chosen property', variant: 'destructive' });
      return;
    }
    setLinksLoading(true);
    try {
      // Compose message with property details
      const property = (Array.isArray(properties) ? properties : []).find((p: any) => p.id === inviteForm.propertyId);
      const title = property?.name || property?.title || 'Property';
      const addressParts = [property?.address, property?.city, property?.state, property?.zipCode, property?.country].filter(Boolean);
      const address = addressParts.join(', ');
      const unitText = isUnitsScope(inviteForm.propertyId) && inviteForm.unit_number ? `Unit: ${inviteForm.unit_number}` : undefined;
      const noteText = inviteForm.message?.trim() ? `Note: ${inviteForm.message.trim()}` : undefined;
      const composedMessage = [
        `Property: ${title}`,
        address ? `Address: ${address}` : undefined,
        unitText,
        noteText,
      ].filter(Boolean).join('\n');

      const res = await api.tenantLinks.initiate({ propertyId: inviteForm.propertyId, email: inviteForm.email || undefined, phone: inviteForm.phone || undefined, message: composedMessage || undefined, unitNumber: inviteForm.unit_number || undefined });
      const verifyUrl = `${window.location.origin}/tenant-link/verify?token=${encodeURIComponent(res.token)}`;
      setGeneratedInviteLink(verifyUrl);
      await fetchTenantLinkRequests(inviteForm.propertyId);
      toast({ title: 'Invite Link Created', description: 'Share the link with your prospective tenant.' });
    } catch (error) {
      console.error('Error initiating tenant link:', error);
      toast({ title: 'Error', description: 'Failed to create invite link', variant: 'destructive' });
    } finally {
      setLinksLoading(false);
    }
  };

  const copyInviteLink = async () => {
    if (!generatedInviteLink) return;
    try {
      await navigator.clipboard.writeText(generatedInviteLink);
      toast({ title: 'Copied', description: 'Invite link copied to clipboard.' });
    } catch {
      toast({ title: 'Copy Failed', description: 'Could not copy to clipboard.', variant: 'destructive' });
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'active': return 'default';
      case 'pending': return 'secondary';
      case 'inactive': return 'destructive';
      default: return 'outline';
    }
  };

  const getRequestStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'completed': return 'default';
      case 'in_progress': return 'secondary';
      case 'pending': return 'outline';
      default: return 'outline';
    }
  };

  const getPriorityBadgeVariant = (priority: string) => {
    switch (priority) {
      case 'high': return 'destructive';
      case 'medium': return 'secondary';
      case 'low': return 'outline';
      default: return 'outline';
    }
  };

  // Extract unit labels for a property when rental scope is 'units'
  const getUnitsForProperty = (propertyId?: string, opts?: { allowUnitLabel?: string; allowTenantId?: string }): string[] => {
    if (!propertyId) return [];
    const property = (Array.isArray(properties) ? properties : []).find((p: any) => p.id === propertyId);
    if (!property || (property.rentalScope || '').toLowerCase() !== 'units') return [];
    const normalizeUnit = (s?: string | null) => (s || '').toString().trim().toLowerCase().replace(/\s+/g, '');
    const floors = Array.isArray(property.floors) ? property.floors : [];
    const labels: string[] = [];
    floors.forEach((f: any) => {
      const units = Array.isArray(f.units) ? f.units : [];
      units.forEach((u: any) => {
        if (u && u.unitLabel) {
          const label = String(u.unitLabel);
          const labelNorm = normalizeUnit(label);
          const occupant = (Array.isArray(tenants) ? tenants : []).find(t =>
            t.propertyId === propertyId &&
            (t.status || '').toLowerCase() === 'active' &&
            normalizeUnit(t.unit_number ?? (t as any).unitNumber ?? '') === labelNorm
          );
          const isAllowed = occupant && (
            (opts?.allowTenantId && occupant.id === opts.allowTenantId) ||
            (opts?.allowUnitLabel && labelNorm === normalizeUnit(opts.allowUnitLabel))
          );
          if (!occupant || isAllowed) labels.push(label);
        }
      });
    });
    return labels;
  };

  // Check if selected property's rental scope is 'units'
  const isUnitsScope = (propertyId?: string): boolean => {
    if (!propertyId) return false;
    const property = (Array.isArray(properties) ? properties : []).find((p: any) => p.id === propertyId);
    return (property?.rentalScope || '').toLowerCase() === 'units';
  };

  const safeTenants = Array.isArray(tenants) ? tenants : [];
  const ownedPropertyIds = (Array.isArray(properties) ? properties : []).map(p => p.id);
  const visibleTenants = (isLandlord && ownedPropertyIds.length > 0)
    ? safeTenants.filter(t => ownedPropertyIds.includes(t.propertyId))
    : safeTenants;
  const filteredTenants = visibleTenants.filter(tenant => {
    const matchesSearch = (tenant.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (tenant.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      ((tenant.property_name || '').toLowerCase()).includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' ? true : (tenant.status === statusFilter);
    return matchesStatus && matchesSearch;
  });

  // Properties available for adding/inviting tenants:
  // - units scope: always allowed
  // - full_house: only if no active tenant yet and status not 'Rented'
  const availableForAddProperties = (Array.isArray(properties) ? properties : []).filter(p => {
    const scope = (p.rentalScope || '').toLowerCase();
    if (scope === 'full_house') {
      const hasActive = visibleTenants.some(t => t.propertyId === p.id && t.status === 'active');
      const rentedStatus = ((p.status || '') as string).toLowerCase() === 'rented';
      return !hasActive && !rentedStatus;
    }
    return true;
  });
  const availableForInviteProperties = availableForAddProperties;

  // Summary calculations
  const totalTenants = visibleTenants.length;
  const activeTenants = visibleTenants.filter(t => t.status === 'active').length;
  const totalRevenue = visibleTenants.reduce((sum, tenant) => sum + (tenant.monthly_rent || 0), 0);
  const averageRent = totalTenants > 0 ? totalRevenue / totalTenants : 0;

  return (
    <RoleGuard allowedRoles={['Admin', 'Landlord', 'Tenant']}>
        <div className="space-y-6">
        <PageHeader 
          title={userRole === 'tenant' ? 'My Requests' : 'Tenant Management'} 
          description={userRole === 'tenant' ? 'Manage your requests and communications' : 'Manage tenants and rental agreements'}
          action={
            <div className="flex gap-2">
            {userRole === 'tenant' ? (
              <Dialog open={isRequestDialogOpen} onOpenChange={setIsRequestDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-2 bg-gradient-accent hover:bg-gradient-accent/90 shadow-feature">
                    <MessageSquare className="h-4 w-4" />
                    Submit Request
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      <Send className="h-5 w-5 text-primary" />
                      Submit Request to Owner
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="request_type">Request Type *</Label>
                      <Select value={newRequest.request_type} onValueChange={(value) => setNewRequest({...newRequest, request_type: value})}>
                        <SelectTrigger className="border-primary/20 focus:border-primary">
                          <SelectValue placeholder="Select request type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Maintenance">Maintenance</SelectItem>
                          <SelectItem value="Repair">Repair</SelectItem>
                          <SelectItem value="Lease Extension">Lease Extension</SelectItem>
                          <SelectItem value="Rent Adjustment">Rent Adjustment</SelectItem>
                          <SelectItem value="General Inquiry">General Inquiry</SelectItem>
                          <SelectItem value="Other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="priority">Priority</Label>
                      <Select value={newRequest.priority} onValueChange={(value) => setNewRequest({...newRequest, priority: value})}>
                        <SelectTrigger className="border-primary/20 focus:border-primary">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="description">Description *</Label>
                      <textarea
                        id="description"
                        placeholder="Describe your request in detail..."
                        value={newRequest.description}
                        onChange={(e) => setNewRequest({...newRequest, description: e.target.value})}
                        className="w-full p-3 border border-primary/20 rounded-md focus:border-primary resize-none"
                        rows={4}
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" onClick={() => setIsRequestDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button onClick={submitRequest} disabled={loading} className="gap-2">
                        {loading ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4"></div>
                            Submitting...
                          </>
                        ) : (
                          <>
                            <Send className="h-4 w-4" />
                            Submit Request
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            ) : (
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-2 bg-gradient-accent hover:bg-gradient-accent/90 shadow-feature">
                    <UserPlus className="h-4 w-4" />
                    Add Tenant
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      <UserPlus className="h-5 w-5 text-primary" />
                      Add New Tenant
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Full Name *</Label>
                        <Input
                          placeholder="Enter tenant's full name"
                          value={newTenant.name}
                          onChange={(e) => setNewTenant({...newTenant, name: e.target.value})}
                          className="border-primary/20 focus:border-primary"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email">Email *</Label>
                        <Input
                          type="email"
                          placeholder="Enter email address"
                          value={newTenant.email}
                          onChange={(e) => setNewTenant({...newTenant, email: e.target.value})}
                          className="border-primary/20 focus:border-primary"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="phone">Phone</Label>
                        <Input
                          placeholder="Enter phone number"
                          value={newTenant.phone}
                          onChange={(e) => setNewTenant({...newTenant, phone: e.target.value})}
                          className="border-primary/20 focus:border-primary"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="property">Property *</Label>
                        <Select value={newTenant.property_id} onValueChange={(value) => setNewTenant({...newTenant, property_id: value, unit_number: ''})}>
                          <SelectTrigger className="border-primary/20 focus:border-primary">
                            <SelectValue placeholder="Select property" />
                          </SelectTrigger>
                          <SelectContent>
                            {properties.map((property) => (
                              <SelectItem key={property.id} value={property.id}>
                                {property.name || property.title}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {isUnitsScope(newTenant.property_id) && (() => {
                      const unitLabels = getUnitsForProperty(newTenant.property_id);
                      if (unitLabels.length > 0) {
                        return (
                          <div className="space-y-2">
                            <Label htmlFor="unit_number">Unit *</Label>
                            <Select value={newTenant.unit_number} onValueChange={(value) => setNewTenant({ ...newTenant, unit_number: value })}>
                              <SelectTrigger className="border-primary/20 focus:border-primary">
                                <SelectValue placeholder="Select unit" />
                              </SelectTrigger>
                              <SelectContent>
                                {unitLabels.map((label) => (
                                  <SelectItem key={label} value={label}>{label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        );
                      }
                      return (
                        <div className="space-y-2">
                          <Label htmlFor="unit_number">Unit *</Label>
                          <Input
                            placeholder="Enter unit number"
                            value={newTenant.unit_number}
                            onChange={(e) => setNewTenant({ ...newTenant, unit_number: e.target.value })}
                            className="border-primary/20 focus:border-primary"
                          />
                        </div>
                      );
                    })()}

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="edit_start_date">Lease Start Date</Label>
                        <Input
                          type="date"
                          value={newTenant.lease_start_date}
                          onChange={(e) => setNewTenant({...newTenant, lease_start_date: e.target.value})}
                          className="border-primary/20 focus:border-primary"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="edit_end_date">Lease End Date</Label>
                        <Input
                          type="date"
                          value={newTenant.lease_end_date}
                          onChange={(e) => setNewTenant({...newTenant, lease_end_date: e.target.value})}
                          className="border-primary/20 focus:border-primary"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="monthly_rent">Monthly Rent</Label>
                        <Input
                          type="number"
                          placeholder="Enter monthly rent"
                          value={newTenant.monthly_rent}
                          onChange={(e) => setNewTenant({...newTenant, monthly_rent: e.target.value})}
                          className="border-primary/20 focus:border-primary"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="security_deposit">Security Deposit</Label>
                        <Input
                          type="number"
                          placeholder="Enter security deposit"
                          value={newTenant.security_deposit}
                          onChange={(e) => setNewTenant({...newTenant, security_deposit: e.target.value})}
                          className="border-primary/20 focus:border-primary"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-3">
                      <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button 
                        onClick={createTenant} 
                        disabled={loading}
                        className="gap-2 bg-gradient-accent hover:bg-gradient-accent/90"
                      >
                        {loading ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                            Adding...
                          </>
                        ) : (
                          <>
                            <UserPlus className="h-4 w-4" />
                            Add Tenant
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            )}
            </div>
          }
        />

        {/* Show requests for tenants, show tenant stats for others */}
        {userRole === 'tenant' ? (
          <Card className="bg-gradient-card shadow-elegant border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-primary" />
                My Requests
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {requests.map((request) => (
                    <TableRow key={request.id}>
                      <TableCell className="font-medium">{request.request_type}</TableCell>
                      <TableCell>{request.description}</TableCell>
                      <TableCell>
                        <Badge variant={getPriorityBadgeVariant(request.priority)}>
                          {request.priority}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getRequestStatusBadgeVariant(request.status)}>
                          {request.status.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell>{new Date(request.created_date).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Statistics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="bg-gradient-card shadow-card border-0">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Tenants</CardTitle>
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <Users className="h-4 w-4 text-primary" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-primary">{totalTenants}</div>
                  <p className="text-xs text-muted-foreground">All tenants</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-card shadow-card border-0">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Tenants</CardTitle>
                  <div className="p-2 bg-accent/10 rounded-lg">
                    <CheckCircle className="h-4 w-4 text-accent" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-accent">{activeTenants}</div>
                  <p className="text-xs text-muted-foreground">Currently active</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-card shadow-card border-0">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <DollarSign className="h-4 w-4 text-primary" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-primary">₹{totalRevenue.toLocaleString('en-IN')}</div>
                  <p className="text-xs text-muted-foreground">Total monthly</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-card shadow-card border-0">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Average Rent</CardTitle>
                  <div className="p-2 bg-accent/10 rounded-lg">
                    <TrendingUp className="h-4 w-4 text-accent" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-accent">₹{Math.round(averageRent).toLocaleString('en-IN')}</div>
                  <p className="text-xs text-muted-foreground">Per tenant</p>
                </CardContent>
              </Card>
            </div>

            {/* Search */}
            <Card className="p-4 bg-gradient-card shadow-card border-0">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input
                    placeholder="Search tenants by name, email, or property..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 border-primary/20 focus:border-primary"
                  />
                </div>
                <div>
                  <Label>Status</Label>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="border-primary/20 focus:border-primary">
                      <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </Card>

            {/* Invite Tenants via Link */}
            <Card className="bg-gradient-card shadow-elegant border-0">
              <CardHeader className="border-b bg-muted/50">
                <CardTitle className="text-xl font-semibold flex items-center gap-2">
                  <LinkIcon className="h-5 w-5 text-primary" />
                  Invite Tenants
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                  {/* Property */}
                  <div className="space-y-2">
                    <Label>Property *</Label>
                    <Select value={selectedInvitePropertyId} onValueChange={(value) => { setSelectedInvitePropertyId(value); setInviteForm(prev => ({ ...prev, propertyId: value, unit_number: '' })); }}>
                      <SelectTrigger className="border-primary/20 focus:border-primary">
                        <SelectValue placeholder="Select property" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableForInviteProperties.map((property) => (
                          <SelectItem key={property.id} value={property.id}>
                            {property.name || property.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Unit (reserved space to prevent layout shift) */}
                  <div className={isUnitsScope(selectedInvitePropertyId) ? "space-y-2" : "space-y-2 invisible"}>
                    <Label htmlFor="invite_unit_number">Unit *</Label>
                    {(() => {
                      const unitLabels = getUnitsForProperty(selectedInvitePropertyId);
                      if (unitLabels.length > 0) {
                        return (
                          <Select value={inviteForm.unit_number} onValueChange={(value) => setInviteForm(prev => ({ ...prev, unit_number: value }))}>
                            <SelectTrigger className="border-primary/20 focus:border-primary">
                              <SelectValue placeholder="Select unit" />
                            </SelectTrigger>
                            <SelectContent>
                              {unitLabels.map((label) => (
                                <SelectItem key={label} value={label}>{label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        );
                      }
                      return (
                        <Input
                          id="invite_unit_number"
                          placeholder="Enter unit number"
                          value={inviteForm.unit_number}
                          onChange={(e) => setInviteForm(prev => ({ ...prev, unit_number: e.target.value }))}
                          className="border-primary/20 focus:border-primary"
                        />
                      );
                    })()}
                  </div>

                  {/* Email */}
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input type="email" placeholder="tenant@example.com" value={inviteForm.email} onChange={(e) => setInviteForm(prev => ({ ...prev, email: e.target.value }))} />
                  </div>

                  {/* Phone */}
                  <div className="space-y-2">
                    <Label>Phone</Label>
                    <Input type="tel" placeholder="+91 98765 43210" value={inviteForm.phone} onChange={(e) => setInviteForm(prev => ({ ...prev, phone: e.target.value }))} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Message (optional)</Label>
                  <textarea
                    placeholder="Add a note for your invitee"
                    value={inviteForm.message}
                    onChange={(e) => setInviteForm(prev => ({ ...prev, message: e.target.value }))}
                    className="w-full p-3 border border-primary/20 rounded-md focus:border-primary resize-none"
                    rows={3}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Button onClick={initiateTenantInvite} disabled={linksLoading} className="gap-2">
                    {linksLoading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        Creating...
                      </>
                    ) : (
                      <>
                        <LinkIcon className="h-4 w-4" />
                        Create Invite Link
                      </>
                    )}
                  </Button>
                  <Button variant="outline" onClick={resetInviteForm} className="gap-2">
                    Reset
                  </Button>
                </div>
                {generatedInviteLink && (
                  <div className="p-3 border rounded-md bg-muted/30 flex items-center justify-between">
                    <div className="text-sm truncate mr-2">{generatedInviteLink}</div>
                    <Button variant="outline" size="sm" onClick={copyInviteLink} className="gap-1">
                      <Copy className="h-4 w-4" /> Copy
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Pending Invites */}
            <Card className="bg-gradient-card shadow-elegant border-0">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-primary" />
                  Pending Invites
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Invitee</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>Expires</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {linksLoading ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-6">
                          <div className="flex items-center justify-center gap-2">
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary"></div>
                            Loading invites...
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : tenantLinkRequests.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-6 text-muted-foreground">
                          No invites found for the selected property
                        </TableCell>
                      </TableRow>
                    ) : (
                      tenantLinkRequests.map((req) => (
                        <TableRow key={req.id}>
                          <TableCell className="font-medium">{req.inviteeEmail || req.inviteePhone || 'N/A'}</TableCell>
                          <TableCell><Badge variant={getRequestStatusBadgeVariant(req.status)}>{req.status.replace('_', ' ')}</Badge></TableCell>
                          <TableCell>{new Date(req.createdAt).toLocaleString()}</TableCell>
                          <TableCell>{new Date(req.tokenExpiresAt).toLocaleString()}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between space-x-2 py-4 px-4">
                    <div className="text-sm text-muted-foreground">
                      Page {currentPage} of {totalPages}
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
              </CardContent>
            </Card>

            {/* Tenants Table */}
            <Card className="bg-gradient-card shadow-elegant border-0">
              <CardHeader className="border-b bg-muted/50">
                <CardTitle className="text-xl font-semibold flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  Tenant Directory
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b bg-muted/30">
                      <TableHead className="font-semibold">Tenant Name</TableHead>
                      <TableHead className="font-semibold">Contact</TableHead>
                      <TableHead className="font-semibold">Property</TableHead>
                      <TableHead className="font-semibold">Unit</TableHead>
                      <TableHead className="font-semibold">Rent</TableHead>
                      <TableHead className="font-semibold">Lease Period</TableHead>
                      <TableHead className="font-semibold">Status</TableHead>
                      <TableHead className="font-semibold">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-12">
                          <div className="flex items-center justify-center gap-2">
                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                            Loading tenants...
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : filteredTenants.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                          <div className="flex flex-col items-center gap-2">
                            <Users className="h-12 w-12 text-muted-foreground/50" />
                            <p className="text-lg font-medium">No tenants found</p>
                            <p className="text-sm">Try adjusting your search criteria</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredTenants.map((tenant) => (
                        <TableRow key={tenant.id} className="hover:bg-muted/30 transition-colors">
                          <TableCell className="font-medium">{tenant.name}</TableCell>
                          <TableCell>
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center gap-1 text-sm">
                                <Mail className="h-3 w-3" />
                                {tenant.email}
                              </div>
                              <div className="flex items-center gap-1 text-sm">
                                <Phone className="h-3 w-3" />
                                {tenant.phone}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>{tenant.property_name}</TableCell>
                          <TableCell className="font-medium">{tenant.unit_number}</TableCell>
                          <TableCell className="font-semibold text-lg">₹{tenant.monthly_rent.toLocaleString('en-IN')}</TableCell>
                          <TableCell>
                            <div className="text-sm">
                              {new Date(tenant.lease_start_date).toLocaleDateString()} - {' '}
                              {tenant.lease_end_date ? new Date(tenant.lease_end_date).toLocaleDateString() : 'Ongoing'}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={getStatusBadgeVariant(tenant.status)}>
                              {tenant.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button variant="outline" size="sm" className="gap-1" onClick={() => openEditDialog(tenant)}>
                                <Edit className="h-4 w-4" />
                                Edit
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => archiveTenant(tenant.id)}
                                disabled={archiveLoadingId === tenant.id}
                                className="gap-1"
                              >
                                <Clock className="h-4 w-4" />
                                {archiveLoadingId === tenant.id ? 'Archiving...' : 'Archive'}
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => openConfirmDelete(tenant.id)}
                                className="text-destructive hover:text-destructive gap-1"
                              >
                                <Trash2 className="h-4 w-4" />
                                Remove
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
            {/* Edit Tenant Dialog */}
            <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Edit className="h-5 w-5 text-primary" />
                    Edit Tenant
                  </DialogTitle>
                </DialogHeader>
                {editTenant && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="edit_name">Full Name</Label>
                        <Input
                          id="edit_name"
                          value={editTenant.name}
                          onChange={(e) => setEditTenant({ ...editTenant, name: e.target.value })}
                          disabled={editHasLinkedUser}
                          className="border-primary/20 focus:border-primary"
                        />
                        {editHasLinkedUser && (
                          <div className="text-xs text-muted-foreground">Managed by linked user profile</div>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="edit_email">Email</Label>
                        <Input
                          id="edit_email"
                          type="email"
                          value={editTenant.email}
                          onChange={(e) => setEditTenant({ ...editTenant, email: e.target.value })}
                          disabled={editHasLinkedUser}
                          className="border-primary/20 focus:border-primary"
                        />
                        {editHasLinkedUser && (
                          <div className="text-xs text-muted-foreground">Managed by linked user profile</div>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="edit_phone">Phone</Label>
                        <Input
                          id="edit_phone"
                          value={editTenant.phone}
                          onChange={(e) => setEditTenant({ ...editTenant, phone: e.target.value })}
                          disabled={editHasLinkedUser}
                          className="border-primary/20 focus:border-primary"
                        />
                        {editHasLinkedUser && (
                          <div className="text-xs text-muted-foreground">Managed by linked user profile</div>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="edit_property_id">Property</Label>
                        <Select value={editTenant.property_id} onValueChange={(value) => setEditTenant({ ...editTenant, property_id: value, unit_number: '' })}>
                          <SelectTrigger className="border-primary/20 focus:border-primary">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {availableForAddProperties.map((property) => (
                              <SelectItem key={property.id} value={property.id}>
                                {property.name || property.title}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {isUnitsScope(editTenant.property_id) && (() => {
                      const unitLabels = getUnitsForProperty(editTenant.property_id, { allowUnitLabel: editTenant.unit_number, allowTenantId: editTenant.id });
                      if (unitLabels.length > 0) {
                        return (
                          <div className="space-y-2">
                            <Label htmlFor="edit_unit_number">Unit *</Label>
                            <Select value={editTenant.unit_number} onValueChange={(value) => setEditTenant({ ...editTenant, unit_number: value })}>
                              <SelectTrigger className="border-primary/20 focus:border-primary">
                                <SelectValue placeholder="Select unit" />
                              </SelectTrigger>
                              <SelectContent>
                                {unitLabels.map((label) => (
                                  <SelectItem key={label} value={label}>{label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        );
                      }
                      return (
                        <div className="space-y-2">
                          <Label htmlFor="edit_unit_number">Unit *</Label>
                          <Input
                            id="edit_unit_number"
                            placeholder="Enter unit number"
                            value={editTenant.unit_number}
                            onChange={(e) => setEditTenant({ ...editTenant, unit_number: e.target.value })}
                            className="border-primary/20 focus:border-primary"
                          />
                        </div>
                      );
                    })()}

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="edit_lease_start_date">Lease Start Date</Label>
                        <Input
                          id="edit_lease_start_date"
                          type="date"
                          value={editTenant.lease_start_date}
                          onChange={(e) => setEditTenant({ ...editTenant, lease_start_date: e.target.value })}
                          className="border-primary/20 focus:border-primary"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="edit_lease_end_date">Lease End Date</Label>
                        <Input
                          id="edit_lease_end_date"
                          type="date"
                          value={editTenant.lease_end_date}
                          onChange={(e) => setEditTenant({ ...editTenant, lease_end_date: e.target.value })}
                          className="border-primary/20 focus:border-primary"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="edit_monthly_rent">Monthly Rent</Label>
                        <Input
                          id="edit_monthly_rent"
                          type="number"
                          value={editTenant.monthly_rent}
                          onChange={(e) => setEditTenant({ ...editTenant, monthly_rent: e.target.value })}
                          className="border-primary/20 focus:border-primary"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="edit_security_deposit">Security Deposit</Label>
                        <Input
                          id="edit_security_deposit"
                          type="number"
                          value={editTenant.security_deposit}
                          onChange={(e) => setEditTenant({ ...editTenant, security_deposit: e.target.value })}
                          className="border-primary/20 focus:border-primary"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="edit_effective_from">Effective From (for rent change)</Label>
                      <Input
                        id="edit_effective_from"
                        type="date"
                        value={editEffectiveFrom}
                        onChange={(e) => setEditEffectiveFrom(e.target.value)}
                        className="border-primary/20 focus:border-primary"
                      />
                      <div className="text-xs text-muted-foreground">
                        When monthly rent changes, a record is added to usage history.
                      </div>
                    </div>

                    <div className="flex justify-end gap-3">
                      <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button 
                        onClick={updateTenant} 
                        disabled={editLoading}
                        className="gap-2 bg-gradient-accent hover:bg-gradient-accent/90"
                      >
                        {editLoading ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                            Saving...
                          </>
                        ) : (
                          <>
                            <Edit className="h-4 w-4" />
                            Save Changes
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                )}
              </DialogContent>
            </Dialog>
            <ConfirmDialog
              open={confirmDelete.open}
              title="Delete tenant?"
              description="This action cannot be undone. Tenant data will be permanently removed."
              confirmText={confirmDelete.loading ? 'Deleting...' : 'Delete'}
              cancelText="Cancel"
              onConfirm={confirmDeleteAction}
              onCancel={cancelDeleteAction}
              loading={!!confirmDelete.loading}
            />
          </>
        )}
      </div>
      </RoleGuard>
  );
};

export default TenantManagement;