import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatCurrency } from '@/lib/utils';
import { X } from 'lucide-react';

const QUICK_AMOUNTS = [100, 200, 500, 1000];

export function UpiQuickButtons({ entries, onChange }) {
  const [custom, setCustom] = useState('');
  const total = entries.reduce((sum, e) => sum + Number(e.amount || 0), 0);

  function addEntry(amount) {
    if (!amount || Number(amount) <= 0) return;
    onChange([...entries, { amount: Number(amount), note: '' }]);
    setCustom('');
  }

  function removeEntry(idx) {
    onChange(entries.filter((_, i) => i !== idx));
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {QUICK_AMOUNTS.map((amt) => (
          <Button key={amt} type="button" variant="outline" size="sm" onClick={() => addEntry(amt)}>
            + ₹{amt}
          </Button>
        ))}
        <div className="flex items-center gap-1">
          <Input
            type="number"
            placeholder="Custom"
            className="h-8 w-24"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
          />
          <Button type="button" variant="outline" size="sm" onClick={() => addEntry(custom)}>Add</Button>
        </div>
      </div>
      {entries.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {entries.map((e, i) => (
            <span key={i} className="flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs">
              {formatCurrency(e.amount)}
              <button type="button" onClick={() => removeEntry(i)}><X className="h-3 w-3" /></button>
            </span>
          ))}
        </div>
      )}
      <p className="text-xs text-muted-foreground">UPI Total: <strong className="text-foreground">{formatCurrency(total)}</strong></p>
    </div>
  );
}
