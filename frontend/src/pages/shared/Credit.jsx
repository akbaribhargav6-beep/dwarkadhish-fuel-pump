import { useState } from 'react';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, BookOpen, Download, MessageCircle, Loader2 } from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable } from '@/components/shared/DataTable';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import {
  useCustomers, useCreateCustomer, useUpdateCustomer, useDeleteCustomer,
  useCustomerLedger, useAddCreditTransaction, useOutstandingReport,
} from '@/api/customers';
import { useSettings } from '@/api/settings';
import { buildReceiptPdf, buildLedgerPdf, pdfToFile } from '@/lib/exporters';
import { shareOnWhatsApp, buildReceiptMessage, buildLedgerMessage, shareFile } from '@/lib/whatsapp';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils';

const emptyCustomer = { name: '', mobile: '', vehicleNumber: '', address: '', creditLimit: '' };

export default function Credit() {
  const { data: customers = [], isLoading } = useCustomers({});
  const { data: outstanding = [] } = useOutstandingReport();
  const { data: settings } = useSettings();

  const createCustomer = useCreateCustomer();
  const updateCustomer = useUpdateCustomer();
  const deleteCustomer = useDeleteCustomer();
  const addTransaction = useAddCreditTransaction();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyCustomer);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [ledgerCustomer, setLedgerCustomer] = useState(null);

  function openCreate() {
    setEditing(null);
    setForm(emptyCustomer);
    setFormOpen(true);
  }
  function openEdit(c) {
    setEditing(c);
    setForm({ name: c.name, mobile: c.mobile, vehicleNumber: c.vehicle_number || '', address: c.address || '', creditLimit: c.credit_limit });
    setFormOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    try {
      if (editing) {
        await updateCustomer.mutateAsync({ id: editing.id, ...form, creditLimit: Number(form.creditLimit || 0) });
        toast.success('Customer updated');
      } else {
        await createCustomer.mutateAsync({ ...form, creditLimit: Number(form.creditLimit || 0) });
        toast.success('Customer added');
      }
      setFormOpen(false);
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleDelete() {
    try {
      await deleteCustomer.mutateAsync(deleteTarget.id);
      toast.success('Customer deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.message);
    }
  }

  const customerColumns = [
    { key: 'customer_code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'mobile', header: 'Mobile' },
    { key: 'vehicle_number', header: 'Vehicle' },
    { key: 'credit_limit', header: 'Credit Limit', render: (r) => formatCurrency(r.credit_limit) },
    {
      key: 'outstanding_balance', header: 'Outstanding',
      render: (r) => <span className={Number(r.outstanding_balance) > 0 ? 'font-semibold text-warning' : ''}>{formatCurrency(r.outstanding_balance)}</span>,
    },
    {
      key: '__actions', header: 'Actions', render: (r) => (
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" onClick={() => setLedgerCustomer(r)}><BookOpen className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" onClick={() => openEdit(r)}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(r)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
        </div>
      ),
    },
  ];

  const outstandingColumns = [
    { key: 'customer_code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'mobile', header: 'Mobile' },
    { key: 'credit_limit', header: 'Limit', render: (r) => formatCurrency(r.credit_limit) },
    { key: 'outstanding_balance', header: 'Outstanding', render: (r) => <strong className="text-warning">{formatCurrency(r.outstanding_balance)}</strong> },
  ];

  return (
    <div>
      <PageHeader
        title="Credit Management (Udhaar Khata)"
        description="Customer master, ledgers, and outstanding balances"
        actions={<Button onClick={openCreate}><Plus className="mr-1 h-4 w-4" /> Add Customer</Button>}
      />

      <Tabs defaultValue="customers">
        <TabsList>
          <TabsTrigger value="customers">Customers</TabsTrigger>
          <TabsTrigger value="outstanding">Outstanding Report</TabsTrigger>
        </TabsList>
        <TabsContent value="customers">
          <DataTable columns={customerColumns} data={customers} loading={isLoading} exportName="customers" title="Customers" />
        </TabsContent>
        <TabsContent value="outstanding">
          <DataTable columns={outstandingColumns} data={outstanding} exportName="outstanding-credit" title="Outstanding Credit Report" />
        </TabsContent>
      </Tabs>

      {/* Add/Edit Customer */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? 'Edit Customer' : 'Add Customer'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="space-y-1"><Label>Name</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="space-y-1"><Label>Mobile</Label><Input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} /></div>
            <div className="space-y-1"><Label>Vehicle Number</Label><Input value={form.vehicleNumber} onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })} /></div>
            <div className="space-y-1"><Label>Address</Label><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
            <div className="space-y-1"><Label>Credit Limit</Label><Input type="number" value={form.creditLimit} onChange={(e) => setForm({ ...form, creditLimit: e.target.value })} /></div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createCustomer.isPending || updateCustomer.isPending}>Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.name}?`}
        description="This will permanently remove the customer and cannot be undone."
        onConfirm={handleDelete}
        loading={deleteCustomer.isPending}
      />

      {ledgerCustomer && (
        <LedgerDialog customer={ledgerCustomer} onClose={() => setLedgerCustomer(null)} settings={settings} addTransaction={addTransaction} />
      )}
    </div>
  );
}

function LedgerDialog({ customer, onClose, settings, addTransaction }) {
  const { data: ledger = [], isLoading } = useCustomerLedger(customer.id);
  const [type, setType] = useState('credit');
  const [amount, setAmount] = useState('');
  const [sharing, setSharing] = useState(false);

  async function handleAdd(e) {
    e.preventDefault();
    try {
      await addTransaction.mutateAsync({ customerId: customer.id, type, amount: Number(amount) });
      toast.success('Transaction recorded');
      setAmount('');
    } catch (err) {
      toast.error(err.message);
    }
  }

  function buildStatement() {
    return buildLedgerPdf({
      pumpName: settings?.pump_name || 'Fuel Station', address: settings?.address, gstNumber: settings?.gst_number,
      footer: settings?.receipt_footer, customer, transactions: ledger, generatedAt: formatDateTime(new Date()),
    });
  }

  function downloadLedgerPdf() {
    if (ledger.length === 0) return toast.error('No transactions to include yet');
    buildStatement().save(`${customer.customer_code}-ledger.pdf`);
  }

  async function shareLedgerOnWhatsApp() {
    if (ledger.length === 0) return toast.error('No transactions to share yet');
    if (!customer.mobile) return toast.error('This customer has no mobile number on file');

    const filename = `${customer.customer_code}-ledger.pdf`;
    const message = buildLedgerMessage({
      pumpName: settings?.pump_name || 'Fuel Station', customerName: customer.name,
      outstandingBalance: customer.outstanding_balance, date: formatDate(new Date()),
    });

    setSharing(true);
    try {
      const file = pdfToFile(buildStatement(), filename);
      const shared = await shareFile(file, { title: `${customer.name} — Ledger Statement`, text: message });
      if (shared) {
        toast.success('Share sheet opened — pick WhatsApp to send the PDF');
        return;
      }
    } catch (err) {
      if (err.name === 'AbortError') return; // user cancelled the share sheet
    } finally {
      setSharing(false);
    }
    // This browser can't hand a file to the share sheet — download it and open the chat instead.
    buildStatement().save(filename);
    shareOnWhatsApp(customer.mobile, message);
    toast.info('PDF downloaded — attach it in the WhatsApp chat that just opened');
  }

  function downloadReceipt(tx) {
    const doc = buildReceiptPdf({
      pumpName: settings?.pump_name || 'Fuel Station', address: settings?.address, gstNumber: settings?.gst_number,
      receiptNo: tx.receipt_no, date: formatDate(tx.created_at), customerName: customer.name, vehicleNumber: customer.vehicle_number,
      type: tx.type, amount: tx.amount, balanceAfter: tx.balance_after, footer: settings?.receipt_footer,
    });
    doc.save(`${tx.receipt_no}.pdf`);
  }

  function whatsappReceipt(tx) {
    shareOnWhatsApp(settings?.whatsapp_number, buildReceiptMessage({
      pumpName: settings?.pump_name || 'Fuel Station', receiptNo: tx.receipt_no, customerName: customer.name,
      type: tx.type, amount: tx.amount, balanceAfter: tx.balance_after, date: formatDate(tx.created_at),
    }));
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{customer.name} &middot; Ledger</DialogTitle>
        </DialogHeader>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted p-3 text-sm">
          <div className="flex flex-wrap gap-4">
            <span>Credit Limit: <strong>{formatCurrency(customer.credit_limit)}</strong></span>
            <span>Outstanding: <strong className="text-warning">{formatCurrency(customer.outstanding_balance)}</strong></span>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={downloadLedgerPdf} disabled={isLoading}>
              <Download className="mr-1 h-3.5 w-3.5" /> Download Ledger PDF
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={shareLedgerOnWhatsApp} disabled={isLoading || sharing}>
              {sharing ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <MessageCircle className="mr-1 h-3.5 w-3.5" />}
              Share on WhatsApp
            </Button>
          </div>
        </div>

        <form onSubmit={handleAdd} className="flex flex-wrap items-end gap-2 rounded-lg border border-border p-3">
          <div className="space-y-1">
            <Label className="text-xs">Type</Label>
            <select className="h-9 rounded-md border border-input bg-background px-2 text-sm" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="credit">Credit Given</option>
              <option value="payment">Payment Received</option>
            </select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Amount</Label>
            <Input type="number" className="w-32" value={amount} onChange={(e) => setAmount(e.target.value)} required />
          </div>
          <Button type="submit" size="sm" disabled={addTransaction.isPending}>Add Entry</Button>
        </form>

        <div className="max-h-80 space-y-2 overflow-y-auto">
          {isLoading && <p className="text-sm text-muted-foreground">Loading...</p>}
          {ledger.map((tx) => (
            <div key={tx.id} className="flex items-center justify-between rounded-lg border border-border p-2.5 text-sm">
              <div>
                <div className="font-medium">{tx.receipt_no} <Badge variant={tx.type === 'credit' ? 'warning' : 'success'} className="ml-1">{tx.type}</Badge></div>
                <p className="text-xs text-muted-foreground">{formatDateTime(tx.created_at)} &middot; Balance: {formatCurrency(tx.balance_after)}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold">{formatCurrency(tx.amount)}</span>
                <Button variant="ghost" size="icon" onClick={() => downloadReceipt(tx)}><Download className="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon" onClick={() => whatsappReceipt(tx)}><MessageCircle className="h-4 w-4" /></Button>
              </div>
            </div>
          ))}
          {!isLoading && ledger.length === 0 && <p className="text-sm text-muted-foreground">No transactions yet.</p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
