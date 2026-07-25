import { useState } from 'react';
import { toast } from 'sonner';
import { Pencil, Trash2, IndianRupee, Fuel, Wallet, Smartphone, Receipt } from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatCard } from '@/components/shared/StatCard';
import { DataTable } from '@/components/shared/DataTable';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useDayBook } from '@/api/dayBook';
import { useExpenses, useUpdateExpense, useDeleteExpense } from '@/api/expenses';
import { formatCurrency, formatNumber, formatDateTime, todayISO } from '@/lib/utils';

const shiftColumns = [
  { key: 'shift_name', header: 'Shift' },
  { key: 'petrol_liters', header: 'Petrol (L)', render: (r) => formatNumber(r.petrol_liters) },
  { key: 'diesel_liters', header: 'Diesel (L)', render: (r) => formatNumber(r.diesel_liters) },
  { key: 'total_sales', header: 'Sales', render: (r) => formatCurrency(r.total_sales) },
  { key: 'total_cash', header: 'Cash', render: (r) => formatCurrency(r.total_cash) },
  { key: 'total_upi', header: 'UPI', render: (r) => formatCurrency(r.total_upi) },
  { key: 'total_credit', header: 'Credit', render: (r) => formatCurrency(r.total_credit) },
  { key: 'total_expenses', header: 'Expenses', render: (r) => formatCurrency(r.total_expenses) },
  { key: 'total_difference', header: 'Difference', render: (r) => formatCurrency(r.total_difference) },
];

const operatorColumns = [
  { key: 'operator_name', header: 'Operator' },
  { key: 'entries_count', header: 'Entries' },
  { key: 'total_liters', header: 'Liters', render: (r) => formatNumber(r.total_liters) },
  { key: 'total_sales', header: 'Sales', render: (r) => formatCurrency(r.total_sales) },
  { key: 'total_cash', header: 'Cash', render: (r) => formatCurrency(r.total_cash) },
  { key: 'total_upi', header: 'UPI', render: (r) => formatCurrency(r.total_upi) },
  { key: 'total_credit', header: 'Credit', render: (r) => formatCurrency(r.total_credit) },
  { key: 'total_expenses', header: 'Expenses', render: (r) => formatCurrency(r.total_expenses) },
  { key: 'total_difference', header: 'Difference', render: (r) => formatCurrency(r.total_difference) },
];

const nozzleColumns = [
  { key: 'nozzle_number', header: 'Nozzle' },
  { key: 'fuel_type', header: 'Fuel' },
  { key: 'total_liters', header: 'Liters', render: (r) => formatNumber(r.total_liters) },
  { key: 'total_testing', header: 'Testing', render: (r) => formatNumber(r.total_testing) },
  { key: 'total_sales', header: 'Sales', render: (r) => formatCurrency(r.total_sales) },
];

