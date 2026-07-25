import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable } from '@/components/shared/DataTable';
import { Badge } from '@/components/ui/badge';
import { useAttendance } from '@/api/attendance';
import { formatDate, formatDateTime } from '@/lib/utils';

const columns = [
  { key: 'date', header: 'Date', render: (r) => formatDate(r.date) },
  { key: 'shift_name', header: 'Shift', render: (r) => r.shift_name || '-' },
  { key: 'login_time', header: 'Login', render: (r) => formatDateTime(r.login_time) },
  { key: 'logout_time', header: 'Logout', render: (r) => (r.logout_time ? formatDateTime(r.logout_time) : <Badge variant="warning">On duty</Badge>) },
  { key: 'working_hours', header: 'Hours', render: (r) => (r.working_hours ? `${r.working_hours} hrs` : '-') },
];

export default function OperatorAttendance() {
  const { data = [], isLoading } = useAttendance({});

  return (
    <div>
      <PageHeader title="My Attendance" description="Login/logout is captured automatically each shift" />
      <DataTable columns={columns} data={data} loading={isLoading} exportName="my-attendance" title="My Attendance" />
    </div>
  );
}
