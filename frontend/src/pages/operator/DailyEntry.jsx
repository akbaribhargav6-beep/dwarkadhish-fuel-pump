import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { Badge } from '@/components/ui/badge';
import { NozzleEntryCard } from '@/components/operator/NozzleEntryCard';
import { useNozzles } from '@/api/nozzles';
import { useShifts } from '@/api/shifts';
import { useCurrentUser } from '@/api/auth';

export default function DailyEntry() {
  const { data: me } = useCurrentUser();
  const { data: nozzles = [], isLoading } = useNozzles();
  const { data: shifts = [] } = useShifts();

  const shiftId = me?.default_shift_id || null;
  const shift = shifts.find((s) => s.id === shiftId);

  return (
    <div>
      <PageHeader
        title="Daily Entry"
        description="One card per assigned nozzle — fill in readings, collections, and submit for approval."
        actions={shift && (
          <Badge variant="outline">{shift.name} &middot; {shift.start_time}–{shift.end_time}</Badge>
        )}
      />

      {!isLoading && !shiftId && (
        <EmptyState title="No shift assigned yet" description="Ask your admin/manager to assign your nozzle(s) and shift under Operator Management." />
      )}

      {!isLoading && shiftId && nozzles.length === 0 && (
        <EmptyState title="No nozzle assigned yet" description="Ask your admin/manager to assign you a nozzle under Operator Management." />
      )}

      {shiftId && nozzles.length > 0 && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {nozzles.map((n) => <NozzleEntryCard key={n.id} nozzle={n} shiftId={shiftId} />)}
        </div>
      )}
    </div>
  );
}
