import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/utils';
import { Plus, Trash2 } from 'lucide-react';

const COMMON_REASONS = ['Cleaning', 'Tea', 'Maintenance', 'Miscellaneous'];

export function ExpensePicker({ rows, onChange }) {
  function addRow() {
    onChange([...rows, { amount: '', description: '' }]);
  }
  function updateRow(idx, patch) {
    onChange(rows.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  }
  function removeRow(idx) {
    onChange(rows.filter((_, i) => i !== idx));
  }

  const total = rows.reduce((sum, r) => sum + Number(r.amount || 0), 0);

  return (
    <div className="space-y-2">
      {rows.map((row, idx) => (
        <div key={idx} className="flex flex-wrap items-center gap-2">
          <Input
            type="number" min="0.01" step="0.01" placeholder="Amount" className="w-28"
            value={row.amount}
            onChange={(e) => updateRow(idx, { amount: e.target.value })}
          />
          <Input
            list="expense-reasons" placeholder="Description (e.g. Tea, Cleaning...)" className="min-w-[180px] flex-1"
            value={row.description}
            onChange={(e) => updateRow(idx, { description: e.target.value })}
          />
          <Button type="button" variant="ghost" size="icon" onClick={() => removeRow(idx)}>
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      ))}
      <datalist id="expense-reasons">
        {COMMON_REASONS.map((r) => <option key={r} value={r} />)}
      </datalist>
      <Button type="button" variant="outline" size="sm" onClick={addRow}>
        <Plus className="mr-1 h-3.5 w-3.5" /> Add Expense
      </Button>
      {rows.length > 0 && <p className="text-xs text-muted-foreground">Expense Total: <strong className="text-foreground">{formatCurrency(total)}</strong></p>}
    </div>
  );
}
