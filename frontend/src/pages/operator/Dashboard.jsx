import { IndianRupee, Fuel, Smartphone, Wallet, Clock } from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatCard } from '@/components/shared/StatCard';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useDashboard } from '@/api/dashboard';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency, todayISO } from '@/lib/utils';

export default function OperatorDashboard() {
  const { user } = useAuth();
  const { data, isLoading } = useDashboard(todayISO());

  return (
    <div>
      <PageHeader title={`Welcome, ${user?.name}`} description="Your shift overview for today" />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Today's Sales" value={isLoading ? '...' : formatCurrency(data?.sales?.today_sales)} icon={IndianRupee} />
        <StatCard label="Cash" value={isLoading ? '...' : formatCurrency(data?.sales?.cash)} icon={Wallet} tone="success" />
        <StatCard label="UPI" value={isLoading ? '...' : formatCurrency(data?.sales?.upi)} icon={Smartphone} />
        <StatCard label="Credit" value={isLoading ? '...' : formatCurrency(data?.sales?.credit)} icon={Wallet} tone="warning" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>My Nozzles</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {(data?.myNozzles || []).map((n) => (
              <div key={n.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                <div className="flex items-center gap-2">
                  <Fuel className="h-4 w-4 text-primary" />
                  <span className="font-medium">{n.nozzle_number}</span>
                  <span className="text-xs capitalize text-muted-foreground">{n.fuel_type}</span>
                </div>
                <Badge variant={n.status === 'running' ? 'success' : 'secondary'} className="capitalize">{n.status}</Badge>
              </div>
            ))}
            {!isLoading && (data?.myNozzles || []).length === 0 && <p className="text-sm text-muted-foreground">No nozzles assigned yet.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Shift & Rates</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-2 rounded-lg bg-muted p-3 text-sm">
              <Clock className="h-4 w-4" />
              {data?.assignedShift ? (
                <span>{data.assignedShift.name} &middot; {data.assignedShift.start_time} - {data.assignedShift.end_time}</span>
              ) : <span>No shift assigned for today</span>}
            </div>
            {(data?.rates || []).map((r) => (
              <div key={r.fuel_type} className="flex items-center justify-between text-sm">
                <span className="capitalize text-muted-foreground">{r.fuel_type} Rate</span>
                <span className="font-semibold">{formatCurrency(r.rate)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
