import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable } from '@/components/shared/DataTable';
import { Select } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { useReport, REPORT_TYPE_LABELS } from '@/api/reports';
import { useShifts } from '@/api/shifts';
import { useNozzles } from '@/api/nozzles';
import { useUsers } from '@/api/users';
import { useCustomers } from '@/api/customers';
import { todayISO } from '@/lib/utils';

const NEEDS_CUSTOMER = ['customer-ledger'];
const DATE_RANGE_TYPES = ['daily', 'shift', 'nozzle', 'fuel-sales', 'cash', 'upi', 'credit', 'difference', 'testing', 'operator-performance', 'monthly', 'yearly', 'attendance', 'salary', 'expenses'];
const NOZZLE_FILTER_TYPES = ['daily', 'shift', 'nozzle', 'fuel-sales', 'cash', 'upi', 'difference', 'testing', 'operator-performance'];
const OPERATOR_ONLY_TYPES = ['expenses'];

function titleCase(key) {
  return key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function Reports() {
  const [type, setType] = useState('daily');
  const [from, setFrom] = useState(todayISO().slice(0, 8) + '01');
  const [to, setTo] = useState(todayISO());
  const [shiftId, setShiftId] = useState('');
  const [operatorId, setOperatorId] = useState('');
  const [nozzleId, setNozzleId] = useState('');
  const [fuelType, setFuelType] = useState('');
  const [customerId, setCustomerId] = useState('');

  const { data: shifts = [] } = useShifts();
  const { data: nozzles = [] } = useNozzles();
  const { data: operators = [] } = useUsers({ role: 'operator' });
  const { data: customers = [] } = useCustomers({});

  const filters = useMemo(() => ({
    from: DATE_RANGE_TYPES.includes(type) ? from : undefined,
    to: DATE_RANGE_TYPES.includes(type) ? to : undefined,
    shiftId: shiftId || undefined,
    operatorId: operatorId || undefined,
    nozzleId: nozzleId || undefined,
    fuelType: fuelType || undefined,
    customerId: customerId || undefined,
  }), [type, from, to, shiftId, operatorId, nozzleId, fuelType, customerId]);

  const enabled = !NEEDS_CUSTOMER.includes(type) || !!customerId;
  const { data = [], isLoading } = useReport(type, filters, enabled);

  const columns = useMemo(() => {
    if (!data.length) return [];
    return Object.keys(data[0]).map((key) => ({ key, header: titleCase(key) }));
  }, [data]);

  return (
    <div>
      <PageHeader title="Reports" description="Every report you need — filter, export, and print" />

      <Card className="mb-4">
        <CardContent className="flex flex-wrap items-end gap-3 pt-6">
          <div className="space-y-1">
            <Label className="text-xs">Report Type</Label>
            <Select value={type} onChange={(e) => setType(e.target.value)} className="w-56">
              {Object.entries(REPORT_TYPE_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </Select>
          </div>

          {DATE_RANGE_TYPES.includes(type) && (
            <>
              <div className="space-y-1"><Label className="text-xs">From</Label><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
              <div className="space-y-1"><Label className="text-xs">To</Label><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
            </>
          )}

          {NOZZLE_FILTER_TYPES.includes(type) && (
            <>
              <div className="space-y-1">
                <Label className="text-xs">Shift</Label>
                <Select value={shiftId} onChange={(e) => setShiftId(e.target.value)} className="w-36">
                  <option value="">All</option>
                  {shifts.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Operator</Label>
                <Select value={operatorId} onChange={(e) => setOperatorId(e.target.value)} className="w-40">
                  <option value="">All</option>
                  {operators.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Nozzle</Label>
                <Select value={nozzleId} onChange={(e) => setNozzleId(e.target.value)} className="w-32">
                  <option value="">All</option>
                  {nozzles.map((n) => <option key={n.id} value={n.id}>{n.nozzle_number}</option>)}
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Fuel Type</Label>
                <Select value={fuelType} onChange={(e) => setFuelType(e.target.value)} className="w-32">
                  <option value="">All</option>
                  <option value="petrol">Petrol</option>
                  <option value="diesel">Diesel</option>
                </Select>
              </div>
            </>
          )}

          {OPERATOR_ONLY_TYPES.includes(type) && (
            <div className="space-y-1">
              <Label className="text-xs">Operator</Label>
              <Select value={operatorId} onChange={(e) => setOperatorId(e.target.value)} className="w-40">
                <option value="">All</option>
                {operators.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </Select>
            </div>
          )}

          {NEEDS_CUSTOMER.includes(type) && (
            <div className="space-y-1">
              <Label className="text-xs">Customer</Label>
              <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="w-56">
                <option value="">Select customer...</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.customer_code})</option>)}
              </Select>
            </div>
          )}
        </CardContent>
      </Card>

      <DataTable
        columns={columns}
        data={data}
        loading={isLoading}
        exportName={type}
        title={REPORT_TYPE_LABELS[type]}
        emptyLabel={enabled ? 'No data for the selected filters' : 'Select a customer to view this report'}
      />
    </div>
  );
}
