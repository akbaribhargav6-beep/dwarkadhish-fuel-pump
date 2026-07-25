import { useState } from 'react';
import { toast } from 'sonner';
import { Check, X, Eye } from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable } from '@/components/shared/DataTable';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog';
import { useDailyEntries, useApproveDailyEntry, useRejectDailyEntry } from '@/api/dailyEntries';
import { formatCurrency, formatNumber, formatDate } from '@/lib/utils';

const STATUS_VARIANT = { pending: 'warning', approved: 'success', rejected: 'destructive' };

export default function DailyEntryApproval() {
  const [status, setStatus] = useState('pending');
  const { data = [], isLoading } = useDailyEntries({ status: status || undefined });
  const approve = useApproveDailyEntry();
  const reject = useRejectDailyEntry();

  const [rejectTarget, setRejectTarget] = useState(null);
  const [reason, setReason] = useState('');
  const [viewTarget, setViewTarget] = useState(null);

  async function handleApprove(id) {
    try {
      await approve.mutateAsync(id);
      toast.success('Entry approved');
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleReject() {
    if (!reason.trim()) return toast.error('Rejection reason is required');
    try {
      await reject.mutateAsync({ id: rejectTarget.id, reason });
      toast.success('Entry rejected');
      setRejectTarget(null);
      setReason('');
    } catch (err) {
      toast.error(err.message);
    }
  }

  const columns = [
    { key: 'entry_date', header: 'Date', render: (r) => formatDate(r.entry_date) },
    { key: 'shift_name', header: 'Shift' },
    { key: 'nozzle_number', header: 'Nozzle' },
    { key: 'operator_name', header: 'Operator' },
    { key: 'sales_liters', header: 'Liters', render: (r) => formatNumber(r.sales_liters) },
    { key: 'sales_value', header: 'Sales', render: (r) => formatCurrency(r.sales_value) },
    { key: 'difference', header: 'Diff', render: (r) => <span className={Number(r.difference) !== 0 ? 'text-destructive' : ''}>{formatCurrency(r.difference)}</span> },
    { key: 'status', header: 'Status', render: (r) => <Badge variant={STATUS_VARIANT[r.status]} className="capitalize">{r.status}</Badge> },
    {
      key: '__actions', header: 'Actions', render: (r) => (
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" onClick={() => setViewTarget(r)}><Eye className="h-4 w-4" /></Button>
          {r.status === 'pending' && (
            <>
              <Button variant="ghost" size="icon" onClick={() => handleApprove(r.id)}><Check className="h-4 w-4 text-success" /></Button>
              <Button variant="ghost" size="icon" onClick={() => setRejectTarget(r)}><X className="h-4 w-4 text-destructive" /></Button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Daily Entry Approval"
        description="Review shift sales sheets submitted by operators"
        actions={
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-40">
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="">All</option>
          </Select>
        }
      />

      <DataTable columns={columns} data={data} loading={isLoading} exportName="daily-entries" title="Daily Entries" emptyLabel="No entries found" />

      <Dialog open={!!rejectTarget} onOpenChange={(o) => !o && setRejectTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Reject Entry</DialogTitle>
            <DialogDescription>This will return the entry to {rejectTarget?.operator_name} for correction.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label>Reason</Label>
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} placeholder="Explain what needs to be corrected..." />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectTarget(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleReject} disabled={reject.isPending}>Reject Entry</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewTarget} onOpenChange={(o) => !o && setViewTarget(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Entry Details</DialogTitle></DialogHeader>
          {viewTarget && (
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <Detail label="Date" value={formatDate(viewTarget.entry_date)} />
              <Detail label="Shift" value={viewTarget.shift_name} />
              <Detail label="Nozzle" value={viewTarget.nozzle_number} />
              <Detail label="Operator" value={viewTarget.operator_name} />
              <Detail label="Opening Meter" value={formatNumber(viewTarget.opening_meter)} />
              <Detail label="Closing Meter" value={formatNumber(viewTarget.closing_meter)} />
              <Detail label="Testing Liters" value={formatNumber(viewTarget.testing_liters)} />
              <Detail label="Fuel Rate" value={formatCurrency(viewTarget.fuel_rate)} />
              <Detail label="Sales Liters" value={formatNumber(viewTarget.sales_liters)} />
              <Detail label="Fuel Sales Value" value={formatCurrency(viewTarget.sales_value)} />
              <Detail label="Inventory Sales" value={formatCurrency(viewTarget.inventory_value)} />
              <Detail label="UPI" value={formatCurrency(viewTarget.upi_amount)} />
              <Detail label="Credit" value={formatCurrency(viewTarget.credit_amount)} />
              <Detail label="Expenses" value={formatCurrency(viewTarget.expense_amount)} />
              <Detail label="Expected Cash" value={formatCurrency(viewTarget.cash_amount)} />
              <Detail label="Received Cash" value={formatCurrency(viewTarget.received_cash)} />
              <Detail label="Difference" value={formatCurrency(viewTarget.difference)} />
              {viewTarget.remarks && <Detail label="Remarks" value={viewTarget.remarks} full />}
              {viewTarget.rejection_reason && <Detail label="Rejection Reason" value={viewTarget.rejection_reason} full />}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Detail({ label, value, full }) {
  return (
    <div className={full ? 'col-span-2' : ''}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-medium">{value}</p>
    </div>
  );
}
