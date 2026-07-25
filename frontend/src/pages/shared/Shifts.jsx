import { useState } from 'react';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable } from '@/components/shared/DataTable';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useShifts, useCreateShift, useUpdateShift, useDeleteShift } from '@/api/shifts';

const emptyForm = { name: '', startTime: '06:00', endTime: '14:00', sequence: 1 };
const STATUS_VARIANT = { current: 'success', upcoming: 'secondary', completed: 'outline' };

export default function Shifts() {
  const { data: shifts = [], isLoading } = useShifts();
  const createShift = useCreateShift();
  const updateShift = useUpdateShift();
  const deleteShift = useDeleteShift();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState(null);

  function openCreate() { setEditing(null); setForm(emptyForm); setFormOpen(true); }
  function openEdit(s) { setEditing(s); setForm({ name: s.name, startTime: s.start_time, endTime: s.end_time, sequence: s.sequence }); setFormOpen(true); }

  async function handleSave(e) {
    e.preventDefault();
    try {
      if (editing) await updateShift.mutateAsync({ id: editing.id, ...form });
      else await createShift.mutateAsync(form);
      toast.success('Shift saved');
      setFormOpen(false);
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleDelete() {
    try {
      await deleteShift.mutateAsync(deleteTarget.id);
      toast.success('Shift deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.message);
    }
  }

  const columns = [
    { key: 'name', header: 'Shift' },
    { key: 'start_time', header: 'Start' },
    { key: 'end_time', header: 'End' },
    { key: 'computedStatus', header: 'Status', render: (r) => <Badge variant={STATUS_VARIANT[r.computedStatus]} className="capitalize">{r.computedStatus}</Badge> },
    {
      key: '__actions', header: 'Actions', render: (r) => (
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" onClick={() => openEdit(r)}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(r)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Shift Management"
        description="Define shift timings. Assign operators to a shift and their nozzles under Employee Management → Assign."
        actions={<Button onClick={openCreate}><Plus className="mr-1 h-4 w-4" /> Add Shift</Button>}
      />

      <DataTable columns={columns} data={shifts} loading={isLoading} searchable={false} exportName="shifts" title="Shifts" />

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{editing ? 'Edit Shift' : 'Add Shift'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="space-y-1"><Label>Name</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Start Time</Label><Input type="time" required value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></div>
              <div className="space-y-1"><Label>End Time</Label><Input type="time" required value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} /></div>
            </div>
            <div className="space-y-1"><Label>Sequence</Label><Input type="number" min="1" value={form.sequence} onChange={(e) => setForm({ ...form, sequence: Number(e.target.value) })} /></div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>Cancel</Button>
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.name}?`} onConfirm={handleDelete} loading={deleteShift.isPending}
      />
    </div>
  );
}
