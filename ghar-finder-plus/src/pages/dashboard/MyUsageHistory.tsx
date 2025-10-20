import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import RoleGuard from '@/components/RoleGuard';
import PageHeader from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { History } from 'lucide-react';
import { usageHistoriesApi, type UsageHistory } from '@/services/usageHistories';
import api from '@/services/api';

const MyUsageHistory: React.FC = () => {
  const [records, setRecords] = useState<UsageHistory[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [tenantUnitsById, setTenantUnitsById] = useState<Record<string, string>>({});

  const getChargeLabel = (record: UsageHistory) => {
    const t = (record.chargeType || '').toLowerCase();
    if (t === 'other') {
      const desc = (record.description || '').toLowerCase();
      const unit = (record.unit || '').toLowerCase();
      if (desc.includes('rent') || unit === 'month') return 'Rent';
      return 'Other';
    }
    if (t === 'electricity') return 'Electricity';
    if (t === 'water') return 'Water';
    if (t === 'gas') return 'Gas';
    if (t === 'internet') return 'Internet';
    if (t === 'maintenance') return 'Maintenance';
    return record.chargeType || 'Other';
  };

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const resp = await usageHistoriesApi.getMine(1, 50);
      const items = (resp as any).items ?? (resp as any).UsageHistories ?? [];
      setRecords(items);

      // Resolve tenant unit numbers by tenantId for display
      const ids = Array.from(new Set(items.map((r: any) => r?.tenantId).filter(Boolean)));
      if (ids.length > 0) {
        const results = await Promise.all(ids.map(async (id: string) => {
          try {
            const tenant = await api.tenants.getById(id);
            return [id, tenant?.unitNumber || ''] as [string, string];
          } catch {
            return [id, ''] as [string, string];
          }
        }));
        const map: Record<string, string> = {};
        results.forEach(([id, unit]) => { map[id] = unit; });
        setTenantUnitsById(map);
      }
    } catch (error) {
      console.error('Error fetching my usage history:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  return (
    <DashboardLayout>
      <RoleGuard allowedRoles={["Tenant", "Admin"]}>
        <div className="space-y-6">
          <PageHeader
            title="My Usage History"
            description="View your rent and utility rate history"
          />

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5 text-primary" />
                Usage History
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-8">Loading...</div>
              ) : records.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No usage history records found.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Property</TableHead>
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
                          <TableCell>{tenantUnitsById[(record as any).tenantId ?? ''] || '—'}</TableCell>
                          <TableCell>{getChargeLabel(record)}</TableCell>
                          <TableCell className="text-right">₹{(record.amount ?? 0).toLocaleString()}</TableCell>
                          <TableCell>{record.unit ?? '—'}</TableCell>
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

export default MyUsageHistory;