import { Select } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useInventoryItems } from '@/api/inventory';
import { formatCurrency } from '@/lib/utils';
import { Plus, Trash2 } from 'lucide-react';

export function OilSalesPicker({ rows, onChange }) {
  const { data: items = [] } = useInventoryItems();

  function addRow() {
    onChange([...rows, { itemId: '', quantity: 1 }]);
  }
  function updateRow(idx, patch) {
    onChange(rows.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  }
  function removeRow(idx) {
    onChange(rows.filter((_, i) => i !== idx));
  }

  const total = rows.reduce((sum, r) => {
    const item = items.find((i) => i.id === r.itemId);
    return sum + (item ? Number(item.sale_rate) * Number(r.quantity || 0) : 0);
  }, 0);

  return (
    <div className="space-y-2">
      {rows.map((row, idx) => {
        const item = items.find((i) => i.id === row.itemId);
        const amount = item ? Number(item.sale_rate) * Number(row.quantity || 0) : 0;
        return (
          <div key={idx} className="flex flex-wrap items-center gap-2">
            <Select className="max-w-[220px]" value={row.itemId} onChange={(e) => updateRow(idx, { itemId: e.target.value })}>
              <option value="">Select product...</option>
              {items.map((i) => (
                <option key={i.id} value={i.id}>{i.name} ({formatCurrency(i.sale_rate)})</option>
              ))}
            </Select>
            <Input
              type="number" min="1" className="w-20" value={row.quantity}
              onChange={(e) => updateRow(idx, { quantity: e.target.value })}
            />
            <span className="w-24 text-sm text-muted-foreground">{formatCurrency(amount)}</span>
            <Button type="button" variant="ghost" size="icon" onClick={() => removeRow(idx)}>
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        );
      })}
      <Button type="button" variant="outline" size="sm" onClick={addRow}>
        <Plus className="mr-1 h-3.5 w-3.5" /> Add Product
      </Button>
      {rows.length > 0 && <p className="text-xs text-muted-foreground">Oil/Lube Total: <strong className="text-foreground">{formatCurrency(total)}</strong></p>}
    </div>
  );
}
