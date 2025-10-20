import React, { useState, useEffect } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import RoleGuard from '@/components/RoleGuard';
import PageHeader from '@/components/PageHeader';
import { useAuth } from '@/contexts/AuthContext';
import { api, Invoice, InvoiceItem, Property, Tenant } from '@/services/api';
import { usageHistoriesApi } from '@/services/usageHistories';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/hooks/use-toast';
import { Plus, FileText, Send, Download, Search, Filter, Eye, Clock, Calendar, TrendingUp, Zap, Droplets, History, X, DollarSign, Trash2 } from 'lucide-react';
import { meterReadingsApi, type MeterReadingDto } from '@/services/meterReadings';
import ConfirmDialog from '@/components/ConfirmDialog';

interface MeterReading {
  id: string;
  property_id: string;
  property_title?: string;
  tenant_id: string;
  month: string;
  year: number;
  electricity_previous: number;
  electricity_current: number;
  electricity_consumed: number;
  electricity_rate: number;
  water_previous: number;
  water_current: number;
  water_consumed: number;
  water_rate: number;
  reading_date: string;
  unit_number?: string;
  floor_unit_id?: string | null;
}

const InvoiceManagement = () => {
  const { user, userRole } = useAuth();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [meterReadings, setMeterReadings] = useState<MeterReading[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showCreateDialog, setShowCreateDialog] = useState(false);
const [showInvoiceDetails, setShowInvoiceDetails] = useState(false);
const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [showMeterReadingDialog, setShowMeterReadingDialog] = useState(false);
  const [showBulkInvoiceDialog, setShowBulkInvoiceDialog] = useState(false);
  const [bulkMonth, setBulkMonth] = useState<string>(new Date().toLocaleString('default', { month: 'long' }));
  const [bulkYear, setBulkYear] = useState<number>(new Date().getFullYear());
  const BULK_MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

  const [newInvoice, setNewInvoice] = useState({
    tenant_id: '',
    property_id: '',
    unit_number: '',
    due_date: '',
    notes: '',
    items: [{ description: 'Monthly Rent', quantity: 1, unit_price: 0 }]
  });

  const [newMeterReading, setNewMeterReading] = useState({
    tenant_id: '',
    property_id: '',
    unit_number: '',
    month: new Date().toLocaleString('default', { month: 'long' }),
    year: new Date().getFullYear(),
    reading_date: new Date().toISOString().split('T')[0],
    electricity_current: '',
    water_current: '',
    electricity_rate: '8.50',
    water_rate: '25.50',
  });

  const [meterTypes, setMeterTypes] = useState([
    { id: 'electricity', name: 'Electricity', unit: 'kWh', rate: '8.50', current: '' },
    { id: 'water', name: 'Water', unit: 'm³', rate: '25.50', current: '' }
  ]);

  const [newMeterType, setNewMeterType] = useState({ name: '', unit: '', rate: '' });

  // Pay dialog state
  const [showPayDialog, setShowPayDialog] = useState(false);
  const [selectedInvoiceForPayment, setSelectedInvoiceForPayment] = useState<Invoice | null>(null);
  const [newPayment, setNewPayment] = useState<{ invoiceId: string; amount: string; paymentMethod: string; notes: string }>({ invoiceId: '', amount: '', paymentMethod: '', notes: '' });
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState<{ open: boolean; reading: MeterReading | null; type?: 'Electricity' | 'Water' | 'Both'; loading?: boolean }>({ open: false, reading: null });
const [confirmDeleteInvoice, setConfirmDeleteInvoice] = useState<{ open: boolean; invoice: Invoice | null; loading?: boolean }>({ open: false, invoice: null });

  useEffect(() => {
    fetchData();
  }, [userRole]);

  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      await Promise.all([
        fetchInvoices(),
        fetchMeterReadings(),
        userRole === 'Landlord' || userRole === 'Admin' ? fetchProperties() : Promise.resolve(),
        userRole === 'Landlord' || userRole === 'Admin' ? fetchTenants() : Promise.resolve()
      ]);
    } catch (error) {
      console.error('Error fetching data:', error);
      setError('Failed to load data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchInvoices = async () => {
    try {
      // If current user is a tenant, only fetch their invoices
      if ((userRole || '').toLowerCase() === 'tenant') {
        const me = await api.tenants.getMe();
        const resp = await api.invoices.getByTenant(me.id, { page: 1, pageSize: 100 });
        setInvoices(resp.invoices);
      } else {
        const response = await api.invoices.getAll({
          page: 1,
          pageSize: 100
        });
        setInvoices(response.invoices);
      }
    } catch (error) {
      console.error('Error fetching invoices:', error);
      throw error;
    }
  };

  // Auto-prefill invoice items from active usage history when creating
  useEffect(() => {
    const prefillUsageItems = async () => {
      try {
        if (!showCreateDialog) return;
        const pid = (newInvoice as any).property_id;
        const tid = (newInvoice as any).tenant_id;
        if (!pid || !tid) return;

        const [propList, tenantList] = await Promise.all([
          usageHistoriesApi.getUsageHistories({ propertyId: pid, page: 1, pageSize: 100 }),
          usageHistoriesApi.getUsageHistories({ tenantId: tid, page: 1, pageSize: 100 })
        ]);

        const propItems: any[] = (propList as any)?.items ?? (propList as any)?.usageHistories ?? [];
        const tenantItems: any[] = (tenantList as any)?.items ?? (tenantList as any)?.usageHistories ?? [];
        const all = [...propItems, ...tenantItems].filter((r: any) => r?.isActive);

        const byKey = new Map<string, any>();
        all.forEach((r: any) => {
          const ct = String(r?.chargeType || '').toLowerCase();
          if (ct === 'electricity' || ct === 'water') return;
          const key = String(r?.description || r?.chargeType || 'Other').trim().toLowerCase();
          const prev = byKey.get(key);
          if (!prev) {
            byKey.set(key, r);
            return;
          }
          const prevScope = prev?.tenantId ? 3 : prev?.floorUnitId ? 2 : 1;
          const curScope = r?.tenantId ? 3 : r?.floorUnitId ? 2 : 1;
          if (curScope > prevScope) {
            byKey.set(key, r);
          } else if (curScope === prevScope) {
            const prevEff = prev?.effectiveFrom ? new Date(prev.effectiveFrom).getTime() : 0;
            const curEff = r?.effectiveFrom ? new Date(r.effectiveFrom).getTime() : 0;
            if (curEff >= prevEff) byKey.set(key, r);
          }
        });

        const usageInvoiceItems = Array.from(byKey.values()).map((r: any) => ({
          type: 'usage',
          description: r?.description || r?.chargeType || 'Monthly Rent',
          quantity: Number(r?.quantity ?? 1),
          unit_price: Number(r?.amount ?? 0)
        }));

        setNewInvoice(prev => {
          const existing = Array.isArray(prev.items) ? prev.items : [];
          const existingMap = new Map<string, any>(existing.map((i: any) => [String(i?.description || '').trim().toLowerCase(), i]));
          usageInvoiceItems.forEach(u => {
            const key = String(u.description || '').trim().toLowerCase();
            const ex = existingMap.get(key);
            if (ex) {
              const qty = Number(ex.quantity ?? u.quantity ?? 1);
              const price = Number(ex.unit_price ?? 0) > 0 ? Number(ex.unit_price) : Number(u.unit_price ?? 0);
              existingMap.set(key, { ...ex, quantity: qty, unit_price: price });
            } else {
              existingMap.set(key, u);
            }
          });
          return { ...prev, items: Array.from(existingMap.values()) };
        });
      } catch (e) {
        console.error('Prefill usage-based invoice items failed:', e);
      }
    };
    prefillUsageItems();
  }, [showCreateDialog, (newInvoice as any).property_id, (newInvoice as any).tenant_id]);

  const fetchMeterReadings = async () => {
    try {
      const ensureProps = async () => {
        if (properties.length === 0) {
          if ((userRole || '').toLowerCase() === 'tenant') {
            const me = await api.tenants.getMe();
            const prop = await api.properties.getById(me.propertyId);
            setProperties([prop]);
            return [prop];
          } else {
            const resp = await api.properties.getAll(1, 100);
            setProperties(resp.data);
            return resp.data;
          }
        }
        return properties;
      };
      const ensureTenants = async () => {
        if (tenants.length === 0) {
          if ((userRole || '').toLowerCase() === 'tenant') {
            const me = await api.tenants.getMe();
            setTenants([me]);
            return [me];
          } else if (userRole === 'Landlord' || userRole === 'Admin') {
            const resp = await api.tenants.getAll(1, 100);
            const data = Array.isArray(resp.data) ? resp.data : [];
            setTenants(data);
            return data;
          }
        }
        return tenants;
      };
      const props = await ensureProps();
      const allTenants = await ensureTenants();
      const propMap = new Map<string, Property>();
      props.forEach(p => propMap.set(p.id, p));

      const list = ((userRole || '').toLowerCase() === 'tenant'
        ? await meterReadingsApi.getMyMeterReadings(1, 500)
        : await meterReadingsApi.getMeterReadings({ page: 1, pageSize: 500 })
      );
      const { items } = list;

      const groupMap = new Map<string, MeterReading>();
      for (const i of items) {
        const rd = new Date(i.readingDate);
        const month = rd.toLocaleString('default', { month: 'long' });
        const year = rd.getFullYear();
        const measurementUnit = i.unit ?? null; // measurement unit (e.g., kWh/m³), not floor unit
        const floorUnitId = i.floorUnitId ?? null;
        const prop = propMap.get(i.propertyId);
        const unitsList = (prop?.floors || []).flatMap(f => f.units || []);
        const floorUnitLabel = (() => {
          if (!floorUnitId) return null;
          const match = unitsList.find(u => ((u as any).id || '').toString() === (floorUnitId ?? '').toString());
          return match?.unitLabel ?? null;
        })();
        const key = `${i.propertyId}|${month}|${year}|${floorUnitId ?? floorUnitLabel ?? ''}`;
        const electricityRate = Number(prop?.electricityPricePerUnit ?? 0);
        const waterRate = Number(prop?.waterPricePerUnit ?? 0);

        let group = groupMap.get(key);
      if (!group) {
        const normalize = (s: string | null | undefined) => (s || '').toString().trim().toLowerCase().replace(/\s+/g, '');
        const labelNorm = normalize(floorUnitLabel);
        const labelBare = normalize(floorUnitLabel ? floorUnitLabel.replace(/unit\s*/i, '') : '');
        const tenantForUnit =
          allTenants.find(t => t.propertyId === i.propertyId && t.floorUnitId && t.floorUnitId === floorUnitId)
          || allTenants.find(t => t.propertyId === i.propertyId && (
            normalize(t.unitNumber) === labelNorm ||
            normalize(t.unitNumber) === labelBare ||
            labelNorm.includes(normalize(t.unitNumber)) ||
            normalize(t.unitNumber).includes(labelNorm)
          ));

        group = {
          id: `${i.id}-${month}-${year}`,
          property_id: i.propertyId,
          property_title: i.propertyTitle || prop?.title || '',
          tenant_id: tenantForUnit?.id || '',
          month,
          year,
          electricity_previous: 0,
          electricity_current: 0,
          electricity_consumed: 0,
          electricity_rate: electricityRate,
          water_previous: 0,
          water_current: 0,
          water_consumed: 0,
          water_rate: waterRate,
          reading_date: i.readingDate,
          unit_number: floorUnitLabel || tenantForUnit?.unitNumber || '',
          floor_unit_id: floorUnitId || undefined,
        };
        groupMap.set(key, group);
      }

        const prev = i.previousReading ?? null;
        const current = i.reading ?? 0;
        const usage = prev != null ? (i.usage != null ? Math.max(0, i.usage) : Math.max(0, current - prev)) : 0;

        if (i.readingType === 'Electricity') {
          group.electricity_previous = prev ?? group.electricity_previous;
          group.electricity_current = current;
          group.electricity_consumed = usage;
          group.electricity_rate = electricityRate;
        } else if (i.readingType === 'Water') {
          group.water_previous = prev ?? group.water_previous;
          group.water_current = current;
          group.water_consumed = usage;
          group.water_rate = waterRate;
        }
      }

      const grouped = Array.from(groupMap.values()).sort((a, b) => new Date(b.reading_date).getTime() - new Date(a.reading_date).getTime());
      setMeterReadings(grouped);
    } catch (error) {
      console.error('Error fetching meter readings:', error);
      throw error;
    }
  };

  const handleDeleteReading = async (reading: MeterReading, type: 'Electricity' | 'Water') => {
    try {
      const rd = new Date(reading.reading_date);
      const from = new Date(rd.getFullYear(), rd.getMonth(), 1);
      const toEnd = new Date(rd.getFullYear(), rd.getMonth() + 1, 0);
      const to = new Date(toEnd.getFullYear(), toEnd.getMonth(), toEnd.getDate(), 23, 59, 59, 999);
      const params: any = {
        page: 1,
        pageSize: 50,
        propertyId: reading.property_id,
        readingType: type,
        fromDate: from.toISOString(),
        toDate: to.toISOString(),
      };
      if (reading.floor_unit_id) {
        params.floorUnitId = String(reading.floor_unit_id);
      }
      const list = await meterReadingsApi.getMeterReadings(params);
      if (!list.items.length) {
        toast({ title: 'No matching readings', description: `No ${type} reading found for ${reading.month} ${reading.year}.`, variant: 'destructive' });
        return;
      }
      await Promise.all(list.items.map(i => meterReadingsApi.delete(i.id)));
      toast({ title: 'Reading deleted', description: `${type} reading removed for ${reading.month} ${reading.year}.` });
      await fetchMeterReadings();
    } catch (error: any) {
      console.error('Error deleting reading:', error);
      toast({ title: 'Delete failed', description: error?.message ?? 'Unable to delete reading', variant: 'destructive' });
    }
  };

  const openConfirmDelete = (reading: MeterReading, type: 'Electricity' | 'Water' | 'Both') => {
    setConfirmDelete({ open: true, reading, type, loading: false });
  };

  const cancelDeleteAction = () => {
    setConfirmDelete({ open: false, reading: null, type: undefined, loading: false });
  };

  const confirmDeleteAction = async () => {
    const state = confirmDelete;
    if (!state.reading || !state.type) return;
    try {
      setConfirmDelete(prev => ({ ...prev, loading: true }));
      if (state.type === 'Both') {
        await handleDeleteReading(state.reading, 'Electricity');
        await handleDeleteReading(state.reading, 'Water');
      } else {
        await handleDeleteReading(state.reading, state.type);
      }
    } finally {
      setConfirmDelete({ open: false, reading: null, type: undefined, loading: false });
    }
  };

  // Invoice deletion handlers
  const openConfirmDeleteInvoice = (invoice: Invoice) => {
    setConfirmDeleteInvoice({ open: true, invoice, loading: false });
  };

  const cancelDeleteInvoiceAction = () => {
    setConfirmDeleteInvoice({ open: false, invoice: null, loading: false });
  };

  const confirmDeleteInvoiceAction = async () => {
    const state = confirmDeleteInvoice;
    if (!state.invoice) return;
    try {
      setConfirmDeleteInvoice(prev => ({ ...prev, loading: true }));
      await api.invoices.delete(state.invoice.id);
      toast({ title: 'Invoice deleted', description: `Invoice ${state.invoice.invoiceNumber} has been deleted.` });
      if (selectedInvoice && selectedInvoice.id === state.invoice.id) {
        setShowInvoiceDetails(false);
        setSelectedInvoice(null);
      }
      await fetchInvoices();
    } catch (error: any) {
      console.error('Error deleting invoice:', error);
      toast({ title: 'Delete failed', description: error?.message ?? 'Unable to delete invoice', variant: 'destructive' });
    } finally {
      setConfirmDeleteInvoice({ open: false, invoice: null, loading: false });
    }
  };

  const fetchProperties = async () => {
    try {
      const resp = await api.properties.getAll(1, 100);
      setProperties(resp.data);
    } catch (error) {
      console.error('Error fetching properties:', error);
      throw error;
    }
  };

  const fetchTenants = async () => {
    try {
      const response = await api.tenants.getAll(1, 100);
      setTenants(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Error fetching tenants:', error);
      throw error;
    }
  };

  const prefillRates = async (propertyId: string, tenantId?: string) => {
    try {
      const readingDate = newMeterReading.reading_date
        ? new Date(newMeterReading.reading_date)
        : new Date(Date.parse(`${newMeterReading.month} 1, ${newMeterReading.year}`));
      const elect = await usageHistoriesApi.getUsageHistories({ propertyId, tenantId, chargeType: 'Electricity', page: 1, pageSize: 100 });
      const water = await usageHistoriesApi.getUsageHistories({ propertyId, tenantId, chargeType: 'Water', page: 1, pageSize: 100 });
      const pickRate = (items: any[]): number | undefined => {
        const filtered = (items || []).filter((i: any) => i.isActive && new Date(i.effectiveFrom).getTime() <= readingDate.getTime());
        const latest = filtered.sort((a: any, b: any) => new Date(b.effectiveFrom).getTime() - new Date(a.effectiveFrom).getTime())[0];
        return latest?.amount;
      };
      const prop = properties.find(p => p.id === propertyId);
      const electricityRate = pickRate(elect.items) ?? (prop?.electricityPricePerUnit ?? undefined);
      const waterRate = pickRate(water.items) ?? (prop?.waterPricePerUnit ?? undefined);
      setNewMeterReading(prev => ({
        ...prev,
        electricity_rate: electricityRate != null ? Number(electricityRate).toFixed(2) : prev.electricity_rate,
        water_rate: waterRate != null ? Number(waterRate).toFixed(2) : prev.water_rate,
      }));
      // Also reflect the rates in dynamic meter types UI
      setMeterTypes(prev => prev.map(mt => {
        if (mt.name === 'Electricity') {
          return { ...mt, rate: electricityRate != null ? Number(electricityRate).toFixed(2) : mt.rate };
        }
        if (mt.name === 'Water') {
          return { ...mt, rate: waterRate != null ? Number(waterRate).toFixed(2) : mt.rate };
        }
        return mt;
      }));
    } catch (err) {
      console.warn('Could not prefill rates:', err);
    }
  };

  const handleMeterPropertyChange = (propertyId: string) => {
    setNewMeterReading(prev => ({ ...prev, property_id: propertyId, tenant_id: '', unit_number: '' }));
    const prop = properties.find(p => p.id === propertyId);
    if (!prop) return;
    if ((prop.rentalScope || '').toLowerCase() === 'units') {
      return; // wait for unit selection
    } else {
      const tenant = tenants.find(t => t.propertyId === propertyId);
      if (tenant) {
        setNewMeterReading(prev => ({ ...prev, tenant_id: tenant.id }));
        prefillRates(propertyId, tenant.id);
      } else {
        prefillRates(propertyId);
      }
    }
  };

  const handleMeterUnitChange = (unitLabel: string) => {
    setNewMeterReading(prev => ({ ...prev, unit_number: unitLabel }));
    const propId = newMeterReading.property_id;
    const tenant = tenants.find(t => t.propertyId === propId && (t.unitNumber || '').toString() === unitLabel.toString());
    if (tenant) {
      setNewMeterReading(prev => ({ ...prev, tenant_id: tenant.id }));
      prefillRates(propId, tenant.id);
    } else if (propId) {
      prefillRates(propId);
    }
  };

  const handleManualPropertyChange = (propertyId: string) => {
    setNewInvoice(prev => ({ ...prev, property_id: propertyId, tenant_id: '', unit_number: '' }));
    const prop = properties.find(p => p.id === propertyId);
    if (!prop) return;
    if ((prop.rentalScope || '').toLowerCase() === 'units') return;
    const tenant = tenants.find(t => t.propertyId === propertyId);
    if (tenant) setNewInvoice(prev => ({ ...prev, tenant_id: tenant.id }));
  };

  const handleManualUnitChange = (unitLabel: string) => {
    setNewInvoice(prev => ({ ...prev, unit_number: unitLabel }));
    const propId = newInvoice.property_id;
    const tenant = tenants.find(t => t.propertyId === propId && (t.unitNumber || '').toString() === unitLabel.toString());
    if (tenant) setNewInvoice(prev => ({ ...prev, tenant_id: tenant.id }));
  };

  const createMeterReadingInvoice = async () => {
    try {
      if (!newMeterReading.tenant_id || !newMeterReading.property_id) {
        toast({
          title: "Validation Error",
          description: "Please select property and tenant",
          variant: "destructive",
        });
        return;
      }

      const selectedProperty = properties.find(p => p.id === newMeterReading.property_id);
      
      if (!selectedProperty) {
        toast({
          title: "Error",
          description: "Please select property",
          variant: "destructive",
        });
        return;
      }

      const electricityCurrent = parseFloat(newMeterReading.electricity_current);
      const waterCurrent = parseFloat(newMeterReading.water_current);
      const hasValidElectric = isFinite(electricityCurrent) && electricityCurrent >= 0;
      const hasValidWater = isFinite(waterCurrent) && waterCurrent >= 0;
      if (!hasValidElectric && !hasValidWater) {
        toast({
          title: "Validation Error",
          description: "Enter at least one valid reading",
          variant: "destructive",
        });
        return;
      }

      // previousReading for consumption calculation
      const previousReading = getPreviousReading();
      const electricityPrevious = previousReading?.electricity_current ?? null;
      const waterPrevious = previousReading?.water_current ?? null;

      const computeConsumed = (current: number, previous: number | null) => {
        if (!isFinite(current) || current < 0) return 0;
        if (previous == null || !isFinite(previous) || previous < 0) return Math.max(0, current);
        const diff = current - previous;
        return diff >= 0 ? diff : Math.max(0, current);
      };

      // Warn if current reading is less than previous
      if (hasValidElectric && electricityPrevious != null && isFinite(electricityPrevious) && electricityCurrent < electricityPrevious) {
        toast({ title: 'Invalid Reading', description: 'Electricity current reading is less than previous.', variant: 'destructive' });
        return;
      }
      if (hasValidWater && waterPrevious != null && isFinite(waterPrevious) && waterCurrent < waterPrevious) {
        toast({ title: 'Invalid Reading', description: 'Water current reading is less than previous.', variant: 'destructive' });
        return;
      }

      const electricityConsumed = hasValidElectric ? computeConsumed(electricityCurrent, electricityPrevious) : 0;
      const waterConsumed = hasValidWater ? computeConsumed(waterCurrent, waterPrevious) : 0;

      const readingDateStr = newMeterReading.reading_date || new Date().toISOString().split('T')[0];
      const rdDate = new Date(readingDateStr);
      const recordMonth = rdDate.toLocaleString('default', { month: 'long' });
      const recordYear = rdDate.getFullYear();

      // Prevent duplicate month-year for the same property/unit
      const scope = (selectedProperty?.rentalScope || '').toLowerCase();
      const normalize = (s?: string | null) => (s || '').toString().trim().toLowerCase().replace(/\s+/g, '');
      const isDuplicateMonthYear = meterReadings.some(r => (
        r.property_id === newMeterReading.property_id &&
        r.month === recordMonth &&
        r.year === recordYear &&
        (scope === 'units' ? normalize(r.unit_number) === normalize(newMeterReading.unit_number) : true)
      ));
      if (isDuplicateMonthYear) {
        toast({
          title: "Duplicate Reading",
          description: `${recordMonth} ${recordYear} reading already exists${scope === 'units' && newMeterReading.unit_number ? ` for Unit ${newMeterReading.unit_number}` : ' for this property'}`,
          variant: "destructive",
        });
        return;
      }

      const record: MeterReading = {
        id: `MR-${Date.now()}`,
        property_id: newMeterReading.property_id,
        property_title: properties.find(p => p.id === newMeterReading.property_id)?.title || properties.find(p => p.id === newMeterReading.property_id)?.name || '',
        tenant_id: newMeterReading.tenant_id || '',
        month: recordMonth,
        year: recordYear,
        electricity_previous: electricityPrevious ?? 0,
        electricity_current: hasValidElectric ? electricityCurrent : 0,
        electricity_consumed: electricityConsumed,
        electricity_rate: parseFloat(newMeterReading.electricity_rate),
        water_previous: waterPrevious ?? 0,
        water_current: hasValidWater ? waterCurrent : 0,
        water_consumed: waterConsumed,
        water_rate: parseFloat(newMeterReading.water_rate),
        reading_date: readingDateStr,
        unit_number: newMeterReading.unit_number || '',
      };

      setMeterReadings(prev => [record, ...prev]);

      const propTitle = properties.find(p => p.id === record.property_id)?.title || 'property';
      const typesSaved = created.map(c => c.readingType).join(' & ');
      toast({
        title: "Meter Reading Saved",
        description: `Saved ${typesSaved} for ${recordMonth} ${recordYear} at ${propTitle}`,
      });

      setShowMeterReadingDialog(false);
      setNewMeterReading({
        tenant_id: '',
        property_id: '',
        unit_number: '',
        month: new Date().toLocaleString('default', { month: 'long' }),
        year: new Date().getFullYear(),
        reading_date: new Date().toISOString().split('T')[0],
        electricity_current: '',
        water_current: '',
        electricity_rate: '8.50',
        water_rate: '25.50',
      });
      setMeterTypes(prev => prev.map(mt => ({ ...mt, current: '' })));
    } catch (error) {
      console.error('Error saving meter reading:', error);
      toast({
        title: "Error",
        description: "Failed to save meter reading",
        variant: "destructive",
      });
    }
  };

  const createInvoice = async () => {
    try {
      const selectedTenant = tenants.find(t => t.id === newInvoice.tenant_id);
      const selectedProperty = properties.find(p => p.id === newInvoice.property_id);
      
      if (!selectedTenant || !selectedProperty) {
        toast({
          title: "Error",
          description: "Please select both tenant and property",
          variant: "destructive",
        });
        return;
      }

      const totalAmount = newInvoice.items.reduce((sum, item) => sum + (Number(item.quantity) * Number(item.unit_price)), 0);

      // Anchor issue date to selected due date's month (or current month)
      const anchorDate = newInvoice.due_date ? new Date(newInvoice.due_date) : new Date();
      const issueMonthStartIso = new Date(Date.UTC(anchorDate.getUTCFullYear(), anchorDate.getUTCMonth(), 1)).toISOString().split('T')[0];
      const dueDateIso = newInvoice.due_date || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      // Prevent duplicate invoice for the same month (tenant+property)
      const targetYear = anchorDate.getUTCFullYear();
      const targetMonth = anchorDate.getUTCMonth();
      const duplicate = invoices.some(inv => {
        if (inv.tenantId !== newInvoice.tenant_id || inv.propertyId !== newInvoice.property_id) return false;
        const d = new Date(inv.issueDate);
        return d.getUTCFullYear() === targetYear && d.getUTCMonth() === targetMonth;
      });
      if (duplicate) {
        const propTitle = selectedProperty?.title || 'property';
        const monthName = anchorDate.toLocaleString('default', { month: 'long' });
        toast({
          title: 'Duplicate Invoice',
          description: `An invoice for ${monthName} ${targetYear} already exists for ${propTitle}.`,
          variant: 'destructive'
        });
        return;
      }

      const createInvoiceRequest = {
        propertyId: newInvoice.property_id,
        tenantId: newInvoice.tenant_id,
        issuedBy: user?.id || '',
        issueDate: issueMonthStartIso,
        dueDate: dueDateIso,
        totalAmount,
        notes: newInvoice.notes || '',
        items: newInvoice.items.map(item => ({
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unit_price
        }))
      };

      const createdInvoice = await api.invoices.create(createInvoiceRequest);
      
      // Refresh invoices list
      await fetchInvoices();

      toast({
        title: "Success",
        description: "Invoice created successfully",
      });

      setShowCreateDialog(false);
      
      setNewInvoice({
        tenant_id: '',
        property_id: '',
        unit_number: '',
        due_date: '',
        notes: '',
        is_recurring: false,
        recurring_frequency: 'monthly',
        items: [{ type: 'rent', description: 'Monthly Rent', quantity: 1, unit_price: 0 }]
      });
    } catch (error) {
      console.error('Error creating invoice:', error);
      toast({
        title: "Error",
        description: "Failed to create invoice",
        variant: "destructive",
      });
    }
  };

  const handleViewInvoice = async (invoice: Invoice) => {
    try {
      const fullInvoice = await api.invoices.getById(invoice.id);
      setSelectedInvoice(fullInvoice);
    } catch (error) {
      console.error('Failed to fetch invoice details:', error);
      // Fallback to existing invoice in case detailed fetch fails
      setSelectedInvoice(invoice);
    }
    setShowInvoiceDetails(true);
  };

  const handleSendInvoice = async (invoice: Invoice) => {
    try {
      // TODO: Implement actual send invoice API call
      toast({
        title: "Invoice Sent",
        description: `Invoice ${invoice.invoiceNumber} has been sent successfully`,
      });
      
      // For now, just update the status locally
      setInvoices(prev => prev.map(inv => 
        inv.id === invoice.id ? { ...inv, status: 'sent' } : inv
      ));
    } catch (error) {
      console.error('Error sending invoice:', error);
      toast({
        title: "Error",
        description: "Failed to send invoice",
        variant: "destructive",
      });
    }
  };

  const handleDownloadInvoice = (invoice: Invoice) => {
    toast({
      title: "Download Started",
      description: `Downloading invoice ${invoice.invoice_number}`,
    });
  };

  // Add new handlers for Pay button
  const handlePayInvoice = (invoice: Invoice) => {
    setSelectedInvoiceForPayment(invoice);
    const total = (invoice as any).totalAmount ?? (invoice as any).total_amount ?? (invoice as any).amount ?? 0;
    const paid = (invoice as any).paidAmount ?? (invoice as any).paid_amount ?? 0;
    const due = Math.max(total - paid, 0);
    setNewPayment({ invoiceId: invoice.id, amount: String(due), paymentMethod: '', notes: '' });
    setShowPayDialog(true);
  };

  const createPaymentForInvoice = async () => {
    if (!newPayment.invoiceId || !newPayment.amount || !newPayment.paymentMethod) {
      toast({ title: 'Validation Error', description: 'Please fill in all required fields', variant: 'destructive' });
      return;
    }
    try {
      setIsSubmittingPayment(true);
      const payload = {
        invoiceId: newPayment.invoiceId,
        tenantId: (selectedInvoiceForPayment as any)?.tenantId ?? (selectedInvoiceForPayment as any)?.tenant_id,
        amount: parseFloat(newPayment.amount),
        paymentDate: new Date().toISOString(),
        paymentMethod: newPayment.paymentMethod,
        notes: newPayment.notes || undefined,
      };
      await api.payments.create(payload);
      toast({ title: 'Payment Submitted', description: 'Payment has been recorded successfully' });
      setShowPayDialog(false);
      setSelectedInvoiceForPayment(null);
      setNewPayment({ invoiceId: '', amount: '', paymentMethod: '', notes: '' });
      await fetchInvoices();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to submit payment', variant: 'destructive' });
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  const addInvoiceItem = () => {
    setNewInvoice(prev => ({
      ...prev,
      items: [...prev.items, { type: 'custom', description: '', quantity: 1, unit_price: 0 }]
    }));
  };

  const updateInvoiceItem = (index: number, field: string, value: any) => {
    setNewInvoice(prev => ({
      ...prev,
      items: prev.items.map((item, i) => 
        i === index ? { ...item, [field]: value } : item
      )
    }));
  };

  const removeInvoiceItem = (index: number) => {
    setNewInvoice(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };

  const getPreviousReading = () => {
    if (!newMeterReading.property_id || !newMeterReading.tenant_id) {
      return null;
    }
    const targetTime = newMeterReading.reading_date ? new Date(newMeterReading.reading_date).getTime() : Number.POSITIVE_INFINITY;
    const filtered = meterReadings
      .filter(r => r.property_id === newMeterReading.property_id && r.tenant_id === newMeterReading.tenant_id)
      .filter(r => newMeterReading.reading_date ? new Date(r.reading_date).getTime() < targetTime : true)
      .sort((a, b) => new Date(b.reading_date).getTime() - new Date(a.reading_date).getTime());
    return filtered[0] || null;
  };

  const createInvoiceFromMeterReading = async () => {
    try {
      const selectedProperty = properties.find(p => p.id === newMeterReading.property_id);
      if (!selectedProperty) {
        toast({ title: "Error", description: "Please select property", variant: "destructive" });
        return;
      }

      const electricityCurrent = parseFloat(newMeterReading.electricity_current);
      const waterCurrent = parseFloat(newMeterReading.water_current);
      const hasValidElectric = isFinite(electricityCurrent) && electricityCurrent >= 0;
      const hasValidWater = isFinite(waterCurrent) && waterCurrent >= 0;
      if (!hasValidElectric && !hasValidWater) {
        toast({ title: "Validation Error", description: "Enter at least one valid reading", variant: "destructive" });
        return;
      }

      const readingDateStr = newMeterReading.reading_date || new Date().toISOString().split('T')[0];
      const rdDate = new Date(readingDateStr);
      const recordMonth = rdDate.toLocaleString('default', { month: 'long' });
      const recordYear = rdDate.getFullYear();
      const readingDateIso = new Date(`${readingDateStr}T00:00:00`).toISOString();

      // Warn if current reading is less than previous
      const prev = getPreviousReading();
      const electricityPrevious = prev?.electricity_current ?? null;
      const waterPrevious = prev?.water_current ?? null;
      if (hasValidElectric && electricityPrevious != null && isFinite(electricityPrevious) && electricityCurrent < electricityPrevious) {
        toast({ title: 'Invalid Reading', description: 'Electricity current reading is less than previous.', variant: 'destructive' });
        return;
      }
      if (hasValidWater && waterPrevious != null && isFinite(waterPrevious) && waterCurrent < waterPrevious) {
        toast({ title: 'Invalid Reading', description: 'Water current reading is less than previous.', variant: 'destructive' });
        return;
      }

      // Prevent duplicate month-year readings in backend
      const monthStartIso = new Date(rdDate.getFullYear(), rdDate.getMonth(), 1).toISOString();
      const monthEnd = new Date(rdDate.getFullYear(), rdDate.getMonth() + 1, 0, 23, 59, 59, 999);
      const monthEndIso = monthEnd.toISOString();
      if (hasValidElectric) {
        const existingElect = await meterReadingsApi.getMeterReadings({
          propertyId: newMeterReading.property_id,
          readingType: 'Electricity',
          fromDate: monthStartIso,
          toDate: monthEndIso,
          page: 1,
          pageSize: 1,
        });
        if ((existingElect.items || []).length > 0) {
          toast({ title: 'Duplicate Reading', description: `Electricity reading for ${recordMonth} ${recordYear} already exists.`, variant: 'destructive' });
          return;
        }
      }
      if (hasValidWater) {
        const existingWater = await meterReadingsApi.getMeterReadings({
          propertyId: newMeterReading.property_id,
          readingType: 'Water',
          fromDate: monthStartIso,
          toDate: monthEndIso,
          page: 1,
          pageSize: 1,
        });
        if ((existingWater.items || []).length > 0) {
          toast({ title: 'Duplicate Reading', description: `Water reading for ${recordMonth} ${recordYear} already exists.`, variant: 'destructive' });
          return;
        }
      }

      const payloads: any[] = [];
      if (hasValidElectric) {
        payloads.push({
          propertyId: newMeterReading.property_id,
          readingType: 0, // Electricity
          reading: electricityCurrent,
          readingDate: readingDateIso,
          unit: 'kWh',
          recordedBy: user?.id || '',
          unitNumber: newMeterReading.unit_number || undefined,
        });
      }
      if (hasValidWater) {
        payloads.push({
          propertyId: newMeterReading.property_id,
          readingType: 1, // Water
          reading: waterCurrent,
          readingDate: readingDateIso,
          unit: 'm³',
          recordedBy: user?.id || '',
          unitNumber: newMeterReading.unit_number || undefined,
        });
      }

      const created: MeterReadingDto[] = [];
      const errors: any[] = [];
      for (const dto of payloads) {
        try {
          const res = await meterReadingsApi.create(dto);
          created.push(res);
        } catch (e) {
          console.error('Failed to save meter reading', e);
          errors.push(e);
        }
      }

      const typesSaved = hasValidElectric && hasValidWater ? 'Electricity and Water' : hasValidElectric ? 'Electricity' : 'Water';
      if (created.length > 0) {
        toast({ title: "Meter Reading Saved", description: `Saved ${typesSaved} for ${recordMonth} ${recordYear} in ${selectedProperty.title || 'property'}` });
        await fetchMeterReadings();
      }
      if (errors.length > 0 && created.length === 0) {
        toast({ title: "Error", description: "Failed to save meter reading", variant: "destructive" });
        return;
      } else if (errors.length > 0) {
        toast({ title: "Partial Save", description: "Some readings failed to save. Please retry.", variant: "destructive" });
      }

      setShowMeterReadingDialog(false);
      setNewMeterReading({
        tenant_id: '',
        property_id: '',
        unit_number: '',
        month: new Date().toLocaleString('default', { month: 'long' }),
        year: new Date().getFullYear(),
        reading_date: new Date().toISOString().split('T')[0],
        electricity_current: '',
        water_current: '',
        electricity_rate: '8.50',
        water_rate: '25.50',
      });
      setMeterTypes([
        { id: 'electricity', name: 'Electricity', unit: 'kWh', rate: '8.50', current: '' },
        { id: 'water', name: 'Water', unit: 'm³', rate: '25.50', current: '' }
      ]);
    } catch (error) {
      console.error('Error saving meter reading:', error);
      toast({ title: "Error", description: "Failed to save meter reading", variant: "destructive" });
    }
  };

  const bulkCreateInvoicesForCurrentMonth = async () => {
    try {
      // Ensure latest meter readings
      await fetchMeterReadings();
      // Also ensure latest invoices to avoid duplicates
      await fetchInvoices();

      const now = new Date();
      const monthToUse = bulkMonth || now.toLocaleString('default', { month: 'long' });
      const yearToUse = bulkYear || now.getFullYear();
      const issuedBy = user?.id || '';

      const propMap = new Map<string, Property>();
      properties.forEach(p => propMap.set(p.id, p));

      const normalize = (s?: string | null) => (s || '').toString().trim().toLowerCase().replace(/\s+/g, '');

      const activeTenants = tenants.filter(t => (t.status || '').toLowerCase() === 'active');
      if (activeTenants.length === 0) {
        toast({ title: 'No Active Tenants', description: 'There are no active tenants to invoice right now.' });
        return;
      }

      // Index readings by property-month-year-unit
      const readingIndex = new Map<string, MeterReading>();
      for (const r of meterReadings) {
        readingIndex.set(`${r.property_id}|${r.month}|${r.year}|${normalize(r.unit_number)}`, r);
      }

      const missing: { name: string; property: string; unit?: string }[] = [];
      for (const t of activeTenants) {
        const prop = propMap.get(t.propertyId);
        if (!prop) continue;
        const scope = (prop.rentalScope || '').toLowerCase();
        const key = scope === 'units'
          ? `${t.propertyId}|${monthToUse}|${yearToUse}|${normalize(t.unitNumber)}`
          : `${t.propertyId}|${monthToUse}|${yearToUse}|`;
        const hasReading = readingIndex.has(key) || meterReadings.some(r => (
          r.property_id === t.propertyId && r.month === monthToUse && r.year === yearToUse &&
          (scope === 'units' ? normalize(r.unit_number) === normalize(t.unitNumber) : true)
        ));
        if (!hasReading) {
          missing.push({ name: t.name, property: prop.title || (prop as any).name || 'Property', unit: t.unitNumber || undefined });
        }
      }

      if (missing.length > 0) {
        const preview = missing.slice(0, 5).map(m => `${m.property}${m.unit ? ` - Unit ${m.unit}` : ''}`).join(', ');
        toast({
          title: 'Missing Meter Readings',
          description: `Please add readings for ${monthToUse} ${yearToUse} on: ${preview}${missing.length > 5 ? ` (+${missing.length - 5} more)` : ''}`,
          variant: 'destructive'
        });
        return;
      }

      const created: Tenant[] = [];
      const failed: { tenant: Tenant; error: any }[] = [];
      const skipped: Tenant[] = [];

      for (const t of activeTenants) {
        const prop = propMap.get(t.propertyId);
        if (!prop) continue;
        const scope = (prop.rentalScope || '').toLowerCase();
        const r = meterReadings.find(rr => rr.property_id === t.propertyId && rr.month === monthToUse && rr.year === yearToUse && (scope === 'units' ? normalize(rr.unit_number) === normalize(t.unitNumber) : true));

        const items: { description: string; quantity: number; unitPrice: number; category?: string }[] = [];
        let monthlyRent = Number((t as any).monthlyRent ?? 0);
        // Prefer rent from UsageHistory that is effective for the invoice month
        try {
          const res = await usageHistoriesApi.getUsageHistories({ tenantId: t.id, chargeType: 'Other', page: 1, pageSize: 50 });
          const rentItems = res.items || [];
          const monthIndexLocal = BULK_MONTHS.indexOf(monthToUse);
          const invoiceMonthDate = new Date(Date.UTC(yearToUse, monthIndexLocal, 1));
          const effectiveRent = rentItems
            .filter((uh: any) => (
              ((uh.description || '').toLowerCase().includes('rent') || (uh.unit || '').toLowerCase() === 'month') &&
              new Date(uh.effectiveFrom) <= invoiceMonthDate &&
              (uh.isActive ?? true)
            ))
            .sort((a: any, b: any) => new Date(b.effectiveFrom).getTime() - new Date(a.effectiveFrom).getTime())[0];
          if (effectiveRent && isFinite(Number(effectiveRent.amount))) {
            monthlyRent = Number(effectiveRent.amount);
          }
        } catch (e) {
          // ignore and fall back to tenant.monthlyRent
        }
        if (monthlyRent > 0) {
          items.push({ description: 'Monthly Rent', quantity: 1, unitPrice: monthlyRent, category: 'Rent' });
        }
        if (r) {
          const eRate = Number((prop as any).electricityPricePerUnit ?? r.electricity_rate ?? 0);
          const wRate = Number((prop as any).waterPricePerUnit ?? r.water_rate ?? 0);
          if (Number(r.electricity_consumed) > 0 && eRate > 0) {
            items.push({ description: 'Electricity', quantity: Number(r.electricity_consumed), unitPrice: eRate, category: 'Electricity' });
          }
          if (Number(r.water_consumed) > 0 && wRate > 0) {
            items.push({ description: 'Water', quantity: Number(r.water_consumed), unitPrice: wRate, category: 'Water' });
          }
        }

        const totalAmount = items.reduce((sum, it) => sum + (Number(it.quantity) * Number(it.unitPrice)), 0);
        const monthIndex = BULK_MONTHS.indexOf(monthToUse);
        const issueDate = new Date(Date.UTC(yearToUse, monthIndex, 1)).toISOString().split('T')[0];
        const dueDate = new Date(Date.UTC(yearToUse, monthIndex, 11)).toISOString().split('T')[0];

        // Prevent duplicate invoice for the same month (tenant+property)
        const duplicate = invoices.some(inv => {
          if (inv.tenantId !== t.id || inv.propertyId !== t.propertyId) return false;
          const d = new Date(inv.issueDate);
          return d.getUTCFullYear() === yearToUse && d.getUTCMonth() === monthIndex;
        });
        if (duplicate) {
          skipped.push(t);
          continue;
        }

        const payload = {
          propertyId: t.propertyId,
          tenantId: t.id,
          issuedBy,
          issueDate,
          dueDate,
          totalAmount,
          notes: `Auto-generated for ${monthToUse} ${yearToUse}${scope === 'units' ? ` — Unit ${t.unitNumber}` : ''}`,
          items
        };

        try {
          await api.invoices.create(payload);
          created.push(t);
        } catch (err) {
          console.error('Failed to create invoice', err);
          failed.push({ tenant: t, error: err });
        }
      }

      if (created.length > 0) {
        await fetchInvoices();
        toast({ title: 'Invoices Created', description: `Created ${created.length} invoice(s) for ${monthToUse} ${yearToUse}` });
      }
      if (skipped.length > 0) {
        const preview = skipped.slice(0, 3).map(s => s.name || s.id).join(', ');
        toast({ title: 'Skipped Duplicates', description: `Skipped ${skipped.length} duplicate invoice(s) for ${monthToUse} ${yearToUse}${skipped.length > 3 ? ` (e.g., ${preview})` : ''}` });
      }
      if (failed.length > 0) {
        toast({ title: 'Some Invoices Failed', description: `Failed for ${failed.length} tenant(s). Please retry.`, variant: 'destructive' });
      }
    } catch (error) {
      console.error('Bulk invoice creation error:', error);
      toast({ title: 'Error', description: 'Failed to create invoices in bulk', variant: 'destructive' });
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'paid': return 'default';
      case 'overdue': return 'destructive';
      case 'sent': return 'secondary';
      default: return 'outline';
    }
  };

  const formatInvoiceMonth = (dateStr: string) => {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleString(undefined, { month: 'short', year: 'numeric' });
  };

  const filteredInvoices = invoices.filter(invoice => {
    const matchesSearch = invoice.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (invoice.tenantName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (invoice.propertyTitle || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || invoice.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if ((userRole || '').toLowerCase() === 'tenant') {
    return (
      <DashboardLayout>
        <RoleGuard allowedRoles={['Tenant']}>
          <div className="space-y-8">
        <PageHeader 
          title="My Invoices" 
          description="View and manage your invoices"
        />

        {/* Stats Cards for Tenant */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="border-l-4 border-l-primary">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Invoices</CardTitle>
                <FileText className="h-4 w-4 text-primary" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">{filteredInvoices.length}</div>
            </CardContent>
          </Card>
          
          <Card className="border-l-4 border-l-green-500">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">Paid Invoices</CardTitle>
                <TrendingUp className="h-4 w-4 text-green-500" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">{filteredInvoices.filter(inv => inv.status === 'paid').length}</div>
            </CardContent>
          </Card>
          
          <Card className="border-l-4 border-l-orange-500">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">Pending Amount</CardTitle>
                <Clock className="h-4 w-4 text-orange-500" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">
                ₹{filteredInvoices.filter(inv => inv.status !== 'paid').reduce((sum, inv) => sum + inv.totalAmount, 0).toLocaleString()}
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="invoices">
          <TabsList>
            <TabsTrigger value="invoices">Invoices</TabsTrigger>
            <TabsTrigger value="meter-history">Meter Reading History</TabsTrigger>
          </TabsList>

          <TabsContent value="invoices" className="space-y-4">
            <div className="flex gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search invoices..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-background"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-48 bg-background">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Card className="shadow-sm">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="font-semibold">Invoice #</TableHead>
                      <TableHead className="font-semibold">Month</TableHead>
                      <TableHead className="font-semibold">Property</TableHead>
                      <TableHead className="font-semibold">Issue Date</TableHead>
                      <TableHead className="font-semibold">Due Date</TableHead>
                      <TableHead className="font-semibold">Amount</TableHead>
                      <TableHead className="font-semibold">Status</TableHead>
                      <TableHead className="font-semibold">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredInvoices.map((invoice) => (
                      <TableRow key={invoice.id} className="hover:bg-muted/30 transition-colors">
                        <TableCell className="font-medium text-primary">{invoice.invoiceNumber}</TableCell>
                        <TableCell className="font-medium">{formatInvoiceMonth(invoice.issueDate)}</TableCell>
                        <TableCell className="font-medium">{invoice.propertyTitle || '—'}</TableCell>
                        <TableCell>{new Date(invoice.issueDate).toLocaleDateString()}</TableCell>
                        <TableCell>{new Date(invoice.dueDate).toLocaleDateString()}</TableCell>
                        <TableCell className="font-semibold">₹{invoice.totalAmount.toLocaleString()}</TableCell>
                        <TableCell>
                          <Badge variant={getStatusBadgeVariant(invoice.status)} className="capitalize">
                            {invoice.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => handleViewInvoice(invoice)}
                              className="hover:bg-primary hover:text-primary-foreground"
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              View
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleDownloadInvoice(invoice)}
                              className="hover:bg-secondary hover:text-secondary-foreground"
                            >
                              <Download className="h-4 w-4 mr-1" />
                              Download
                            </Button>
                            {(userRole === 'Landlord' || userRole === 'Admin') && (
                              <Button 
                                variant="destructive" 
                                size="sm"
                                onClick={() => openConfirmDeleteInvoice(invoice)}
                                className="hover:bg-destructive/90"
                              >
                                <Trash2 className="h-4 w-4 mr-1" />
                                Delete
                              </Button>
                            )}
                            {(() => {
                              const total = (invoice as any).totalAmount ?? (invoice as any).total_amount ?? (invoice as any).amount ?? 0;
                              const paid = (invoice as any).paidAmount ?? (invoice as any).paid_amount ?? 0;
                              const due = Math.max(total - paid, 0);
                              return due > 0 ? (
                                <Button 
                                  variant="default" 
                                  size="sm"
                                  onClick={() => handlePayInvoice(invoice)}
                                  className="bg-primary hover:bg-primary/90 text-primary-foreground"
                                >
                                  <DollarSign className="h-4 w-4 mr-1" />
                                  Pay
                                </Button>
                              ) : null;
                            })()}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {filteredInvoices.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                          No invoices found
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Pay Dialog for Tenant */}
            <Dialog open={showPayDialog} onOpenChange={setShowPayDialog}>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5" />
                    Pay Invoice
                  </DialogTitle>
                </DialogHeader>
                {selectedInvoiceForPayment && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="text-sm text-muted-foreground">Invoice #</div>
                        <div className="font-medium">{selectedInvoiceForPayment.invoiceNumber}</div>
                      </div>
                      <div className="text-right">
                        {(() => {
                          const total = (selectedInvoiceForPayment as any).totalAmount ?? (selectedInvoiceForPayment as any).total_amount ?? (selectedInvoiceForPayment as any).amount ?? 0;
                          const paid = (selectedInvoiceForPayment as any).paidAmount ?? (selectedInvoiceForPayment as any).paid_amount ?? 0;
                          const due = Math.max(total - paid, 0);
                          return (
                            <div>
                              <div className="text-sm text-muted-foreground">Outstanding</div>
                              <div className="font-semibold">₹{due.toLocaleString()}</div>
                            </div>
                          );
                        })()}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="amount">Amount *</Label>
                      <Input type="number" value={newPayment.amount} onChange={(e) => setNewPayment({ ...newPayment, amount: e.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="paymentMethod">Payment Method *</Label>
                      <Select value={newPayment.paymentMethod} onValueChange={(value) => setNewPayment({ ...newPayment, paymentMethod: value })}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select payment method" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="credit_card">Credit/Debit Card</SelectItem>
                          <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                          <SelectItem value="cash">Cash</SelectItem>
                          <SelectItem value="check">Check</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="notes">Notes</Label>
                      <Textarea rows={3} value={newPayment.notes} onChange={(e) => setNewPayment({ ...newPayment, notes: e.target.value })} />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" onClick={() => setShowPayDialog(false)}>Cancel</Button>
                      <Button onClick={createPaymentForInvoice} disabled={isSubmittingPayment}>
                        {isSubmittingPayment ? 'Processing...' : 'Submit Payment'}
                      </Button>
                    </div>
                  </div>
                )}
              </DialogContent>
            </Dialog>

          <Dialog open={showInvoiceDetails} onOpenChange={setShowInvoiceDetails}>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Invoice Details
                </DialogTitle>
              </DialogHeader>
              {selectedInvoice && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm text-muted-foreground">Invoice #</div>
                      <div className="font-medium">{selectedInvoice.invoiceNumber}</div>
                    </div>
                    <div className="text-right">
                      <Badge variant={getStatusBadgeVariant(selectedInvoice.status)} className="capitalize">
                        {selectedInvoice.status}
                      </Badge>
                    </div>
                    <div>
                      <div className="text-sm text-muted-foreground">Property</div>
                      <div className="font-medium">{selectedInvoice.propertyTitle || '—'}</div>
                    </div>
                    <div>
                      <div className="text-sm text-muted-foreground">Tenant</div>
                      <div className="font-medium">{selectedInvoice.tenantName || '—'}</div>
                    </div>
                    <div>
                      <div className="text-sm text-muted-foreground">Floor Unit</div>
                      <div className="font-medium">{selectedInvoice.unitNumber || '—'}</div>
                    </div>
                    <div>
                      <div className="text-sm text-muted-foreground">Month</div>
                      <div className="font-medium">{formatInvoiceMonth(selectedInvoice.issueDate)}</div>
                    </div>
                    <div>
                      <div className="text-sm text-muted-foreground">Issue Date</div>
                      <div className="font-medium">{new Date(selectedInvoice.issueDate).toLocaleDateString()}</div>
                    </div>
                    <div>
                      <div className="text-sm text-muted-foreground">Due Date</div>
                      <div className="font-medium">{new Date(selectedInvoice.dueDate).toLocaleDateString()}</div>
                    </div>
                    <div>
                      <div className="text-sm text-muted-foreground">Issued By</div>
                      <div className="font-medium">{selectedInvoice.issuedByName || selectedInvoice.issuedBy || '—'}</div>
                    </div>
                  </div>

                  <div>
                    <div className="font-medium mb-2">Items</div>
                    <div className="rounded-md border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Description</TableHead>
                            <TableHead className="text-right">Qty</TableHead>
                            <TableHead className="text-right">Unit Price</TableHead>
                            <TableHead className="text-right">Total</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {selectedInvoice.items?.map((item) => (
                            <TableRow key={item.id}>
                              <TableCell>{item.description}</TableCell>
                              <TableCell className="text-right">{item.quantity}</TableCell>
                              <TableCell className="text-right">₹{item.unitPrice.toFixed(2)}</TableCell>
                              <TableCell className="text-right">₹{(item.quantity * item.unitPrice).toFixed(2)}</TableCell>
                            </TableRow>
                          ))}
                          {(!selectedInvoice.items || selectedInvoice.items.length === 0) && (
                            <TableRow>
                              <TableCell colSpan={4} className="text-center text-muted-foreground">No items</TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </div>

                  <div className="border-t pt-4 grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm text-muted-foreground">Total Amount</div>
                      <div className="font-semibold">₹{selectedInvoice.totalAmount.toLocaleString()}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-muted-foreground">Paid Amount</div>
                      <div className="font-semibold">₹{selectedInvoice.paidAmount.toLocaleString()}</div>
                      <div className="text-sm mt-1">Outstanding: ₹{Math.max(0, selectedInvoice.totalAmount - selectedInvoice.paidAmount).toLocaleString()}</div>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setShowInvoiceDetails(false)}>Close</Button>
                    <Button variant="secondary" onClick={() => selectedInvoice && handleDownloadInvoice(selectedInvoice)}>
                      <Download className="h-4 w-4 mr-2" /> Download
                    </Button>
                    <Button onClick={() => selectedInvoice && handleSendInvoice(selectedInvoice)}>
                      <Send className="h-4 w-4 mr-2" /> Send
                    </Button>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>

          </TabsContent>

          <TabsContent value="meter-history">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <History className="h-5 w-5" />
                  Meter Reading History
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Month</TableHead>
                      <TableHead>Property</TableHead>
                      <TableHead>Tenant</TableHead>
                      <TableHead>Floor Unit</TableHead>
                      <TableHead>Electricity (kWh)</TableHead>
                      <TableHead>Water (m³)</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {meterReadings.map((reading) => (
                      <TableRow key={reading.id}>
                        <TableCell className="font-medium">{reading.month} {reading.year}</TableCell>
                        <TableCell>{properties.find(p => p.id === reading.property_id)?.name || properties.find(p => p.id === reading.property_id)?.title || reading.property_title || '—'}</TableCell>
                        <TableCell>
                          {(function() {
                            const tDirect = tenants.find(t => t.id === reading.tenant_id);
                            if (tDirect) return tDirect.name;
                            const normalize = (s: string | null | undefined) => (s || '').toString().trim().toLowerCase().replace(/\s+/g, '');
                            const labelNorm = normalize(reading.unit_number);
                            const labelBare = normalize(reading.unit_number ? reading.unit_number.replace(/unit\s*/i, '') : '');
                            const tByUnit = tenants.find(t => t.propertyId === reading.property_id && (
                              normalize(t.unitNumber) === labelNorm ||
                              normalize(t.unitNumber) === labelBare ||
                              labelNorm.includes(normalize(t.unitNumber)) ||
                              normalize(t.unitNumber).includes(labelNorm)
                            ));
                            return tByUnit ? tByUnit.name : '—';
                          })()}
                        </TableCell>
                        <TableCell>{reading.unit_number || '—'}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Zap className="h-4 w-4 text-yellow-500" />
                            {reading.electricity_consumed} kWh 
                            <span className="text-sm text-muted-foreground">
                              (₹{(reading.electricity_consumed * reading.electricity_rate).toFixed(2)})
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Droplets className="h-4 w-4 text-blue-500" />
                            {reading.water_consumed} m³
                            <span className="text-sm text-muted-foreground">
                              (₹{(reading.water_consumed * reading.water_rate).toFixed(2)})
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button variant="ghost" size="icon" title="Delete Electricity" aria-label="Delete Electricity" onClick={() => openConfirmDelete(reading, 'Electricity')}>
                              <Zap className="h-4 w-4 text-yellow-600" />
                            </Button>
                            <Button variant="ghost" size="icon" title="Delete Water" aria-label="Delete Water" onClick={() => openConfirmDelete(reading, 'Water')}>
                              <Droplets className="h-4 w-4 text-blue-600" />
                            </Button>
                            <Button variant="ghost" size="icon" title="Delete Both" aria-label="Delete Both" onClick={() => openConfirmDelete(reading, 'Both')}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>

                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
        </div>
        </RoleGuard>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <RoleGuard allowedRoles={['Admin', 'Landlord']}>
        <div className="space-y-8">
      <PageHeader 
        title="Invoice Management" 
        description="Create and manage invoices for your properties"
        action={
          <div className="flex gap-2">
            <Dialog open={showMeterReadingDialog} onOpenChange={setShowMeterReadingDialog}>
              <DialogTrigger asChild>
                <Button variant="outline" className="shadow-sm">
                  <Zap className="h-4 w-4 mr-2" />
                  Add Meter Reading & Generate Invoice
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Add Meter Reading & Generate Invoice</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="property">Property</Label>
                      <Select value={newMeterReading.property_id} onValueChange={handleMeterPropertyChange}>
                        <SelectTrigger>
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

                    {((properties.find(p => p.id === newMeterReading.property_id)?.rentalScope || '').toLowerCase() === 'units') && (
                      <div>
                        <Label htmlFor="unit">Unit</Label>
                        <Select value={newMeterReading.unit_number} onValueChange={handleMeterUnitChange}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select unit" />
                          </SelectTrigger>
                          <SelectContent>
                            {(properties.find(p => p.id === newMeterReading.property_id)?.floors || [])
                              .flatMap((f) => f.units || [])
                              .map((u) => (
                                <SelectItem key={u.unitLabel} value={u.unitLabel}>
                                  {u.unitLabel}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    <div>
                      <Label htmlFor="tenant">Tenant</Label>
                      <Input
                        value={(function() {
                          const t = tenants.find(t => t.id === newMeterReading.tenant_id);
                          const unitText = t?.unitNumber ? ` (Unit ${t.unitNumber})` : '';
                          return t ? `${t.name}${unitText}` : '';
                        })()}
                        placeholder="Auto-selected tenant"
                        disabled
                        readOnly
                      />
                      <p className="text-xs text-muted-foreground">Tenant is auto-selected based on property/unit.</p>
                    </div>
                  </div>

                  {/* Reading Date */}
                  <div>
                    <Label htmlFor="reading_date">Reading Date</Label>
                    <Input
                      id="reading_date"
                      type="date"
                      value={newMeterReading.reading_date || ''}
                      onChange={(e) => setNewMeterReading(prev => ({ ...prev, reading_date: e.target.value }))}
                    />
                    <p className="text-xs text-muted-foreground">Previous reading is selected from history before this date.</p>
                  </div>

                  {/* Add New Meter Type */}
                  <Card className="bg-muted/30">
                    <CardHeader>
                      <CardTitle className="text-sm">Add New Meter Type</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-12 gap-3">
                        <div className="col-span-4">
                          <Label>Meter Name</Label>
                          <Input
                            placeholder="e.g., Generator"
                            value={newMeterType.name}
                            onChange={(e) => setNewMeterType(prev => ({ ...prev, name: e.target.value }))}
                          />
                        </div>
                        <div className="col-span-3">
                          <Label>Unit</Label>
                          <Input
                            placeholder="e.g., kWh"
                            value={newMeterType.unit}
                            onChange={(e) => setNewMeterType(prev => ({ ...prev, unit: e.target.value }))}
                          />
                        </div>
                        <div className="col-span-3">
                          <Label>Rate (₹)</Label>
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="Rate"
                            value={newMeterType.rate}
                            onChange={(e) => setNewMeterType(prev => ({ ...prev, rate: e.target.value }))}
                          />
                        </div>
                        <div className="col-span-2 flex items-end">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                              if (newMeterType.name && newMeterType.unit && newMeterType.rate) {
                                setMeterTypes(prev => [...prev, {
                                  id: newMeterType.name.toLowerCase().replace(/\s+/g, '_'),
                                  name: newMeterType.name,
                                  unit: newMeterType.unit,
                                  rate: newMeterType.rate,
                                  current: ''
                                }]);
                                setNewMeterType({ name: '', unit: '', rate: '' });
                                toast({
                                  title: "Meter Type Added",
                                  description: `${newMeterType.name} has been added successfully`,
                                });
                              }
                            }}
                            disabled={!newMeterType.name || !newMeterType.unit || !newMeterType.rate}
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Dynamic Meter Readings */}
                  <div className="space-y-3">
                    <Label className="text-base font-semibold">Meter Readings</Label>
                    <div className="grid grid-cols-2 gap-4">
                      {meterTypes.map((meter, index) => (
                        <Card key={meter.id} className="p-4">
                          <div className="space-y-2">
                            <div className="flex justify-between items-center mb-2">
                              <Label className="font-semibold">{meter.name}</Label>
                              {index >= 2 && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setMeterTypes(prev => prev.filter((_, i) => i !== index))}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                            <div>
                              <Label className="text-xs">Current Reading ({meter.unit})</Label>
                              <Input
                                type="number"
                                step="0.01"
                                placeholder="Enter reading"
                                value={meter.current}
                                onChange={(e) => {
                                  const value = e.target.value;
                                  const updated = [...meterTypes];
                                  updated[index].current = value;
                                  setMeterTypes(updated);
                                  if (meter.name === 'Electricity') {
                                    setNewMeterReading(prev => ({ ...prev, electricity_current: value }));
                                  } else if (meter.name === 'Water') {
                                    setNewMeterReading(prev => ({ ...prev, water_current: value }));
                                  }
                                }}
                              />
                            </div>
                            <div>
                              <Label className="text-xs">Rate (₹/{meter.unit})</Label>
                              <Input
                                type="number"
                                step="0.01"
                                value={meter.rate}
                                onChange={(e) => {
                                  const isLocked = meter.name === 'Electricity' || meter.name === 'Water';
                                  if (isLocked) return;
                                  const updated = [...meterTypes];
                                  updated[index].rate = e.target.value;
                                  setMeterTypes(updated);
                                }}
                                disabled={meter.name === 'Electricity' || meter.name === 'Water'}
                                readOnly={meter.name === 'Electricity' || meter.name === 'Water'}
                              />
                              {(meter.name === 'Electricity' || meter.name === 'Water') && (
                                <p className="text-xs text-muted-foreground">Rate is auto-filled and locked.</p>
                              )}
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setShowMeterReadingDialog(false)}>
                      Cancel
                    </Button>
                    <Button variant="secondary" onClick={createInvoiceFromMeterReading} disabled={!newMeterReading.property_id || (!newMeterReading.electricity_current && !newMeterReading.water_current)}>
                      <History className="h-4 w-4 mr-2" />
                      Save Meter Reading Only
                    </Button>
                    <Button onClick={createMeterReadingInvoice}>
                      <FileText className="h-4 w-4 mr-2" />
                      Create Invoice
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
              <DialogTrigger asChild>
                <Button className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Manual Invoice
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create Manual Invoice</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="property">Property</Label>
                      <Select value={newInvoice.property_id} onValueChange={handleManualPropertyChange}>
                        <SelectTrigger>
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

                    {((properties.find(p => p.id === newInvoice.property_id)?.rentalScope || '').toLowerCase() === 'units') && (
                      <div>
                        <Label htmlFor="unit">Unit</Label>
                        <Select value={newInvoice.unit_number} onValueChange={handleManualUnitChange}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select unit" />
                          </SelectTrigger>
                          <SelectContent>
                            {(properties.find(p => p.id === newInvoice.property_id)?.floors || [])
                              .flatMap((f) => f.units || [])
                              .map((u) => (
                                <SelectItem key={u.unitLabel} value={u.unitLabel}>
                                  {u.unitLabel}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    <div>
                      <Label htmlFor="tenant">Tenant</Label>
                      <Input
                        value={(function() {
                          const t = tenants.find(t => t.id === newInvoice.tenant_id);
                          const unitText = t?.unitNumber ? ` (Unit ${t.unitNumber})` : '';
                          const propTitle = properties.find(p => p.id === (t?.propertyId || t?.property?.id))?.title || t?.property?.title || '';
                          return t ? `${t.name}${unitText}${propTitle ? ` - ${propTitle}` : ''}` : '';
                        })()}
                        placeholder="Auto-selected tenant"
                        disabled
                        readOnly
                      />
                      <p className="text-xs text-muted-foreground">Tenant is auto-selected based on property/unit.</p>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="due_date">Due Date</Label>
                    <Input
                      type="date"
                      value={newInvoice.due_date}
                      onChange={(e) => setNewInvoice(prev => ({ ...prev, due_date: e.target.value }))}
                    />
                  </div>

                  <div>
                    <Label>Invoice Items</Label>
                    <div className="space-y-2 mt-2">
                      {newInvoice.items.map((item, index) => (
                        <div key={index} className="flex gap-2">
                          <Input
                            placeholder="Description"
                            value={item.description}
                            onChange={(e) => updateInvoiceItem(index, 'description', e.target.value)}
                            className="flex-1"
                          />
                          <Input
                            type="number"
                            placeholder="Qty"
                            value={item.quantity}
                            onChange={(e) => updateInvoiceItem(index, 'quantity', parseFloat(e.target.value))}
                            className="w-20"
                          />
                          <Input
                            type="number"
                            placeholder="Price"
                            value={item.unit_price}
                            onChange={(e) => updateInvoiceItem(index, 'unit_price', parseFloat(e.target.value))}
                            className="w-24"
                          />
                          {newInvoice.items.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => removeInvoiceItem(index)}
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addInvoiceItem}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Item
                      </Button>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="notes">Notes</Label>
                    <Textarea
                      id="notes"
                      placeholder="Additional notes..."
                      value={newInvoice.notes}
                      onChange={(e) => setNewInvoice(prev => ({ ...prev, notes: e.target.value }))}
                      rows={3}
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                      Cancel
                    </Button>
                    <Button onClick={createInvoice}>
                      Create Invoice
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            <Dialog open={showBulkInvoiceDialog} onOpenChange={setShowBulkInvoiceDialog}>
              <DialogTrigger asChild>
                <Button variant="secondary" className="shadow-sm">
                  <FileText className="h-4 w-4 mr-2" />
                  Create Invoices (Bulk)
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Create Invoices (Bulk)</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="bulk_month">Month</Label>
                      <Select value={bulkMonth} onValueChange={setBulkMonth}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select month" />
                        </SelectTrigger>
                        <SelectContent>
                          {BULK_MONTHS.map((m) => (
                            <SelectItem key={m} value={m}>{m}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="bulk_year">Year</Label>
                      <Input
                        id="bulk_year"
                        type="number"
                        value={bulkYear}
                        onChange={(e) => setBulkYear(Number(e.target.value))}
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setShowBulkInvoiceDialog(false)}>
                      Cancel
                    </Button>
                    <Button
                      onClick={async () => {
                        if (!bulkMonth || !bulkYear) {
                          toast({ title: 'Select Month/Year', description: 'Please choose month and year to continue.' });
                          return;
                        }
                        await bulkCreateInvoicesForCurrentMonth();
                        setShowBulkInvoiceDialog(false);
                      }}
                    >
                      Create Invoices
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="border-l-4 border-l-primary">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Invoices</CardTitle>
              <FileText className="h-4 w-4 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{filteredInvoices.length}</div>
          </CardContent>
        </Card>
        
        <Card className="border-l-4 border-l-green-500">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Paid</CardTitle>
              <TrendingUp className="h-4 w-4 text-green-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">₹{filteredInvoices.filter(inv => inv.status === 'paid').reduce((sum, inv) => sum + inv.totalAmount, 0).toLocaleString()}</div>
          </CardContent>
        </Card>
        
        <Card className="border-l-4 border-l-orange-500">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Pending</CardTitle>
              <Clock className="h-4 w-4 text-orange-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              ₹{filteredInvoices.filter(inv => inv.status !== 'paid').reduce((sum, inv) => sum + inv.totalAmount, 0).toLocaleString()}
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-red-500">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Overdue</CardTitle>
              <Calendar className="h-4 w-4 text-red-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{filteredInvoices.filter(inv => inv.status === 'overdue').length}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="invoices">
        <TabsList>
          <TabsTrigger value="invoices">All Invoices</TabsTrigger>
          <TabsTrigger value="meter-history">Meter Reading History</TabsTrigger>
        </TabsList>

        <TabsContent value="invoices" className="space-y-4">
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search invoices..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-48">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="sent">Sent</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="overdue">Overdue</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="font-semibold">Invoice #</TableHead>
                    <TableHead className="font-semibold">Month</TableHead>
                    <TableHead className="font-semibold">Tenant</TableHead>
                    <TableHead className="font-semibold">Property</TableHead>
                    <TableHead className="font-semibold">Issue Date</TableHead>
                    <TableHead className="font-semibold">Due Date</TableHead>
                    <TableHead className="font-semibold">Amount</TableHead>
                    <TableHead className="font-semibold">Status</TableHead>
                    <TableHead className="font-semibold">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInvoices.map((invoice) => (
                    <TableRow key={invoice.id} className="hover:bg-muted/30 transition-colors">
                      <TableCell className="font-medium text-primary">{invoice.invoiceNumber}</TableCell>
                      <TableCell>{formatInvoiceMonth(invoice.issueDate)}</TableCell>
                      <TableCell>{invoice.tenantName || '—'}</TableCell>
                      <TableCell>{invoice.propertyTitle || '—'}</TableCell>
                      <TableCell>{new Date(invoice.issueDate).toLocaleDateString()}</TableCell>
                      <TableCell>{new Date(invoice.dueDate).toLocaleDateString()}</TableCell>
                      <TableCell className="font-semibold">₹{invoice.totalAmount.toLocaleString()}</TableCell>
                      <TableCell>
                        <Badge variant={getStatusBadgeVariant(invoice.status)} className="capitalize">
                          {invoice.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => handleViewInvoice(invoice)}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            View
                          </Button>
                          {invoice.status === 'draft' && (
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleSendInvoice(invoice)}
                            >
                              <Send className="h-4 w-4 mr-1" />
                              Send
                            </Button>
                          )}
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleDownloadInvoice(invoice)}
                          >
                            <Download className="h-4 w-4 mr-1" />
                            Download
                          </Button>
                          {(userRole === 'Landlord' || userRole === 'Admin') && (
                            <Button 
                              variant="destructive" 
                              size="sm"
                              onClick={() => openConfirmDeleteInvoice(invoice)}
                            >
                              <Trash2 className="h-4 w-4 mr-1" />
                              Delete
                            </Button>
                          )}
                          {(() => {
                            const total = (invoice as any).totalAmount ?? (invoice as any).total_amount ?? (invoice as any).amount ?? 0;
                            const paid = (invoice as any).paidAmount ?? (invoice as any).paid_amount ?? 0;
                            const due = Math.max(total - paid, 0);
                            return due > 0 ? (
                              <Button 
                                variant="default" 
                                size="sm"
                                onClick={() => handlePayInvoice(invoice)}
                              >
                                <DollarSign className="h-4 w-4 mr-1" />
                                Pay
                              </Button>
                            ) : null;
                          })()}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredInvoices.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                        No invoices found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Shared Pay Dialog for Admin/Landlord */}
          <Dialog open={showPayDialog} onOpenChange={setShowPayDialog}>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5" />
                  Record Payment
                </DialogTitle>
              </DialogHeader>
              {selectedInvoiceForPayment && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm text-muted-foreground">Invoice #</div>
                      <div className="font-medium">{selectedInvoiceForPayment.invoiceNumber}</div>
                    </div>
                    <div className="text-right">
                      {(() => {
                        const total = (selectedInvoiceForPayment as any).totalAmount ?? (selectedInvoiceForPayment as any).total_amount ?? (selectedInvoiceForPayment as any).amount ?? 0;
                        const paid = (selectedInvoiceForPayment as any).paidAmount ?? (selectedInvoiceForPayment as any).paid_amount ?? 0;
                        const due = Math.max(total - paid, 0);
                        return (
                          <div>
                            <div className="text-sm text-muted-foreground">Outstanding</div>
                            <div className="font-semibold">₹{due.toLocaleString()}</div>
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="amount">Amount *</Label>
                    <Input type="number" value={newPayment.amount} onChange={(e) => setNewPayment({ ...newPayment, amount: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="paymentMethod">Payment Method *</Label>
                    <Select value={newPayment.paymentMethod} onValueChange={(value) => setNewPayment({ ...newPayment, paymentMethod: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select payment method" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="credit_card">Credit/Debit Card</SelectItem>
                        <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                        <SelectItem value="cash">Cash</SelectItem>
                        <SelectItem value="check">Check</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="notes">Notes</Label>
                    <Textarea rows={3} value={newPayment.notes} onChange={(e) => setNewPayment({ ...newPayment, notes: e.target.value })} />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setShowPayDialog(false)}>Cancel</Button>
                    <Button onClick={createPaymentForInvoice} disabled={isSubmittingPayment}>
                      {isSubmittingPayment ? 'Processing...' : 'Submit Payment'}
                    </Button>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>

        <Dialog open={showInvoiceDetails} onOpenChange={setShowInvoiceDetails}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Invoice Details
              </DialogTitle>
            </DialogHeader>
            {selectedInvoice && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-sm text-muted-foreground">Invoice #</div>
                    <div className="font-medium">{selectedInvoice.invoiceNumber}</div>
                  </div>
                  <div className="text-right">
                    <Badge variant={getStatusBadgeVariant(selectedInvoice.status)} className="capitalize">
                      {selectedInvoice.status}
                    </Badge>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Property</div>
                    <div className="font-medium">{selectedInvoice.propertyTitle || '—'}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Tenant</div>
                    <div className="font-medium">{selectedInvoice.tenantName || '—'}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Floor Unit</div>
                    <div className="font-medium">{selectedInvoice.unitNumber || '—'}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Month</div>
                    <div className="font-medium">{formatInvoiceMonth(selectedInvoice.issueDate)}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Issue Date</div>
                    <div className="font-medium">{new Date(selectedInvoice.issueDate).toLocaleDateString()}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Due Date</div>
                    <div className="font-medium">{new Date(selectedInvoice.dueDate).toLocaleDateString()}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Issued By</div>
                    <div className="font-medium">{selectedInvoice.issuedByName || selectedInvoice.issuedBy || '—'}</div>
                  </div>
                </div>

                <div>
                  <div className="font-medium mb-2">Items</div>
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Description</TableHead>
                          <TableHead className="text-right">Qty</TableHead>
                          <TableHead className="text-right">Unit Price</TableHead>
                          <TableHead className="text-right">Total</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedInvoice.items?.map((item) => (
                          <TableRow key={item.id}>
                            <TableCell>{item.description}</TableCell>
                            <TableCell className="text-right">{item.quantity}</TableCell>
                            <TableCell className="text-right">₹{item.unitPrice.toFixed(2)}</TableCell>
                            <TableCell className="text-right">₹{(item.quantity * item.unitPrice).toFixed(2)}</TableCell>
                          </TableRow>
                        ))}
                        {(!selectedInvoice.items || selectedInvoice.items.length === 0) && (
                          <TableRow>
                            <TableCell colSpan={4} className="text-center text-muted-foreground">No items</TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                <div className="border-t pt-4 grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-sm text-muted-foreground">Total Amount</div>
                    <div className="font-semibold">₹{selectedInvoice.totalAmount.toLocaleString()}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-muted-foreground">Paid Amount</div>
                    <div className="font-semibold">₹{selectedInvoice.paidAmount.toLocaleString()}</div>
                    <div className="text-sm mt-1">Outstanding: ₹{Math.max(0, selectedInvoice.totalAmount - selectedInvoice.paidAmount).toLocaleString()}</div>
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setShowInvoiceDetails(false)}>Close</Button>
                  <Button variant="secondary" onClick={() => selectedInvoice && handleDownloadInvoice(selectedInvoice)}>
                    <Download className="h-4 w-4 mr-2" /> Download
                  </Button>
                  <Button onClick={() => selectedInvoice && handleSendInvoice(selectedInvoice)}>
                    <Send className="h-4 w-4 mr-2" /> Send
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        </TabsContent>

        <TabsContent value="meter-history">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Complete Meter Reading History
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                      <TableHead>Property</TableHead>
                      <TableHead>Tenant</TableHead>
                      <TableHead>Floor Unit</TableHead>
                      <TableHead>Month</TableHead>
                      <TableHead>Electricity</TableHead>
                      <TableHead>Water</TableHead>
                      <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {meterReadings.map((reading) => {
                    const property = properties.find(p => p.id === reading.property_id);
                    const tenant = tenants.find(t => t.id === reading.tenant_id);
                    return (
                      <TableRow key={reading.id}>
                        <TableCell>{new Date(reading.reading_date).toLocaleDateString()}</TableCell>
                        <TableCell className="font-medium">{property?.name || property?.title || reading.property_title || '—'}</TableCell>
                        <TableCell>{tenant ? `${tenant.name}${tenant.unitNumber ? ` (Unit ${tenant.unitNumber})` : ''}` : '—'}</TableCell>
                        <TableCell>{reading.unit_number || '—'}</TableCell>
                        <TableCell>{reading.month} {reading.year}</TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <Zap className="h-4 w-4 text-yellow-500" />
                              <span className="font-medium">{reading.electricity_consumed} kWh</span>
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {reading.electricity_previous} → {reading.electricity_current} @ ₹{reading.electricity_rate}/kWh
                            </div>
                            <div className="text-sm font-semibold">₹{(reading.electricity_consumed * reading.electricity_rate).toFixed(2)}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <Droplets className="h-4 w-4 text-blue-500" />
                              <span className="font-medium">{reading.water_consumed} m³</span>
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {reading.water_previous} → {reading.water_current} @ ₹{reading.water_rate}/m³
                            </div>
                            <div className="text-sm font-semibold">₹{(reading.water_consumed * reading.water_rate).toFixed(2)}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button variant="ghost" size="icon" title="Delete Electricity" aria-label="Delete Electricity" onClick={() => openConfirmDelete(reading, 'Electricity')}>
                              <Zap className="h-4 w-4 text-yellow-600" />
                            </Button>
                            <Button variant="ghost" size="icon" title="Delete Water" aria-label="Delete Water" onClick={() => openConfirmDelete(reading, 'Water')}>
                              <Droplets className="h-4 w-4 text-blue-600" />
                            </Button>
                            <Button variant="ghost" size="icon" title="Delete Both" aria-label="Delete Both" onClick={() => openConfirmDelete(reading, 'Both')}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>

                      </TableRow>
                    );
                  })}
                  {meterReadings.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                        No meter readings found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={confirmDeleteInvoice.open}
        title="Delete invoice?"
        description={confirmDeleteInvoice.invoice ? `This will permanently delete invoice ${confirmDeleteInvoice.invoice.invoiceNumber}. Only invoices without payments can be deleted.` : 'This will permanently delete the selected invoice. Only invoices without payments can be deleted.'}
        confirmText={confirmDeleteInvoice.loading ? 'Deleting...' : 'Delete'}
        cancelText="Cancel"
        onConfirm={confirmDeleteInvoiceAction}
        onCancel={cancelDeleteInvoiceAction}
        loading={!!confirmDeleteInvoice.loading}
      />
      <ConfirmDialog
        open={confirmDelete.open}
        title="Delete meter reading?"
        description={confirmDelete.type === 'Both' ? 'This action cannot be undone. Both electricity and water readings will be removed.' : `This action cannot be undone. ${confirmDelete.type || ''} reading will be removed.`}
        confirmText={confirmDelete.loading ? 'Deleting...' : 'Delete'}
        cancelText="Cancel"
        onConfirm={confirmDeleteAction}
        onCancel={cancelDeleteAction}
        loading={!!confirmDelete.loading}
      />
      </div>
      </RoleGuard>
    </DashboardLayout>
  );
};

export default InvoiceManagement;