export default function DayBook() {
  const [date, setDate] = useState(todayISO());
  const { data, isLoading } = useDayBook(date);
  const s = data?.summary || {};

  return (
    <div>
      <PageHeader
        title="Day Book (24 Hour Hisab)"
        description="Auto-calculated totals across all approved entries for the day"
        actions={<Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-40" />}
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Total Sales" value={isLoading ? '...' : formatCurrency(s.total_sales)} icon={IndianRupee} />
        <StatCard label="Petrol (L)" value={isLoading ? '...' : formatNumber(s.total_petrol_liters)} icon={Fuel} />
        <StatCard label="Diesel (L)" value={isLoading ? '...' : formatNumber(s.total_diesel_liters)} icon={Fuel} />
        <StatCard label="Testing (L)" value={isLoading ? '...' : formatNumber(s.total_testing)} icon={Fuel} />
        <StatCard label="Cash" value={isLoading ? '...' : formatCurrency(s.total_cash)} icon={Wallet} tone="success" />
        <StatCard label="UPI" value={isLoading ? '...' : formatCurrency(s.total_upi)} icon={Smartphone} />
        <StatCard label="Credit" value={isLoading ? '...' : formatCurrency(s.total_credit)} icon={Wallet} tone="warning" />
        <StatCard label="Expenses" value={isLoading ? '...' : formatCurrency(s.total_expenses)} icon={Receipt} tone="destructive" />
      </div>

      <div className="mt-6 space-y-6">
        <Card>
          <CardHeader><CardTitle>Shift-wise Breakdown</CardTitle></CardHeader>
          <CardContent><DataTable columns={shiftColumns} data={data?.shiftWise || []} loading={isLoading} searchable={false} exportName={`day-book-shift-${date}`} title="Day Book — Shift-wise" /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Operator-wise Breakdown</CardTitle></CardHeader>
          <CardContent><DataTable columns={operatorColumns} data={data?.operatorWise || []} loading={isLoading} exportName={`day-book-operator-${date}`} title="Day Book — Operator-wise" /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Nozzle-wise Breakdown</CardTitle></CardHeader>
          <CardContent><DataTable columns={nozzleColumns} data={data?.nozzleWise || []} loading={isLoading} exportName={`day-book-nozzle-${date}`} title="Day Book — Nozzle-wise" /></CardContent>
        </Card>
        <ExpensesSection date={date} />
      </div>
    </div>
  );
}

function ExpensesSection({ date }) {
  const { data: expenses = [], isLoading } = useExpenses({ from: date, to: date });
  const updateExpense = useUpdateExpense();
  const deleteExpense = useDeleteExpense();

  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({ amount: '', description: '' });
  const [deleteTarget, setDeleteTarget] = useState(null);

  function openEdit(exp) {
    setEditTarget(exp);
    setEditForm({ amount: exp.amount, description: exp.description });
  }

  async function handleEditSave(e) {
    e.preventDefault();
    try {
      await updateExpense.mutateAsync({ id: editTarget.id, amount: Number(editForm.amount), description: editForm.description });
      toast.success('Expense updated — cash reconciliation recalculated');
      setEditTarget(null);
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleDelete() {
    try {
      await deleteExpense.mutateAsync(deleteTarget.id);
      toast.success('Expense deleted — cash reconciliation recalculated');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.message);
    }
  }

  const columns = [
    { key: 'created_at', header: 'Date & Time', render: (r) => formatDateTime(r.created_at) },
    { key: 'operator_name', header: 'Operator' },
    { key: 'shift_name', header: 'Shift' },
    { key: 'nozzle_number', header: 'Nozzle' },
    { key: 'description', header: 'Description' },
    { key: 'amount', header: 'Amount', render: (r) => formatCurrency(r.amount) },
    {
      key: '__actions', header: 'Actions', render: (r) => (
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" onClick={() => openEdit(r)}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(r)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
        </div>
      ),
    },
  ];

  return (
    <Card>
      <CardHeader><CardTitle>Shift Expenses</CardTitle></CardHeader>
      <CardContent>
        <DataTable columns={columns} data={expenses} loading={isLoading} exportName={`shift-expenses-${date}`} title="Shift Expenses" emptyLabel="No expenses recorded for this date" />
      </CardContent>

      <Dialog open={!!editTarget} onOpenChange={(o) => !o && setEditTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Edit Expense</DialogTitle></DialogHeader>
          <form onSubmit={handleEditSave} className="space-y-3">
            <div className="space-y-1"><Label>Amount</Label><Input type="number" step="0.01" required value={editForm.amount} onChange={(e) => setEditForm({ ...editForm, amount: e.target.value })} /></div>
            <div className="space-y-1"><Label>Description</Label><Input required value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} /></div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditTarget(null)}>Cancel</Button>
              <Button type="submit" disabled={updateExpense.isPending}>Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete this expense?"
        description={deleteTarget ? `${formatCurrency(deleteTarget.amount)} — ${deleteTarget.description}` : ''}
        onConfirm={handleDelete} loading={deleteExpense.isPending}
      />
    </Card>
  );
}
