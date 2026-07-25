import { useState } from 'react';
import { toast } from 'sonner';
import { Download, MessageCircle, Printer, IndianRupee, Fuel, Wallet, Smartphone, Receipt, Boxes } from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatCard } from '@/components/shared/StatCard';
import { DataTable } from '@/components/shared/DataTable';
import { Card, CardContent } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useConsolidatedSummary, useReport } from '@/api/reports';
import { useShifts } from '@/api/shifts';
import { useNozzles } from '@/api/nozzles';
import { useUsers } from '@/api/users';
import { useSettings } from '@/api/settings';
import { buildConsolidatedReportPdf, pdfToFile } from '@/lib/exporters';
import { shareFile, shareOnWhatsApp, buildConsolidatedReportMessage } from '@/lib/whatsapp';
import { formatCurrency, formatNumber, formatDate, formatDateTime, todayISO } from '@/lib/utils';

const detailColumns = [
  { key: 'entry_date', header: 'Date', render: (r) => formatDate(r.entry_date) },
  { key: 'shift_name', header: 'Shift' },
  { key: 'nozzle_number', header: 'Nozzle' },
  { key: 'fuel_type', header: 'Fuel', render: (r) => <span className="capitalize">{r.fuel_type}</span> },
  { key: 'operator_name', header: 'Operator' },
  { key: 'opening_meter', header: 'Opening', render: (r) => formatNumber(r.opening_meter) },
  { key: 'closing_meter', header: 'Closing', render: (r) => formatNumber(r.closing_meter) },
  { key: 'testing_liters', header: 'Testing', render: (r) => formatNumber(r.testing_liters) },
  { key: 'sales_liters', header: 'Liters', render: (r) => formatNumber(r.sales_liters) },
  { key: 'sales_value', header: 'Fuel Sales', render: (r) => formatCurrency(r.sales_value) },
  { key: 'inventory_value', header: 'Inventory Sales', render: (r) => formatCurrency(r.inventory_value) },
  { key: 'upi_amount', header: 'UPI', render: (r) => formatCurrency(r.upi_amount) },
  { key: 'credit_amount', header: 'Credit', render: (r) => formatCurrency(r.credit_amount) },
  { key: 'expense_amount', header: 'Expenses', render: (r) => formatCurrency(r.expense_amount) },
  { key: 'cash_amount', header: 'Expected Cash', render: (r) => formatCurrency(r.cash_amount) },
  { key: 'received_cash', header: 'Received Cash', render: (r) => formatCurrency(r.received_cash) },
  { key: 'difference', header: 'Difference', render: (r) => <span className={Number(r.difference) !== 0 ? 'text-destructive' : ''}>{formatCurrency(r.difference)}</span> },
  { key: 'status', header: 'Status', render: (r) => <span className="capitalize">{r.status}</span> },
];

