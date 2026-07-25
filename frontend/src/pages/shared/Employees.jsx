import { useState } from 'react';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, KeyRound, Wallet, ClipboardList } from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable } from '@/components/shared/DataTable';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import {
  useUsers, useCreateUser, useUpdateUser, useDeleteUser, useResetPassword, useUploadUserPhoto,
  useUpdateAssignment, useSalaries, useUpsertSalary,
} from '@/api/users';
import { useShifts } from '@/api/shifts';
import { useNozzles } from '@/api/nozzles';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency } from '@/lib/utils';

const emptyForm = { loginId: '', password: '', role: 'operator', name: '', phone: '', email: '', address: '', dateOfJoining: '', monthlySalary: '' };

export default function Employees() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const { data: employees = [], isLoading } = useUsers({});
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();
  const resetPassword = useResetPassword();
  const uploadPhoto = useUploadUserPhoto();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [pwTarget, setPwTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [salaryTarget, setSalaryTarget] = useState(null);
  const [assignTarget, setAssignTarget] = useState(null);

  function openCreate() { setEditing(null); setForm({ ...emptyForm, role: isAdmin ? 'operator' : 'operator' }); setFormOpen(true); }
  function openEdit(e) {
    setEditing(e);
    setForm({ loginId: e.login_id, password: '', role: e.role, name: e.name, phone: e.phone || '', email: e.email || '', address: e.address || '', dateOfJoining: e.date_of_joining || '', monthlySalary: e.monthly_salary || '' });
    setFormOpen(true);
  }

  async function handleSave(ev) {
    ev.preventDefault();
    try {
      if (editing) {
        await updateUser.mutateAsync({ id: editing.id, ...form });
        toast.success('Employee updated');
      } else {
        await createUser.mutateAsync(form);
        toast.success('Employee created');
      }
      setFormOpen(false);
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleDelete() {
    try {
      await deleteUser.mutateAsync(deleteTarget.id);
      toast.success('Employee deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleResetPassword() {
    if (!newPassword) return toast.error('Enter a new password');
    try {
      await resetPassword.mutateAsync({ id: pwTarget.id, password: newPassword });
      toast.success('Password reset');
      setPwTarget(null);
      setNewPassword('');
    } catch (err) {
      toast.error(err.message);
    }
  }

  function handlePhotoUpload(id, file) {
    if (!file) return;
    uploadPhoto.mutate({ id, file }, { onSuccess: () => toast.success('Photo updated'), onError: (err) => toast.error(err.message) });
  }

  const columns = [
    {
      key: 'photo_url', header: '', render: (r) => (
        <label className="cursor-pointer">
          <Avatar className="h-8 w-8">
            <AvatarImage src={r.photo_url} />
            <AvatarFallback>{r.name?.[0]}</AvatarFallback>
          </Avatar>
          <input type="file" accept="image/*" className="hidden" onChange={(e) => handlePhotoUpload(r.id, e.target.files?.[0])} />
        </label>
      ),
    },
    { key: 'name', header: 'Name' },
    { key: 'login_id', header: 'Login ID' },
    { key: 'role', header: 'Role', render: (r) => <Badge variant="outline" className="capitalize">{r.role}</Badge> },
    { key: 'default_shift_name', header: 'Shift', render: (r) => r.role === 'operator' ? (r.default_shift_name || <span className="text-muted-foreground">Unassigned</span>) : '—' },
    {
      key: 'assigned_nozzles', header: 'Nozzles', render: (r) => {
        if (r.role !== 'operator') return '—';
        if (!r.assigned_nozzles?.length) return <span className="text-muted-foreground">None</span>;
        return r.assigned_nozzles.map((n) => n.nozzle_number).join(', ');
      },
    },
    { key: 'status', header: 'Status', render: (r) => <Badge variant={r.status === 'active' ? 'success' : 'secondary'} className="capitalize">{r.status}</Badge> },
    {
      key: '__actions', header: 'Actions', render: (r) => (
        <div className="flex gap-1">
          {r.role === 'operator' && (
            <Button variant="ghost" size="icon" onClick={() => setAssignTarget(r)} title="Assign nozzle(s) & shift">
              <ClipboardList className="h-4 w-4" />
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={() => setSalaryTarget(r)}><Wallet className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" onClick={() => setPwTarget(r)}><KeyRound className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" onClick={() => openEdit(r)}><Pencil className="h-4 w-4" /></Button>
          {isAdmin && <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(r)}><Trash2 className="h-4 w-4 text-destructive" /></Button>}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title={isAdmin ? 'Employee Management' : 'Operator Management'}
        description="Manage login access, details, attendance, salary, and standing nozzle/shift assignment"
        actions={<Button onClick={openCreate}><Plus className="mr-1 h-4 w-4" /> Add {isAdmin ? 'Employee' : 'Operator'}</Button>}
      />

      <DataTable columns={columns} data={employees} loading={isLoading} exportName="employees" title="Employees" />

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? 'Edit Employee' : 'Add Employee'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label>Login ID</Label><Input required disabled={!!editing} value={form.loginId} onChange={(e) => setForm({ ...form, loginId: e.target.value })} /></div>
            {!editing && <div className="space-y-1"><Label>Password</Label><Input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>}
            <div className="space-y-1">
              <Label>Role</Label>
              <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} disabled={!isAdmin}>
                {isAdmin && <option value="admin">Admin</option>}
                {isAdmin && <option value="manager">Manager</option>}
                <option value="operator">Operator</option>
              </Select>
            </div>
            <div className="space-y-1"><Label>Name</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="space-y-1"><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div className="space-y-1"><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div className="col-span-2 space-y-1"><Label>Address</Label><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
            <div className="space-y-1"><Label>Date of Joining</Label><Input type="date" value={form.dateOfJoining} onChange={(e) => setForm({ ...form, dateOfJoining: e.target.value })} /></div>
            <div className="space-y-1"><Label>Monthly Salary</Label><Input type="number" value={form.monthlySalary} onChange={(e) => setForm({ ...form, monthlySalary: e.target.value })} /></div>
            <DialogFooter className="col-span-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>Cancel</Button>
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!pwTarget} onOpenChange={(o) => !o && setPwTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Reset Password — {pwTarget?.name}</DialogTitle></DialogHeader>
          <div className="space-y-1"><Label>New Password</Label><Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPwTarget(null)}>Cancel</Button>
            <Button onClick={handleResetPassword} disabled={resetPassword.isPending}>Reset</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.name}?`} onConfirm={handleDelete} loading={deleteUser.isPending}
      />

      {salaryTarget && <SalaryDialog employee={salaryTarget} onClose={() => setSalaryTarget(null)} />}
      {assignTarget && <AssignmentDialog operator={assignTarget} onClose={() => setAssignTarget(null)} />}
    </div>
  );
}

function AssignmentDialog({ operator, onClose }) {
  const { data: shifts = [] } = useShifts();
  const { data: nozzles = [] } = useNozzles();
  const updateAssignment = useUpdateAssignment();

  const [shiftId, setShiftId] = useState(operator.default_shift_id || '');
  const [nozzleIds, setNozzleIds] = useState((operator.assigned_nozzles || []).map((n) => n.id));
  const [canChangeFuelRate, setCanChangeFuelRate] = useState(!!operator.can_change_fuel_rate);

  function toggleNozzle(id) {
    setNozzleIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function handleSave() {
    try {
      await updateAssignment.mutateAsync({ id: operator.id, shiftId: shiftId || null, nozzleIds, canChangeFuelRate });
      toast.success('Assignment saved — applies automatically every day');
      onClose();
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Assign — {operator.name}</DialogTitle>
          <DialogDescription>One-time setup. The same nozzle(s) and shift apply automatically every day — no daily re-assignment needed.</DialogDescription>
        </DialogHeader>

        <div className="space-y-1">
          <Label>Default Shift</Label>
          <Select value={shiftId} onChange={(e) => setShiftId(e.target.value)}>
            <option value="">Unassigned</option>
            {shifts.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.start_time}–{s.end_time})</option>)}
          </Select>
        </div>

        <div className="space-y-1">
          <Label>Nozzle(s)</Label>
          <div className="max-h-48 space-y-0.5 overflow-y-auto rounded-lg border border-border p-2">
            {nozzles.map((n) => {
              const heldByOther = n.assigned_operator_id && n.assigned_operator_id !== operator.id;
              return (
                <label key={n.id} className="flex cursor-pointer items-center justify-between gap-2 rounded px-2 py-1.5 text-sm hover:bg-muted">
                  <span className="flex items-center gap-2">
                    <Checkbox checked={nozzleIds.includes(n.id)} onCheckedChange={() => toggleNozzle(n.id)} />
                    {n.nozzle_number} <span className="text-xs capitalize text-muted-foreground">({n.fuel_type})</span>
                  </span>
                  {heldByOther && <span className="text-xs text-warning">currently: {n.assigned_operator_name}</span>}
                </label>
              );
            })}
            {nozzles.length === 0 && <p className="p-2 text-sm text-muted-foreground">No nozzles configured yet.</p>}
          </div>
        </div>

        <div className="flex items-center justify-between rounded-lg border border-border p-3">
          <div>
            <p className="text-sm font-medium">Fuel Rate Change Permission</p>
            <p className="text-xs text-muted-foreground">Off by default. When on, this operator can update Petrol/Diesel rates.</p>
          </div>
          <Switch checked={canChangeFuelRate} onCheckedChange={setCanChangeFuelRate} />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={updateAssignment.isPending}>Save Assignment</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SalaryDialog({ employee, onClose }) {
  const { data: salaries = [] } = useSalaries(employee.id);
  const upsert = useUpsertSalary();
  const now = new Date();
  const [form, setForm] = useState({ month: now.getMonth() + 1, year: now.getFullYear(), basic: employee.monthly_salary || 0, allowances: 0, deductions: 0, paid: false });

  async function handleSave(e) {
    e.preventDefault();
    try {
      await upsert.mutateAsync({ employeeId: employee.id, ...form });
      toast.success('Salary saved');
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Salary — {employee.name}</DialogTitle></DialogHeader>
        <form onSubmit={handleSave} className="grid grid-cols-3 gap-2">
          <div className="space-y-1"><Label className="text-xs">Month</Label><Input type="number" min="1" max="12" value={form.month} onChange={(e) => setForm({ ...form, month: Number(e.target.value) })} /></div>
          <div className="space-y-1"><Label className="text-xs">Year</Label><Input type="number" value={form.year} onChange={(e) => setForm({ ...form, year: Number(e.target.value) })} /></div>
          <div className="space-y-1"><Label className="text-xs">Basic</Label><Input type="number" value={form.basic} onChange={(e) => setForm({ ...form, basic: Number(e.target.value) })} /></div>
          <div className="space-y-1"><Label className="text-xs">Allowances</Label><Input type="number" value={form.allowances} onChange={(e) => setForm({ ...form, allowances: Number(e.target.value) })} /></div>
          <div className="space-y-1"><Label className="text-xs">Deductions</Label><Input type="number" value={form.deductions} onChange={(e) => setForm({ ...form, deductions: Number(e.target.value) })} /></div>
          <div className="flex items-end space-x-2">
            <input type="checkbox" checked={form.paid} onChange={(e) => setForm({ ...form, paid: e.target.checked })} />
            <Label className="text-xs">Paid</Label>
          </div>
          <div className="col-span-3"><Button type="submit" size="sm" disabled={upsert.isPending}>Save Salary Record</Button></div>
        </form>

        <div className="max-h-56 space-y-1 overflow-y-auto pt-2">
          {salaries.map((s) => (
            <div key={s.id} className="flex items-center justify-between rounded-lg border border-border p-2 text-sm">
              <span>{s.month}/{s.year}</span>
              <span>{formatCurrency(s.net_salary)}</span>
              <Badge variant={s.paid ? 'success' : 'warning'}>{s.paid ? 'Paid' : 'Unpaid'}</Badge>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
