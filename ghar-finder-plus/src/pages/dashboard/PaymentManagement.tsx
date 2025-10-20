import React, { useState, useEffect } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import RoleGuard from '@/components/RoleGuard';
import PageHeader from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { DollarSign, CreditCard, Banknote, Receipt, Search, Plus, Eye, TrendingUp, Calendar, Clock, CheckCircle, XCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import api, { Payment as ApiPayment, Invoice, CreatePaymentRequest } from '@/services/api';

// Using API Payment type from services/api

const PaymentManagement = () => {
  const { user, userRole: role } = useAuth();
  const userRole = role || 'tenant';
  const { toast } = useToast();
  const [payments, setPayments] = useState<ApiPayment[]>([]);
  const [unpaidInvoices, setUnpaidInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newPayment, setNewPayment] = useState({
    invoiceId: '',
    amount: '',
    paymentMethod: '',
    notes: ''
  });
  const [showReceiptDialog, setShowReceiptDialog] = useState(false);
  const [selectedPaymentForReceipt, setSelectedPaymentForReceipt] = useState<ApiPayment | null>(null);
const [invoiceMonthById, setInvoiceMonthById] = useState<Record<string, string>>({});
const formatInvoiceMonth = (dateStr: string) => {
  const d = new Date(dateStr);
  return d.toLocaleString('default', { month: 'long' }) + ' ' + d.getFullYear();
};

  // Mock data fetching
  useEffect(() => {
    fetchPayments();
    if (userRole === 'tenant') {
      fetchUnpaidInvoices();
    }
  }, [userRole]);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const res = await api.payments.getAll({ page: 1, pageSize: 50 });
      setPayments(res.payments);
      await prefetchInvoiceMonths(res.payments);
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to load payments', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const fetchUnpaidInvoices = async () => {
    try {
      const res = await api.invoices.getAll({ page: 1, pageSize: 50 });
      const outstanding = res.invoices
        .filter(inv => {
          const total = inv.totalAmount ?? inv.total_amount ?? inv.amount ?? 0;
          const paid = inv.paidAmount ?? inv.paid_amount ?? 0;
          return total > paid;
        })
        .map(inv => {
          const total = inv.totalAmount ?? inv.total_amount ?? inv.amount ?? 0;
          const paid = inv.paidAmount ?? inv.paid_amount ?? 0;
          const amountDue = Math.max(total - paid, 0);
          return { ...inv, amount: amountDue };
        });
      setUnpaidInvoices(outstanding);
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to load invoices', variant: 'destructive' });
    }
  };

  const prefetchInvoiceMonths = async (paymentsList: ApiPayment[]) => {
  try {
    const ids = Array.from(new Set(paymentsList.map(p => p.invoiceId)));
    if (ids.length === 0) return;

    let invoices: Invoice[] = [];
    const roleLower = (userRole || '').toLowerCase();
    if (roleLower === 'tenant') {
      const me = await api.tenants.getMe();
      const res = await api.invoices.getByTenant(me.id, { pageSize: 500 });
      invoices = res.invoices;
    } else {
      const res = await api.invoices.getAll({ page: 1, pageSize: 500 });
      invoices = res.invoices;
    }

    const map: Record<string, string> = {};
    for (const inv of invoices) {
      if (ids.includes(inv.id)) {
        map[inv.id] = formatInvoiceMonth(inv.issueDate);
      }
    }
    setInvoiceMonthById(map);
  } catch (e) {
    // ignore failures
  }
};

const createPayment = async () => {
    if (!newPayment.invoiceId || !newPayment.amount || !newPayment.paymentMethod) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      const selectedInvoice = unpaidInvoices.find(i => i.id === newPayment.invoiceId);
      if (!selectedInvoice) {
        toast({ title: "Invoice Not Found", description: "Please re-select the invoice", variant: "destructive" });
        setLoading(false);
        return;
      }

      const payload: CreatePaymentRequest = {
        invoiceId: selectedInvoice.id,
        tenantId: selectedInvoice.tenantId,
        amount: parseFloat(newPayment.amount),
        paymentDate: new Date().toISOString(),
        paymentMethod: newPayment.paymentMethod,
        notes: newPayment.notes || undefined,
      };

      const payment = await api.payments.create(payload);
      setPayments(prev => [payment, ...prev]);
      setIsDialogOpen(false);
      setNewPayment({ invoiceId: '', amount: '', paymentMethod: '', notes: '' });
      toast({ title: "Payment Submitted", description: "Your payment has been submitted successfully" });
    } catch (error) {
      toast({ title: "Error", description: "Failed to submit payment", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'completed': return 'default';
      case 'pending': return 'secondary';
      case 'failed': return 'destructive';
      default: return 'outline';
    }
  };

  const getPaymentMethodIcon = (method: string) => {
    switch (method) {
      case 'credit_card': return <CreditCard className="h-4 w-4" />;
      case 'bank_transfer': return <Banknote className="h-4 w-4" />;
      case 'cash': return <DollarSign className="h-4 w-4" />;
      case 'check': return <Receipt className="h-4 w-4" />;
      default: return <DollarSign className="h-4 w-4" />;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="h-4 w-4" />;
      case 'pending': return <Clock className="h-4 w-4" />;
      case 'failed': return <XCircle className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const [selectedInvoiceForReceipt, setSelectedInvoiceForReceipt] = useState<Invoice | null>(null);

  const handleViewReceipt = async (payment: ApiPayment) => {
    try {
      setSelectedPaymentForReceipt(payment);
      const invoice = await api.invoices.getById(payment.invoiceId);
      setSelectedInvoiceForReceipt(invoice);
    } catch (error) {
      setSelectedInvoiceForReceipt(null);
    } finally {
      setShowReceiptDialog(true);
    }
  };

  const filteredPayments = payments.filter(payment => {
    const matchesSearch = (payment.tenantName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (payment.propertyTitle || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (payment.invoiceNumber || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || payment.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Summary calculations
  const totalPayments = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const pendingPayments = payments.filter(p => p.status === 'pending').length;
  const completedPayments = payments.filter(p => p.status === 'completed').length;
  const monthlyPayments = payments.filter(p => {
    const paymentDate = new Date(p.paymentDate);
    const currentMonth = new Date().getMonth();
    return paymentDate.getMonth() === currentMonth && p.status === 'completed';
  }).reduce((sum, payment) => sum + payment.amount, 0);

  return (
    <DashboardLayout>
      <RoleGuard allowedRoles={['Admin', 'Landlord', 'Tenant']}>
        <div className="space-y-6">
        <PageHeader 
          title="Payment Management" 
          description="Track and manage all payments efficiently"
          action={
            userRole === 'tenant' ? (
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-2 bg-gradient-accent hover:bg-gradient-accent/90 shadow-feature">
                    <Plus className="h-4 w-4" />
                    Make Payment
                  </Button>
                </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle className="text-xl font-semibold flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-primary" />
                    Make Payment
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="invoice">Select Invoice *</Label>
                    <Select value={newPayment.invoiceId} onValueChange={(value) => setNewPayment({...newPayment, invoiceId: value})}>
                      <SelectTrigger className="border-primary/20 focus:border-primary">
                        <SelectValue placeholder="Select invoice to pay" />
                      </SelectTrigger>
                      <SelectContent>
                        {unpaidInvoices.map((invoice) => (
                          <SelectItem key={invoice.id} value={invoice.id}>
                            {invoice.id} - ₹{invoice.amount.toLocaleString('en-IN')} due
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="amount">Amount *</Label>
                    <Input
                      type="number"
                      placeholder="Enter amount"
                      value={newPayment.amount}
                      onChange={(e) => setNewPayment({...newPayment, amount: e.target.value})}
                      className="border-primary/20 focus:border-primary"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="paymentMethod">Payment Method *</Label>
        <Select value={newPayment.paymentMethod} onValueChange={(value) => setNewPayment({...newPayment, paymentMethod: value})}>
                      <SelectTrigger className="border-primary/20 focus:border-primary">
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
                    <Textarea
                      placeholder="Additional notes..."
                      value={newPayment.notes}
                      onChange={(e) => setNewPayment({...newPayment, notes: e.target.value})}
                      className="border-primary/20 focus:border-primary"
                      rows={3}
                    />
                  </div>

                  <div className="flex justify-end gap-3">
                    <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button 
                      onClick={createPayment} 
                      disabled={loading}
                      className="gap-2 bg-gradient-accent hover:bg-gradient-accent/90"
                    >
                      {loading ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          Processing...
                        </>
                      ) : (
                        <>
                          <DollarSign className="h-4 w-4" />
                          Submit Payment
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          ) : null
          }
        />

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="bg-gradient-card shadow-card border-0">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Payments</CardTitle>
              <div className="p-2 bg-primary/10 rounded-lg">
                <DollarSign className="h-4 w-4 text-primary" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">₹{totalPayments.toLocaleString('en-IN')}</div>
              <p className="text-xs text-muted-foreground">All time payments</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-card shadow-card border-0">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Successful Payments</CardTitle>
              <div className="p-2 bg-accent/10 rounded-lg">
                <CheckCircle className="h-4 w-4 text-accent" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-accent">{completedPayments}</div>
              <p className="text-xs text-muted-foreground">Completed transactions</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-card shadow-card border-0">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Payments</CardTitle>
              <div className="p-2 bg-secondary rounded-lg">
                <Clock className="h-4 w-4 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{pendingPayments}</div>
              <p className="text-xs text-muted-foreground">Awaiting processing</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-card shadow-card border-0">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">This Month</CardTitle>
              <div className="p-2 bg-primary/10 rounded-lg">
                <Calendar className="h-4 w-4 text-primary" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">₹{monthlyPayments.toLocaleString('en-IN')}</div>
              <p className="text-xs text-muted-foreground">Monthly total</p>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filters */}
        <Card className="p-4 bg-gradient-card shadow-card border-0">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search payments by tenant, property, or invoice..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 border-primary/20 focus:border-primary"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-48 border-primary/20 focus:border-primary">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </Card>

        {/* Payments Table */}
        <Card className="bg-gradient-card shadow-elegant border-0">
          <CardHeader className="border-b bg-muted/50">
            <CardTitle className="text-xl font-semibold flex items-center gap-2">
              <Receipt className="h-5 w-5 text-primary" />
              Payment History
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="border-b bg-muted/30">
                  <TableHead className="font-semibold">Invoice ID</TableHead>
                  <TableHead className="font-semibold">Invoice Month</TableHead>
                  {userRole !== 'tenant' && <TableHead className="font-semibold">Tenant</TableHead>}
                  <TableHead className="font-semibold">Property</TableHead>
                  <TableHead className="font-semibold">Amount</TableHead>
                  <TableHead className="font-semibold">Method</TableHead>
                  <TableHead className="font-semibold">Date</TableHead>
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
                        Loading payments...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filteredPayments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                      <div className="flex flex-col items-center gap-2">
                        <Receipt className="h-12 w-12 text-muted-foreground/50" />
                        <p className="text-lg font-medium">No payments found</p>
                        <p className="text-sm">Try adjusting your search criteria</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPayments.map((payment) => (
                    <TableRow key={payment.id} className="hover:bg-muted/30 transition-colors">
                      <TableCell className="font-medium text-primary">{payment.invoiceNumber}</TableCell>
                      <TableCell>{invoiceMonthById[payment.invoiceId] || '—'}</TableCell>
                      {userRole !== 'tenant' && <TableCell className="font-medium">{payment.tenantName}</TableCell>}
                      <TableCell>{payment.propertyTitle}</TableCell>
                      <TableCell className="font-semibold text-lg">₹{payment.amount.toLocaleString('en-IN')}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getPaymentMethodIcon(payment.paymentMethod)}
                          <span className="capitalize">{payment.paymentMethod.replace('_', ' ')}</span>
                        </div>
                      </TableCell>
                      <TableCell>{new Date(payment.paymentDate).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Badge variant={getStatusBadgeVariant(payment.status)} className="flex items-center gap-1 w-fit">
                          {getStatusIcon(payment.status)}
                          <span className="capitalize">{payment.status}</span>
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" className="gap-1" onClick={() => handleViewReceipt(payment)}>
                            <Eye className="h-4 w-4" />
                            Receipt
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

        <Dialog open={showReceiptDialog} onOpenChange={setShowReceiptDialog}>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Receipt className="h-5 w-5" />
                Payment Receipt
              </DialogTitle>
            </DialogHeader>
            {selectedPaymentForReceipt && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-sm text-muted-foreground">Invoice #</div>
                    <div className="font-medium">{selectedPaymentForReceipt.invoiceNumber}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-muted-foreground">Amount</div>
                    <div className="font-semibold">₹{selectedPaymentForReceipt.amount.toLocaleString('en-IN')}</div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-sm text-muted-foreground">Tenant</div>
                    <div className="font-medium">{selectedPaymentForReceipt.tenantName ?? '—'}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-muted-foreground">Property</div>
                    <div className="font-medium">{selectedPaymentForReceipt.propertyTitle ?? '—'}</div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-sm text-muted-foreground">Payment Date</div>
                    <div className="font-medium">{new Date(selectedPaymentForReceipt.paymentDate).toLocaleString()}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-muted-foreground">Method</div>
                    <div className="font-medium capitalize">{selectedPaymentForReceipt.paymentMethod.replace('_', ' ')}</div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-sm text-muted-foreground">Transaction ID</div>
                    <div className="font-mono">{selectedPaymentForReceipt.transactionId ?? 'N/A'}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-muted-foreground">Status</div>
                    <div className="font-medium capitalize">{selectedPaymentForReceipt.status}</div>
                  </div>
                </div>
                {selectedPaymentForReceipt.notes && (
                  <div className="space-y-2">
                    <div className="text-sm text-muted-foreground">Notes</div>
                    <div className="text-sm whitespace-pre-wrap">{selectedPaymentForReceipt.notes}</div>
                  </div>
                )}

                {selectedInvoiceForReceipt && (
                  <div className="space-y-3 border-t pt-4">
                    <div className="text-sm font-semibold">Invoice Summary</div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="text-sm text-muted-foreground">Invoice Month</div>
                        <div className="font-medium">{formatInvoiceMonth(selectedInvoiceForReceipt.issueDate)}</div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">Issue Date</div>
                        <div className="font-medium">{new Date(selectedInvoiceForReceipt.issueDate).toLocaleDateString()}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm text-muted-foreground">Due Date</div>
                        <div className="font-medium">{new Date(selectedInvoiceForReceipt.dueDate).toLocaleDateString()}</div>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <div className="text-sm text-muted-foreground">Total Amount</div>
                        <div className="font-semibold">₹{(selectedInvoiceForReceipt.totalAmount ?? 0).toLocaleString('en-IN')}</div>
                      </div>
                      <div className="text-center">
                        <div className="text-sm text-muted-foreground">Paid</div>
                        <div className="font-semibold">₹{(selectedInvoiceForReceipt.paidAmount ?? 0).toLocaleString('en-IN')}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm text-muted-foreground">Due</div>
                        <div className="font-semibold">₹{Math.max((selectedInvoiceForReceipt.totalAmount ?? 0) - (selectedInvoiceForReceipt.paidAmount ?? 0), 0).toLocaleString('en-IN')}</div>
                      </div>
                    </div>

                    {selectedInvoiceForReceipt.items?.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-sm font-semibold">Line Items</div>
                        <div className="space-y-2">
                          {selectedInvoiceForReceipt.items.map(item => (
                            <div key={item.id} className="flex items-center justify-between text-sm">
                              <div>
                                <div className="font-medium">{item.description}</div>
                                <div className="text-muted-foreground">{item.quantity} × ₹{item.unitPrice.toLocaleString('en-IN')} {item.category ? `• ${item.category}` : ''}</div>
                              </div>
                              <div className="font-semibold">₹{item.totalPrice.toLocaleString('en-IN')}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setShowReceiptDialog(false)}>Close</Button>
                  <Button onClick={() => window.print()}>Print</Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
      </RoleGuard>
    </DashboardLayout>
  );
};

export default PaymentManagement;