export default function ConsolidatedReport() {
  const today = todayISO();
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [operatorId, setOperatorId] = useState('');
  const [nozzleId, setNozzleId] = useState('');
  const [fuelType, setFuelType] = useState('');
  const [sharing, setSharing] = useState(false);

  const { data: shifts = [] } = useShifts();
  const { data: nozzles = [] } = useNozzles();
  const { data: operators = [] } = useUsers({ role: 'operator' });
  const { data: settings } = useSettings();

  const filters = { from, to, operatorId: operatorId || undefined, nozzleId: nozzleId || undefined, fuelType: fuelType || undefined };
  const { data: summary, isLoading: loadingSummary } = useConsolidatedSummary(filters);
  const { data: entries = [], isLoading: loadingEntries } = useReport('daily', filters);

  const dateLabel = from === to ? formatDate(from) : `${formatDate(from)} — ${formatDate(to)}`;

  function buildDoc() {
    return buildConsolidatedReportPdf({
      pumpName: settings?.pump_name || 'Fuel Station', address: settings?.address, gstNumber: settings?.gst_number,
      footer: settings?.receipt_footer, dateLabel, summary: summary || {}, entries, generatedAt: formatDateTime(new Date()),
    });
  }

  function downloadPdf() {
    if (!summary) return toast.error('Report is still loading');
    buildDoc().save(`24-hour-report-${from}-to-${to}.pdf`);
  }

  async function shareOnWhatsAppHandler() {
    if (!summary) return toast.error('Report is still loading');
    if (!settings?.whatsapp_number) return toast.error('Set a WhatsApp number under Settings first');

    const filename = `24-hour-report-${from}-to-${to}.pdf`;
    const message = buildConsolidatedReportMessage({ pumpName: settings?.pump_name || 'Fuel Station', dateLabel, summary });

    setSharing(true);
    try {
      const file = pdfToFile(buildDoc(), filename);
      const shared = await shareFile(file, { title: '24-Hour Consolidated Report', text: message });
      if (shared) { toast.success('Share sheet opened — pick WhatsApp to send the PDF'); return; }
    } catch (err) {
      if (err.name === 'AbortError') return;
    } finally {
      setSharing(false);
    }
    buildDoc().save(filename);
    shareOnWhatsApp(settings.whatsapp_number, message);
    toast.info('PDF downloaded — attach it in the WhatsApp chat that just opened');
  }

  const s = summary || {};
  const isLoading = loadingSummary || loadingEntries;

  return (
    <div>
      <PageHeader
        title="24-Hour Report"
        description="All 3 shifts consolidated into a single daily business summary"
        actions={
          <div className="flex flex-wrap gap-2 no-print">
            <Button variant="outline" size="sm" onClick={() => window.print()}><Printer className="mr-1 h-3.5 w-3.5" /> Print</Button>
            <Button variant="outline" size="sm" onClick={downloadPdf}><Download className="mr-1 h-3.5 w-3.5" /> PDF</Button>
            <Button variant="outline" size="sm" onClick={shareOnWhatsAppHandler} disabled={sharing}><MessageCircle className="mr-1 h-3.5 w-3.5" /> WhatsApp</Button>
          </div>
        }
      />

      <Card className="mb-4 no-print">
        <CardContent className="flex flex-wrap items-end gap-3 pt-6">
          <div className="space-y-1"><Label className="text-xs">From</Label><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" /></div>
          <div className="space-y-1"><Label className="text-xs">To</Label><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" /></div>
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
        </CardContent>
      </Card>

      <p className="mb-3 text-sm text-muted-foreground">{dateLabel} &middot; {shifts.length} shifts combined &middot; {s.total_entries ?? 0} approved entries</p>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Total Sales" value={isLoading ? '...' : formatCurrency(s.total_sales)} icon={IndianRupee} />
        <StatCard label="Petrol Sales" value={isLoading ? '...' : formatCurrency(s.petrol_sales_value)} hint={isLoading ? '' : `${formatNumber(s.petrol_liters)} L`} icon={Fuel} />
        <StatCard label="Diesel Sales" value={isLoading ? '...' : formatCurrency(s.diesel_sales_value)} hint={isLoading ? '' : `${formatNumber(s.diesel_liters)} L`} icon={Fuel} />
        <StatCard label="Oil & Lubricant Sales" value={isLoading ? '...' : formatCurrency(s.total_inventory_sales)} icon={Boxes} />
        <StatCard label="UPI Collection" value={isLoading ? '...' : formatCurrency(s.total_upi)} icon={Smartphone} />
        <StatCard label="Credit Given" value={isLoading ? '...' : formatCurrency(s.total_credit)} icon={Wallet} tone="warning" />
        <StatCard label="Expenses" value={isLoading ? '...' : formatCurrency(s.total_expenses)} icon={Receipt} tone="destructive" />
        <StatCard label="Testing (L)" value={isLoading ? '...' : formatNumber(s.total_testing)} icon={Fuel} />
      </div>

      <div className="mt-4 rounded-lg border border-dashed border-border p-4">
        <p className="mb-2 text-sm font-semibold">Cash Reconciliation</p>
        <div className="grid grid-cols-2 gap-y-1 text-sm sm:grid-cols-3">
          <span className="text-muted-foreground">Expected Cash</span>
          <span className="font-medium sm:col-span-2">{isLoading ? '...' : formatCurrency(s.total_expected_cash)}</span>
          <span className="text-muted-foreground">Received Cash</span>
          <span className="font-medium sm:col-span-2">{isLoading ? '...' : formatCurrency(s.total_received_cash)}</span>
          <span className="font-semibold">Difference</span>
          <span className={`font-semibold sm:col-span-2 ${Number(s.total_difference) !== 0 ? 'text-destructive' : 'text-success'}`}>
            {isLoading ? '...' : formatCurrency(s.total_difference)}
          </span>
        </div>
      </div>

      <div className="mt-6">
        <h3 className="mb-2 text-sm font-semibold">Shift-wise Detail (all nozzles, all operators)</h3>
        <DataTable
          columns={detailColumns} data={entries} loading={loadingEntries}
          exportName={`24-hour-report-${from}-to-${to}`} title="24-Hour Consolidated Report" pageSize={15}
          emptyLabel="No approved entries for the selected filters"
        />
      </div>
    </div>
  );
}
