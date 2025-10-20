import React, { useState, useEffect } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import RoleGuard from '@/components/RoleGuard';
import PageHeader from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from '@/hooks/use-toast';
import { Plus, History, TrendingUp } from 'lucide-react';
import api from '@/services/api';
import { usageHistoriesApi, type UsageHistory, type CreateUsageHistoryDto } from '@/services/usageHistories';
import { useAuth } from '@/contexts/AuthContext';

interface TenantOption {
  id: string;
  propertyId: string;
  name: string;
  unitNumber?: string;
}

interface PropertyOption {
  id: string;
  title: string;
}

const UsageHistory = () => {
  const { user, userRole, isLoading: authLoading, isAdmin } = useAuth();
  const [records, setRecords] = useState<UsageHistory[]>([]);
  const [tenants, setTenants] = useState<TenantOption[]>([]);
  const [properties, setProperties] = useState<PropertyOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [newRecord, setNewRecord] = useState({
    tenantId: '',
    propertyId: '',
    chargeType: '',
    amount: '',
    unit: 'kWh',
    effectiveFrom: new Date().toISOString().split('T')[0],
    quantity: '',
  });

  useEffect(() => {
    if (!authLoading) {
      fetchData();
    }
  }, [authLoading]);

  const fetchData = async () => {
    setLoading(true);
    await Promise.all([fetchRecords(), fetchTenants(), fetchProperties()]);
    setLoading(false);
  };

  const fetchRecords = async () => {
    try {
      const resp = await usageHistoriesApi.getUsageHistories({ page: 1, pageSize: 50 });
      const items = (resp as any).items ?? (resp as any).UsageHistories ?? [];
      setRecords(items);
    } catch (error) {
      console.error('Error fetching usage history:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch usage history',
        variant: 'destructive',
      });
    }
  };

  const fetchTenants = async () => {
    try {
      const resp = await api.tenants.getAll(1, 100);
      setTenants(resp.data.map(t => ({ id: t.id, propertyId: t.propertyId, name: t.name, unitNumber: t.unitNumber })));
    } catch (error) {
      console.error('Error fetching tenants:', error);
    }
  };

  const fetchProperties = async () => {
    try {
      // For Landlords, only show properties they own; Admins can see all
      if (userRole === 'Landlord' && user?.id) {
        const owned = await api.properties.getByOwner(user.id);
        setProperties(owned.map(p => ({ id: p.id, title: p.title })));
      } else {
        const resp = await api.properties.getAll(1, 100);
        setProperties(resp.data.map(p => ({ id: p.id, title: p.title })));
      }
    } catch (error) {
      console.error('Error fetching properties:', error);
    }
  };

  const getDefaultUnit = (type: string): string => {
    switch (type) {
      case 'Electricity':
        return 'kWh';
      case 'Water':
        return 'm3';
      case 'Gas':
        return 'm3';
      case 'Internet':
        return 'month';
      case 'Maintenance':
        return 'month';
      default:
        return '';
    }
  };

  // Map string charge type to backend enum numeric value
  const toChargeTypeEnum = (value: string): number => {
    switch ((value || '').trim().toLowerCase()) {
      case 'electricity':
        return 0;
      case 'water':
        return 1;
      case 'gas':
        return 2;
      case 'internet':
        return 3;
      case 'maintenance':
        return 4;
      case 'other':
        return 5;
      case 'rent':
        return 5; // Map Rent to Other in backend
      default:
        return 5; // Fallback to Other
    }
  };

  const createRecord = async () => {
    if (!newRecord.tenantId || !newRecord.propertyId || !newRecord.amount || !newRecord.chargeType.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Please fill in all required fields',
        variant: 'destructive',
      });
      return;
    }

    try {
      const isRent = (newRecord.chargeType || '').trim().toLowerCase() === 'rent';
      const payload: CreateUsageHistoryDto = {
        tenantId: newRecord.tenantId as any,
        propertyId: newRecord.propertyId as any,
        chargeType: toChargeTypeEnum(newRecord.chargeType) as any,
        amount: parseFloat(newRecord.amount),
        usageDate: newRecord.effectiveFrom ? new Date(newRecord.effectiveFrom).toISOString() : new Date().toISOString(),
        effectiveFrom: newRecord.effectiveFrom ? new Date(newRecord.effectiveFrom).toISOString() : undefined,
        unit: isRent ? 'month' : (newRecord.unit || undefined),
        quantity: isRent ? 1 : ((newRecord as any).quantity ? parseFloat((newRecord as any).quantity) : undefined),
        description: isRent ? 'Monthly Rent' : undefined,
      } as any;

      await usageHistoriesApi.create(payload);

      toast({
        title: 'Success',
        description: 'Usage history record created successfully',
      });

      setShowDialog(false);
      resetForm();
      fetchRecords();
    } catch (error) {
      console.error('Error creating record:', error);
      toast({
        title: 'Error',
        description: 'Failed to create usage history record',
        variant: 'destructive',
      });
    }
  };

  const resetForm = () => {
    setNewRecord({
      tenantId: '',
      propertyId: '',
      chargeType: '',
      amount: '',
      unit: 'kWh',
      effectiveFrom: new Date().toISOString().split('T')[0],
      quantity: '',
    });
  };

  const getChargeTypeLabel = (record: UsageHistory) => {
    const type = record.chargeType;
    // If backend sends Other but description/unit indicates rent, label as Rent
    const desc = (record as any).description?.toString().toLowerCase() || '';
    const unit = (record.unit || '').toLowerCase();
    const looksLikeRent = type === 'Other' && (desc.includes('rent') || unit === 'month');
    if (looksLikeRent) return 'Rent';
    switch (type) {
      case 'Electricity': return 'Electricity';
      case 'Water': return 'Water';
      case 'Gas': return 'Gas';
      case 'Internet': return 'Internet';
      case 'Maintenance': return 'Maintenance';
      case 'Other': return 'Other';
      default: return type;
    }
  };

  const filteredTenants = tenants.filter(t => 
    !newRecord.propertyId || t.propertyId === newRecord.propertyId
  );

  const getTenantUnitNumber = (tenantId?: string): string => {
    if (!tenantId) return '—';
    const tenant = tenants.find(t => t.id === tenantId);
    return tenant?.unitNumber || '—';
  };

  return (
    <DashboardLayout>
      <RoleGuard allowedRoles={['Admin', 'Landlord']}>
      <div className="space-y-6">
        <PageHeader
          title="Usage History"
          description="Track pricing changes for rent, utilities, and services"
          action={
            <Dialog open={showDialog} onOpenChange={setShowDialog}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="h-4 w-4" />
                  Add Record
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <History className="h-5 w-5 text-primary" />
                    Add Usage History Record
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Property *</Label>
                      <Select
                        value={newRecord.propertyId}
                        onValueChange={(value) =>
                          setNewRecord({ ...newRecord, propertyId: value, tenantId: '' })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select property" />
                        </SelectTrigger>
                        <SelectContent>
                          {properties.map((property) => (
                            <SelectItem key={property.id} value={property.id}>
                              {property.title}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Tenant *</Label>
                      <Select
                        value={newRecord.tenantId}
                        onValueChange={(value) =>
                          setNewRecord({ ...newRecord, tenantId: value })
                        }
                        disabled={!newRecord.propertyId}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select tenant" />
                        </SelectTrigger>
                        <SelectContent>
                          {filteredTenants.map((tenant) => (
                            <SelectItem key={tenant.id} value={tenant.id}>
                              {tenant.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Charge Type *</Label>
                        <Input
                          type="text"
                          placeholder="Enter charge type"
                          list="charge-type-suggestions"
                          value={newRecord.chargeType}
                          onChange={(e) => setNewRecord({ ...newRecord, chargeType: e.target.value })}
                        />
                        <datalist id="charge-type-suggestions">
                          <option value="Electricity" />
                          <option value="Water" />
                          <option value="Gas" />
                          <option value="Internet" />
                          <option value="Maintenance" />
                          <option value="Rent" />
                          <option value="Other" />
                        </datalist>
                        <div className="text-xs text-muted-foreground">
                          Examples: Electricity, Water, Gas, Internet, Maintenance
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Floor Unit</Label>
                        <Input value={getTenantUnitNumber(newRecord.tenantId)} disabled />
                      </div>
                    </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Effective From *</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="date"
                          value={newRecord.effectiveFrom}
                          onChange={(e) =>
                            setNewRecord({ ...newRecord, effectiveFrom: e.target.value })
                          }
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() =>
                            setNewRecord({
                              ...newRecord,
                              effectiveFrom: new Date().toISOString().split('T')[0],
                            })
                          }
                        >
                          Today
                        </Button>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Unit</Label>
                      <Input
                        placeholder="e.g., kWh, m³, month"
                        value={newRecord.unit ?? ''}
                        onChange={(e) =>
                          setNewRecord({ ...newRecord, unit: e.target.value })
                        }
                      />
                      <div className="text-xs text-muted-foreground">
                        Unit represents the measurement basis for pricing, like kWh for electricity, m³ for water, or month for rent.
                      </div>
                    </div>
                  </div>
                  

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Amount *</Label>
                      <div className="relative">
                        <span className="absolute left-3 top-2.5 text-muted-foreground">₹</span>
                        <Input
                          type="number"
                          step="0.01"
                          min={0}
                          className="pl-7"
                          placeholder={newRecord.unit ? `Amount per ${newRecord.unit}` : 'Enter amount'}
                          value={newRecord.amount}
                          onChange={(e) =>
                            setNewRecord({ ...newRecord, amount: e.target.value })
                          }
                        />
                      </div>
                      <div className="text-xs text-muted-foreground">
                        For per-unit charges, enter the price per unit. For monthly charges, set unit to "month".
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Quantity</Label>
                      <div className="relative">
                        <Input
                          type="number"
                          step="0.01"
                          min={0}
                          className="pr-16"
                          placeholder={newRecord.unit ? `Enter quantity (${newRecord.unit})` : 'Enter quantity'}
                          value={(newRecord as any).quantity ?? ''}
                          onChange={(e) => setNewRecord({ ...newRecord, quantity: e.target.value })}
                        />
                        {newRecord.unit ? (
                          <span className="absolute right-3 top-2.5 text-muted-foreground">
                            {newRecord.unit}
                          </span>
                        ) : null}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Quantity is the measured amount consumed (e.g., 23 kWh).
                      </div>
                    </div>
                  </div>

                  <div className="rounded-md border p-3 bg-muted/30">
                    <div className="text-xs text-muted-foreground">Preview total</div>
                    <div className="text-lg font-semibold">
                      ₹{(((parseFloat(newRecord.amount || '') || 0) * (parseFloat((newRecord as any).quantity || '') || 0))).toLocaleString()}
                      {newRecord.unit ? ` (${newRecord.unit})` : ''}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setShowDialog(false)}>
                      Cancel
                    </Button>
                    <Button onClick={createRecord} disabled={loading}>
                      {loading ? 'Creating...' : 'Create Record'}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          }
        />

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              Price History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">Loading...</div>
            ) : records.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No usage history records found. Add your first record to track pricing changes.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Property</TableHead>
                      <TableHead>Tenant</TableHead>
                      <TableHead>Floor Unit</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Unit</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Usage Date</TableHead>
                      <TableHead>Effective From</TableHead>
                      <TableHead>Active</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {records.map((record) => (
                      <TableRow key={record.id}>
                        <TableCell>{record.propertyTitle}</TableCell>
                        <TableCell>{record.tenantName}</TableCell>
                        <TableCell>{getTenantUnitNumber((record as any).tenantId)}</TableCell>
                        <TableCell>{getChargeTypeLabel(record)}</TableCell>
                        <TableCell className="text-right">
                          ₹{Number(record.amount).toLocaleString()}
                          {record.unit ? ` /${record.unit}` : ''}
                        </TableCell>
                        <TableCell>{record.unit ?? '-'}</TableCell>
                        <TableCell>{(record as any).quantity ?? '—'}</TableCell>
                        <TableCell>{record.usageDate ? new Date(record.usageDate).toLocaleDateString() : '—'}</TableCell>
                        <TableCell>{record.effectiveFrom ? new Date(record.effectiveFrom).toLocaleDateString() : '—'}</TableCell>
                        <TableCell>{record.isActive ? 'Yes' : 'No'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </RoleGuard>
    </DashboardLayout>
  );
};

export default UsageHistory;
