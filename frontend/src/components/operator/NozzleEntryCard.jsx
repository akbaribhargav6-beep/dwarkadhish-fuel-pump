import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { CashDenominationCounter } from './CashDenominationCounter';
import { UpiQuickButtons } from './UpiQuickButtons';
import { OilSalesPicker } from './OilSalesPicker';
import { ExpensePicker } from './ExpensePicker';
import { useOpeningMeter, useCreateDailyEntry, useDailyEntries } from '@/api/dailyEntries';
import { usePendingCreditTotal } from '@/api/customers';
import { useInventoryItems } from '@/api/inventory';
import { useLocalDraft } from '@/hooks/useLocalDraft';
import { computeDailyEntry } from '@/lib/calculations';
import { formatCurrency, formatNumber, todayISO } from '@/lib/utils';
import { Loader2, Fuel } from 'lucide-react';

const emptyDenomination = { note_500: 0, note_200: 0, note_100: 0, note_50: 0, note_20: 0, note_10: 0, note_5: 0, note_2: 0, note_1: 0 };

const STATUS_VARIANT = { pending: 'warning', approved: 'success', rejected: 'destructive' };

export function NozzleEntryCard({ nozzle, shiftId }) {
  const today = todayISO();
  const draftKey = `fse_draft_${nozzle.id}_${shiftId}_${today}`;

  const { data: opening, isLoading: loadingOpening } = useOpeningMeter(nozzle.id, nozzle.fuel_type);
  const { data: todaysEntries = [] } = useDailyEntries({ nozzleId: nozzle.id, date: today });
  const { data: pendingCredit } = usePendingCreditTotal(today);
  const { data: inventoryItems = [] } = useInventoryItems();
  const createEntry = useCreateDailyEntry();

  const [form, setForm] = useLocalDraft(draftKey, {
    closingMeter: '', testingLiters: '0', upiEntries: [],
    denomination: emptyDenomination, oilSales: [], expenses: [], remarks: '',
  });

  const latestEntry = todaysEntries.find((e) => e.shift_id === shiftId);
  const isLocked = latestEntry && latestEntry.status !== 'rejected';
  const creditAmount = pendingCredit?.total || 0;

  const upiAmount = form.upiEntries.reduce((s, e) => s + Number(e.amount || 0), 0);
  const inventoryValue = form.oilSales.reduce((sum, row) => {
    const item = inventoryItems.find((i) => i.id === row.itemId);
    return sum + (item ? Number(item.sale_rate) * Number(row.quantity || 0) : 0);
  }, 0);
  const expenseAmount = form.expenses.reduce((sum, row) => sum + Number(row.amount || 0), 0);
  const calc = computeDailyEntry({
    openingMeter: opening?.openingMeter,
    closingMeter: form.closingMeter,
    testingLiters: form.testingLiters,
    fuelRate: opening?.fuelRate,
    upiAmount,
    creditAmount,
    inventoryValue,
    expenseAmount,
    receivedCash: 0,
  });
  const fuelLabel = nozzle.fuel_type === 'diesel' ? 'Diesel Sales' : 'Petrol Sales';

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.closingMeter) return toast.error('Enter the closing meter reading');

    try {
      await createEntry.mutateAsync({
        entryDate: today,
        shiftId,
        nozzleId: nozzle.id,
        closingMeter: Number(form.closingMeter),
        testingLiters: Number(form.testingLiters || 0),
        upiAmount,
        upiBreakdown: form.upiEntries,
        denomination: form.denomination,
        oilSales: form.oilSales.filter((r) => r.itemId && r.quantity > 0).map((r) => ({ itemId: r.itemId, quantity: Number(r.quantity) })),
        expenses: form.expenses
          .filter((r) => Number(r.amount) > 0 && r.description.trim())
          .map((r) => ({ amount: Number(r.amount), description: r.description.trim() })),
        remarks: form.remarks,
      });
      toast.success(`Entry submitted for ${nozzle.nozzle_number} — pending approval`);
      clearDraft();
    } catch (err) {
      toast.error(err.message);
    }
  }

  function clearDraft() {
    setForm({ closingMeter: '', testingLiters: '0', upiEntries: [], denomination: emptyDenomination, oilSales: [], expenses: [], remarks: '' });
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
            <Fuel className="h-4.5 w-4.5 text-primary" />
          </div>
          <div>
            <CardTitle>Nozzle {nozzle.nozzle_number}</CardTitle>
            <CardDescription className="capitalize">{nozzle.fuel_type} &middot; Rate {formatCurrency(opening?.fuelRate)}</CardDescription>
          </div>
        </div>
        {latestEntry && <Badge variant={STATUS_VARIANT[latestEntry.status]} className="capitalize">{latestEntry.status}</Badge>}
      </CardHeader>

      {latestEntry?.status === 'rejected' && (
        <CardContent className="pt-0">
          <p className="rounded-md bg-destructive/10 p-2 text-xs text-destructive">Rejected: {latestEntry.rejection_reason} — edit and resubmit below.</p>
        </CardContent>
      )}

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4 pt-0">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="space-y-1">
              <Label className="text-xs">Opening Meter</Label>
              <Input value={loadingOpening ? '...' : formatNumber(opening?.openingMeter)} disabled />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Closing Meter</Label>
              <Input
                type="number" step="0.01" required disabled={isLocked}
                value={form.closingMeter}
                onChange={(e) => setForm({ ...form, closingMeter: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Testing Liter</Label>
              <Input
                type="number" step="0.01" disabled={isLocked}
                value={form.testingLiters}
                onChange={(e) => setForm({ ...form, testingLiters: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Sales Liters</Label>
              <Input value={formatNumber(calc.salesLiters)} disabled className="font-semibold" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label className="text-xs">{fuelLabel}</Label>
              <Input value={formatCurrency(calc.salesValue)} disabled className="font-semibold" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Credit Given</Label>
              <Input value={formatCurrency(creditAmount)} disabled className="font-semibold" title="Auto-filled from today's Quick Credit Entries" />
              <p className="text-[10px] text-muted-foreground">Auto-filled from Quick Credit Entry</p>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Inventory Sales</Label>
              <Input value={formatCurrency(inventoryValue)} disabled className="font-semibold" title="Oils, lubricants, coolants, and other inventory items sold this shift" />
              <p className="text-[10px] text-muted-foreground">Auto-added from Oil &amp; Lubes Sales below</p>
            </div>
          </div>

          <Separator />
          <div>
            <Label className="mb-2 block text-sm">UPI Collection</Label>
            <UpiQuickButtons entries={form.upiEntries} onChange={(v) => setForm({ ...form, upiEntries: v })} />
          </div>

          <Separator />
          <div>
            <Label className="mb-2 block text-sm">Oil & Lubes Sales</Label>
            <OilSalesPicker rows={form.oilSales} onChange={(v) => setForm({ ...form, oilSales: v })} />
          </div>

          <Separator />
          <div>
            <Label className="mb-2 block text-sm">Operator Expense</Label>
            <p className="mb-2 -mt-1 text-xs text-muted-foreground">Any cash spent during the shift — cleaning, tea, maintenance, etc. Deducted from Expected Cash.</p>
            <ExpensePicker rows={form.expenses} onChange={(v) => setForm({ ...form, expenses: v })} />
          </div>

          <Separator />
          <div className="space-y-2 rounded-lg border border-dashed border-border p-3">
            <Label className="text-sm">Expected Cash Breakdown</Label>
            <div className="grid grid-cols-2 gap-y-1 text-sm sm:grid-cols-5 sm:gap-x-2">
              <span className="text-muted-foreground">{fuelLabel}</span>
              <span className="text-right font-medium sm:text-left">{formatCurrency(calc.salesValue)}</span>
              <span className="text-muted-foreground">+ Inventory Sales</span>
              <span className="text-right font-medium sm:text-left">{formatCurrency(inventoryValue)}</span>
              <span className="text-muted-foreground">- UPI</span>
              <span className="text-right font-medium sm:text-left">{formatCurrency(upiAmount)}</span>
              <span className="text-muted-foreground">- Credit Given</span>
              <span className="text-right font-medium sm:text-left">{formatCurrency(creditAmount)}</span>
              <span className="text-muted-foreground">- Expenses</span>
              <span className="text-right font-medium sm:text-left">{formatCurrency(expenseAmount)}</span>
              <span className="font-semibold">= Expected Cash</span>
              <span className="text-right font-semibold text-primary sm:text-left">{formatCurrency(calc.cashAmount)}</span>
            </div>
          </div>

          <Separator />
          <div>
            <Label className="mb-2 block text-sm">Cash Denomination Counter</Label>
            <CashDenominationCounter
              value={form.denomination}
              onChange={(v) => setForm({ ...form, denomination: v })}
              expectedCash={calc.cashAmount}
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Remarks (optional)</Label>
            <Textarea rows={2} value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} disabled={isLocked} />
          </div>
        </CardContent>
        <CardFooter>
          <Button type="submit" disabled={isLocked || createEntry.isPending} className="w-full sm:w-auto">
            {createEntry.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isLocked ? `Submitted (${latestEntry.status})` : 'Submit Shift Entry'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
