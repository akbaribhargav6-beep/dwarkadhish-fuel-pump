import { useState } from 'react';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/shared/DataTable';
import { useCurrentRates, useRateHistory, useSetRate } from '@/api/tanks';
import { formatCurrency, formatDateTime } from '@/lib/utils';

const rateHistoryColumns = [
  { key: 'fuel_type', header: 'Fuel', render: (r) => <span className="capitalize">{r.fuel_type}</span> },
  { key: 'rate', header: 'Rate', render: (r) => formatCurrency(r.rate) },
  { key: 'effective_from', header: 'Effective From', render: (r) => formatDateTime(r.effective_from) },
  { key: 'created_by_name', header: 'Updated By' },
];

/** Shared by Admin/Manager's Tank Management and an Operator's Fuel Rates page. */
export function RateManagementPanel({ canChangeRate, deniedMessage }) {
  const { data: currentRates = [] } = useCurrentRates();
  const { data: rateHistory = [] } = useRateHistory();
  const setRate = useSetRate();
  const [rateForm, setRateForm] = useState({ fuelType: 'petrol', rate: '' });

  async function handleSetRate(e) {
    e.preventDefault();
    try {
      await setRate.mutateAsync({ fuelType: rateForm.fuelType, rate: Number(rateForm.rate) });
      toast.success('Rate updated');
      setRateForm({ ...rateForm, rate: '' });
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="space-y-4">
      {canChangeRate ? (
        <Card>
          <CardContent className="pt-6">
            <form onSubmit={handleSetRate} className="flex flex-wrap items-end gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Fuel Type</Label>
                <Select value={rateForm.fuelType} onChange={(e) => setRateForm({ ...rateForm, fuelType: e.target.value })} className="w-32">
                  <option value="petrol">Petrol</option>
                  <option value="diesel">Diesel</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">New Rate (₹/L)</Label>
                <Input type="number" step="0.01" required value={rateForm.rate} onChange={(e) => setRateForm({ ...rateForm, rate: e.target.value })} className="w-32" />
              </div>
              <Button type="submit" disabled={setRate.isPending}>Update Rate</Button>
              <div className="ml-auto flex gap-4 text-sm">
                {currentRates.map((r) => (
                  <span key={r.fuel_type} className="capitalize">{r.fuel_type}: <strong>{formatCurrency(r.rate)}</strong></span>
                ))}
              </div>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-6">
            <p className="text-sm text-muted-foreground">{deniedMessage}</p>
            <div className="flex gap-4 text-sm">
              {currentRates.map((r) => (
                <span key={r.fuel_type} className="capitalize">{r.fuel_type}: <strong>{formatCurrency(r.rate)}</strong></span>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
      <DataTable columns={rateHistoryColumns} data={rateHistory} exportName="rate-history" title="Fuel Rate History" />
    </div>
  );
}
