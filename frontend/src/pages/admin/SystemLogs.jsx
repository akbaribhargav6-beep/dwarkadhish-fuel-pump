import { useState } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable } from '@/components/shared/DataTable';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useLogs } from '@/api/logs';
import { formatDateTime } from '@/lib/utils';

const MODULES = ['auth', 'users', 'operator_assignment', 'shifts', 'tanks', 'nozzles', 'customers', 'credit', 'daily_entries', 'inventory', 'reports', 'settings', 'salaries'];
const ACTIONS = ['login', 'logout', 'create', 'update', 'delete', 'approve', 'reject', 'export', 'settings_update'];

const ACTION_VARIANT = {
  login: 'success', logout: 'secondary', create: 'default', update: 'warning', delete: 'destructive', approve: 'success', reject: 'destructive', export: 'outline', settings_update: 'warning',
};

export default function SystemLogs() {
  const [module, setModule] = useState('');
  const [action, setAction] = useState('');
  const { data } = useLogs({ module: module || undefined, action: action || undefined, page: 1, pageSize: 200 });
  const rows = data?.data || [];

  const columns = [
    { key: 'created_at', header: 'Timestamp', render: (r) => formatDateTime(r.created_at) },
    { key: 'user_name', header: 'User', render: (r) => r.user_name || 'System' },
    { key: 'action', header: 'Action', render: (r) => <Badge variant={ACTION_VARIANT[r.action] || 'outline'} className="capitalize">{r.action}</Badge> },
    { key: 'module', header: 'Module', render: (r) => <span className="capitalize">{r.module.replace('_', ' ')}</span> },
    { key: 'description', header: 'Description' },
    { key: 'ip_address', header: 'IP' },
  ];

  return (
    <div>
      <PageHeader
        title="System Logs"
        description="Complete audit trail — every login, create, edit, delete, approval, and settings change"
        actions={
          <div className="flex gap-2">
            <Select value={module} onChange={(e) => setModule(e.target.value)} className="w-40">
              <option value="">All Modules</option>
              {MODULES.map((m) => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}
            </Select>
            <Select value={action} onChange={(e) => setAction(e.target.value)} className="w-40">
              <option value="">All Actions</option>
              {ACTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
            </Select>
          </div>
        }
      />
      <DataTable columns={columns} data={rows} exportName="system-logs" title="System Logs" pageSize={20} />
    </div>
  );
}
