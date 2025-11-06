import React, { useEffect, useState } from 'react';
import RoleGuard from '@/components/RoleGuard';
import PageHeader from '@/components/PageHeader';
import { api, type Invoice, type Tenant } from '@/services/api';
import { usageHistoriesApi, type UsageHistory } from '@/services/usageHistories';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/hooks/use-toast';
import { FileText, TrendingUp, Clock, Search, Filter, Eye, Download, DollarSign, History, Zap, Droplets } from 'lucide-react';
import { CheckCircle } from 'lucide-react';

const MyInvoice: React.FC = () => {
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [meterReadings, setMeterReadings] = useState<UsageHistory[]>([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [showInvoiceDetails, setShowInvoiceDetails] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  const [showPayDialog, setShowPayDialog] = useState(false);
  const [selectedInvoiceForPayment, setSelectedInvoiceForPayment] = useState<Invoice | null>(null);
  const [newPayment, setNewPayment] = useState<{ invoiceId: string; amount: string; paymentMethod: string; notes: string }>({ invoiceId: '', amount: '', paymentMethod: '', notes: '' });
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);

  useEffect(() => {
    const init = async () => {
      try {
        const me = await api.tenants.getMe();
        setTenant(me);
        const resp = await api.invoices.getMyInvoices(1, 100);
        setInvoices(resp.invoices);
        try {
          const uh = await usageHistoriesApi.getByTenant(me.id, 1, 100);
          setMeterReadings(uh.items || []);
        } catch (e) {
          // optional; ignore failures
        }
      } catch (error) {
        console.error('Failed to load tenant invoices', error);
        toast({ title: 'Error', description: 'Could not load invoices', variant: 'destructive' });
      }
    };
    init();
  }, []);

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'paid': return 'default';
      case 'overdue': return 'destructive';
      case 'sent': return 'secondary';
      case 'acknowledged': return 'default';
      default: return 'outline';
    }
  };

  const formatInvoiceMonth = (dateStr: string) => {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleString(undefined, { month: 'short', year: 'numeric' });
  };

  const filteredInvoices = invoices.filter((invoice) => {
    const matchesSearch = (invoice.invoiceNumber || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (invoice.propertyTitle || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || invoice.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleViewInvoice = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setShowInvoiceDetails(true);
  };

  const handleDownloadInvoice = (invoice: Invoice) => {
    toast({ title: 'Download Started', description: `Downloading invoice ${invoice.invoiceNumber}` });
  };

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
      // refresh invoices
      if (tenant) {
        const resp = await api.invoices.getMyInvoices(1, 100);
        setInvoices(resp.invoices);
      }
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to submit payment', variant: 'destructive' });
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  return (
    <RoleGuard allowedRoles={['Tenant']}> 
      <div className="space-y-8">
        <PageHeader title="My Invoices" description="View and manage your invoices" />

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
                ₹{filteredInvoices.filter(inv => inv.status !== 'paid').reduce((sum, inv) => sum + (inv.totalAmount || 0), 0).toLocaleString()}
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
                  <SelectItem value="acknowledged">Acknowledged</SelectItem>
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
                        <TableCell className="font-semibold">₹{(invoice.totalAmount || 0).toLocaleString()}</TableCell>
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
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={async () => {
                                try {
                                  await api.invoices.update(invoice.id, { status: 'acknowledged' });
                                  toast({ title: 'Acknowledged', description: `Invoice ${invoice.invoiceNumber} acknowledged` });
                                  const refreshed = await api.invoices.getMyInvoices(1, 100);
                                  setInvoices(refreshed.invoices);
                                } catch (e: any) {
                                  toast({ title: 'Action failed', description: e?.message ?? 'Unable to acknowledge invoice', variant: 'destructive' });
                                }
                              }}
                              className="hover:bg-primary/10"
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Acknowledge
                            </Button>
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

            {/* Acknowledge replaces Pay; payment dialog removed per spec */}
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
                      <TableHead>Electricity (kWh)</TableHead>
                      <TableHead>Water (m³)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {meterReadings.map((reading) => (
                      <TableRow key={reading.id}>
                        <TableCell className="font-medium">{new Date(reading.usageDate).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</TableCell>
                        <TableCell>{reading.propertyTitle || '—'}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Zap className="h-4 w-4 text-yellow-500" />
                            {(reading.quantity ?? 0).toLocaleString()} {reading.unit || ''}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Droplets className="h-4 w-4 text-blue-500" />
                            {/* Water data may not be present in generic usage history; show placeholder */}
                            —
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {meterReadings.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                          No meter history found
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </RoleGuard>
  );
};

export default MyInvoice;