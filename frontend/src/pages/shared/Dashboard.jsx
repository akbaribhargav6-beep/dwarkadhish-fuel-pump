import { Link } from 'react-router-dom';
import {
  IndianRupee, Fuel, Droplets, Wallet, Smartphone, Users, AlertTriangle, ClipboardList, Clock, FileBarChart,
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatCard } from '@/components/shared/StatCard';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useDashboard } from '@/api/dashboard';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency, formatNumber, formatDateTime, todayISO } from '@/lib/utils';

const COLORS = ['#175cd3', '#12b76a', '#f79009'];

export default function Dashboard() {
  const { user } = useAuth();
  const base = `/${user.role}`;
  const { data, isLoading } = useDashboard(todayISO());
  const s = data?.sales || {};

  const pieData = [
    { name: 'Cash', value: Number(s.cash_collection || 0) },
    { name: 'UPI', value: Number(s.upi_collection || 0) },
    { name: 'Credit', value: Number(s.credit_collection || 0) },
  ];

  const rateFor = (type) => data?.rates?.find((r) => r.fuel_type === type)?.rate;
  const runningNozzles = data?.nozzleStatus?.find((n) => n.status === 'running')?.count || 0;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Live overview of today's operations"
        actions={<Button asChild variant="outline" size="sm"><Link to={`${base}/reports`}>Quick Reports</Link></Button>}
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <StatCard label="Today's Sales" value={isLoading ? '...' : formatCurrency(s.today_sales)} icon={IndianRupee} />
        <StatCard label="Petrol Rate" value={isLoading ? '...' : formatCurrency(rateFor('petrol'))} icon={Fuel} />
        <StatCard label="Diesel Rate" value={isLoading ? '...' : formatCurrency(rateFor('diesel'))} icon={Fuel} />
        <StatCard label="Running Nozzles" value={isLoading ? '...' : runningNozzles} icon={Droplets} tone="success" />
        <StatCard label="Petrol Sold (L)" value={isLoading ? '...' : formatNumber(s.petrol_liters)} icon={Fuel} />
        <StatCard label="Diesel Sold (L)" value={isLoading ? '...' : formatNumber(s.diesel_liters)} icon={Fuel} />
        <StatCard label="Cash Collection" value={isLoading ? '...' : formatCurrency(s.cash_collection)} icon={Wallet} tone="success" />
        <StatCard label="UPI Collection" value={isLoading ? '...' : formatCurrency(s.upi_collection)} icon={Smartphone} />
        <StatCard label="Credit Collection" value={isLoading ? '...' : formatCurrency(s.credit_collection)} icon={Wallet} tone="warning" />
        <StatCard label="Outstanding Credit" value={isLoading ? '...' : formatCurrency(data?.outstandingCredit?.total_outstanding)} icon={AlertTriangle} tone="destructive" />
        <StatCard label="Pending Daily Entries" value={isLoading ? '...' : data?.pendingDailyEntries} icon={ClipboardList} tone="warning" />
        <StatCard label="Operators on Duty" value={isLoading ? '...' : (data?.operatorsOnDuty || []).length} icon={Users} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader><CardTitle>Cash vs UPI vs Credit</CardTitle></CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={2}>
                  {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Fuel Stock / Tank Levels</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {(data?.tanks || []).map((t) => {
              const pct = t.capacity > 0 ? Math.round((t.current_stock / t.capacity) * 100) : 0;
              const low = Number(t.current_stock) <= Number(t.low_stock_threshold);
              return (
                <div key={t.id}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium capitalize">{t.name}</span>
                    <span className={low ? 'text-destructive' : 'text-muted-foreground'}>{formatNumber(t.current_stock)} / {formatNumber(t.capacity)} L</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div className={`h-full rounded-full ${low ? 'bg-destructive' : 'bg-primary'}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Shift Status</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {(data?.shifts || []).map((sh) => (
              <div key={sh.id} className="flex items-center justify-between rounded-lg border border-border p-2.5 text-sm">
                <span className="flex items-center gap-2"><Clock className="h-3.5 w-3.5" /> {sh.name}</span>
                <Badge variant={sh.computedStatus === 'current' ? 'success' : sh.computedStatus === 'upcoming' ? 'secondary' : 'outline'} className="capitalize">
                  {sh.computedStatus}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Inventory Alerts</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {(data?.inventoryAlerts || []).length === 0 && <p className="text-sm text-muted-foreground">No low-stock items</p>}
            {(data?.inventoryAlerts || []).map((i) => (
              <div key={i.id} className="flex items-center justify-between text-sm">
                <span>{i.name}</span>
                <Badge variant="destructive">{formatNumber(i.stock_qty)} left</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Recent Activities</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {(data?.recentActivities || []).slice(0, 8).map((a) => (
              <div key={a.id} className="flex items-start justify-between gap-2 text-xs">
                <span className="text-muted-foreground">
                  <span className="font-medium text-foreground">{a.user_name || 'System'}</span> {a.description}
                </span>
                <span className="shrink-0 text-muted-foreground">{formatDateTime(a.created_at)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
