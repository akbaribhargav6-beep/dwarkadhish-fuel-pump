import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Download, MessageCircle, Loader2, Search } from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/shared/EmptyState';
import { useCustomers, useAddCreditTransaction, useTodaysCreditEntries } from '@/api/customers';
import { useCurrentRates } from '@/api/tanks';
import { useSettings } from '@/api/settings';
import { buildReceiptPdf } from '@/lib/exporters';
import { shareOnWhatsApp, buildReceiptMessage } from '@/lib/whatsapp';
import { round2 } from '@/lib/calculations';
import { formatCurrency, formatDate, formatDateTime, todayISO } from '@/lib/utils';

export default function QuickCredit() {
  const today = todayISO();
  const [search, setSearch] = useState('');
  const { data: customers = [] } = useCustomers({ search });
  const { data: rates = [] } = useCurrentRates();
  const { data: settings } = useSettings();
  const { data: todaysEntries = [] } = useTodaysCreditEntries(today);
  const addTransaction = useAddCreditTransaction();

  const [customerId, setCustomerId] = useState('');
  const [fuelType, setFuelType] = useState('petrol');
  const [amount, setAmount] = useState('');
  const [liters, setLiters] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');

  const selectedCustomer = customers.find((c) => c.id === customerId);
  const rate = Number(rates.find((r) => r.fuel_type === fuelType)?.rate || 0);

  useEffect(() => {
    setVehicleNumber(selectedCustomer?.vehicle_number || '');
  }, [customerId]); // eslint-disable-line react-hooks/exhaustive-deps

  function onAmountChange(value) {
    setAmount(value);
    if (rate > 0 && value !== '') setLiters(String(round2(Number(value) / rate)));
    else if (value === '') setLiters('');
  }

  function onLitersChange(value) {
    setLiters(value);
    if (rate > 0 && value !== '') setAmount(String(round2(Number(value) * rate)));
    else if (value === '') setAmount('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!customerId || !amount) return toast.error('Select a customer and enter an amount or liters');
    try {
      const tx = await addTransaction.mutateAsync({
        customerId, type: 'credit', amount: Number(amount),
        liters: liters ? Number(liters) : undefined, fuelType, vehicleNumber: vehicleNumber || undefined,
      });
      toast.success(`Credit of ${formatCurrency(amount)} recorded for ${selectedCustomer.name}`);
      downloadPdf({ ...tx, customer_name: selectedCustomer.name });
      setAmount('');
      setLiters('');
    } catch (err) {
      toast.error(err.message);
    }
  }

  function downloadPdf(receipt) {
    const doc = buildReceiptPdf({
      pumpName: settings?.pump_name || 'Fuel Station',
      address: settings?.address,
      gstNumber: settings?.gst_number,
      receiptNo: receipt.receipt_no,
      date: formatDate(receipt.created_at || new Date()),
      customerName: receipt.customer_name,
      vehicleNumber: receipt.vehicle_number,
      type: receipt.type,
      amount: receipt.amount,
      balanceAfter: receipt.balance_after,
      footer: settings?.receipt_footer,
    });
    doc.save(`${receipt.receipt_no}.pdf`);
  }

  function whatsappShare(receipt) {
    const message = buildReceiptMessage({
      pumpName: settings?.pump_name || 'Fuel Station',
      receiptNo: receipt.receipt_no,
      customerName: receipt.customer_name,
      type: receipt.type,
      amount: receipt.amount,
      balanceAfter: receipt.balance_after,
      date: formatDate(receipt.created_at || new Date()),
    });
    shareOnWhatsApp(settings?.whatsapp_number, message);
  }

  const todaysTotal = todaysEntries.filter((e) => e.type === 'credit').reduce((s, e) => s + Number(e.amount), 0);

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Quick Credit Entry" description="Record a credit sale for an existing customer" />

      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Search Customer</Label>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input className="pl-8" placeholder="Name, mobile, or vehicle number" value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Customer</Label>
              <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)} required>
                <option value="">Select customer...</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} — {c.mobile}{c.vehicle_number ? ` (${c.vehicle_number})` : ''}</option>
                ))}
              </Select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Fuel Type</Label>
                <Select value={fuelType} onChange={(e) => setFuelType(e.target.value)}>
                  <option value="petrol">Petrol</option>
                  <option value="diesel">Diesel</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Amount (₹)</Label>
                <Input type="number" step="0.01" min="0.01" value={amount} onChange={(e) => onAmountChange(e.target.value)} required placeholder="0.00" />
              </div>
              <div className="space-y-1.5">
                <Label>Liters</Label>
                <Input type="number" step="0.01" min="0.01" value={liters} onChange={(e) => onLitersChange(e.target.value)} placeholder="0.00" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">Rate: {formatCurrency(rate)}/L — enter either Amount or Liters, the other fills in automatically.</p>

            <div className="space-y-1.5">
              <Label>Vehicle Number</Label>
              <Input value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value)} placeholder="e.g. MH12AB1234" />
            </div>

            <Button type="submit" className="w-full" disabled={addTransaction.isPending}>
              {addTransaction.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Record Credit & Generate Receipt
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle>Today's Entries</CardTitle>
          <Badge variant="warning">Total: {formatCurrency(todaysTotal)}</Badge>
        </CardHeader>
        <CardContent className="space-y-2">
          {todaysEntries.length === 0 && <EmptyState title="No credit entries yet today" />}
          {todaysEntries.map((tx) => (
            <div key={tx.id} className="flex items-center justify-between gap-2 rounded-lg border border-border p-2.5 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium">{tx.customer_name} <span className="text-xs font-normal text-muted-foreground">({tx.receipt_no})</span></p>
                <p className="text-xs text-muted-foreground">
                  {formatDateTime(tx.created_at)}{tx.liters ? ` · ${tx.liters} L ${tx.fuel_type || ''}` : ''}{tx.vehicle_number ? ` · ${tx.vehicle_number}` : ''}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="font-semibold">{formatCurrency(tx.amount)}</span>
                <Button variant="ghost" size="icon" onClick={() => downloadPdf(tx)}><Download className="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon" onClick={() => whatsappShare(tx)}><MessageCircle className="h-4 w-4" /></Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
