import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { denominationTotal } from '@/lib/calculations';
import { formatCurrency } from '@/lib/utils';

const NOTES = [500, 200, 100, 50, 20, 10, 5, 2, 1];

export function CashDenominationCounter({ value, onChange, expectedCash }) {
  const total = denominationTotal(value);
  const diff = Math.round((total - expectedCash) * 100) / 100;

  function setNote(note, count) {
    onChange({ ...value, [`note_${note}`]: Math.max(0, Number(count) || 0) });
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {NOTES.map((note) => (
          <div key={note} className="space-y-1">
            <Label className="text-xs text-muted-foreground">₹{note}</Label>
            <Input
              type="number"
              min="0"
              inputMode="numeric"
              value={value[`note_${note}`] || ''}
              onChange={(e) => setNote(note, e.target.value)}
              placeholder="0"
            />
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted p-3 text-sm">
        <span>Counted Total: <strong>{formatCurrency(total)}</strong></span>
        <span>Expected Cash: <strong>{formatCurrency(expectedCash)}</strong></span>
        <span className={diff === 0 ? 'font-semibold text-success' : 'font-semibold text-destructive'}>
          {diff === 0 ? 'Perfect Match' : `Difference: ${formatCurrency(diff)}`}
        </span>
      </div>
    </div>
  );
}
