import { useState } from 'react';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable } from '@/components/shared/DataTable';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useNozzles, useCreateNozzle, useUpdateNozzle, useDeleteNozzle } from '@/api/nozzles';
import { useTanks } from '@/api/tanks';
import { useUsers } from '@/api/users';
import { useAuth } from '@/context/AuthContext';

const emptyForm = { nozzleNumber: '', fuelType: 'petrol', tankId: '', assignedOperatorId: '', status: 'running' };
const STATUS_VARIANT = { running: 'success', stopped: 'secondary', maintenance: 'warning' };

export default function Nozzles() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const { data: nozzles = [], isLoading } = useNozzles();
  const { data: tanks = [] } = useTanks();
  const { data: operators = [] } = useUsers({ role: 'operator' });
  const createNozzle = useCreateNozzle();
  const updateNozzle = useUpdateNozzle();
  const deleteNozzle = useDeleteNozzle();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState(null);

  function openCreate() { setEditing(null); setForm(emptyForm); setFormOpen(true); }
  function openEdit(n) { setEditing(n); setForm({ nozzleNumber: n.nozzle_number, fuelType: n.fuel_type, tankId: n.tank_id, assignedOperatorId: n.assigned_operator_id || '', status: n.status }); setFormOpen(true); }

  async function handleSave(e) {
    e.preventDefault();
    try {
      if (editing) await updateNozzle.mutateAsync({ id: editing.id, ...form });
      else await createNozzle.mutateAsync(form);
      toast.success('Nozzle saved');
      setFormOpen(false);
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleDelete() {
    try {
      await deleteNozzle.mutateAsync(deleteTarget.id);
      toast.success('Nozzle deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.message);
    }
  }

  const columns = [
    { key: 'nozzle_number', header: 'Nozzle' },
    { key: 'fuel_type', header: 'Fuel', render: (r) => <span className="capitalize">{r.fuel_type}</span> },
    { key: 'tank_name', header: 'Tank' },
    { key: 'assigned_operator_name', header: 'Operator', render: (r) => r.assigned_operator_name || '-' },
    { key: 'status', header: 'Status', render: (r) => <Badge variant={STATUS_VARIANT[r.status]} className="capitalize">{r.status}</Badge> },
    ...(isAdmin ? [{
      key: '__actions', header: 'Actions', render: (r) => (
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" onClick={() => openEdit(r)}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(r)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
        </div>
      ),
    }] : []),
  ];

  return (
    <div>
      <PageHeader
        title="Nozzle Management"
        description="Configure nozzles, fuel type, and operator assignment"
        actions={isAdmin && <Button onClick={openCreate}><Plus className="mr-1 h-4 w-4" /> Add Nozzle</Button>}
      />

      <DataTable columns={columns} data={nozzles} loading={isLoading} exportName="nozzles" title="Nozzles" />

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? 'Edit Nozzle' : 'Add Nozzle'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label>Nozzle Number</Label><Input required value={form.nozzleNumber} onChange={(e) => setForm({ ...form, nozzleNumber: e.target.value })} /></div>
            <div className="space-y-1">
              <Label>Fuel Type</Label>
              <Select value={form.fuelType} onChange={(e) => setForm({ ...form, fuelType: e.target.value })}>
                <option value="petrol">Petrol</option>
                <option value="diesel">Diesel</option>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Tank</Label>
              <Select required value={form.tankId} onChange={(e) => setForm({ ...form, tankId: e.target.value })}>
                <option value="">Select tank...</option>
                {tanks.filter((t) => t.fuel_type === form.fuelType).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Assigned Operator</Label>
              <Select value={form.assignedOperatorId} onChange={(e) => setForm({ ...form, assignedOperatorId: e.target.value })}>
                <option value="">Unassigned</option>
                {operators.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Status</Label>
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="running">Running</option>
                <option value="stopped">Stopped</option>
                <option value="maintenance">Maintenance</option>
              </Select>
            </div>
            <DialogFooter className="col-span-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>Cancel</Button>
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`Delete nozzle ${deleteTarget?.nozzle_number}?`} onConfirm={handleDelete} loading={deleteNozzle.isPending}
      />
    </div>
  );
}
