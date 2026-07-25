import { useState } from 'react';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Droplets } from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable } from '@/components/shared/DataTable';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { RateManagementPanel } from '@/components/shared/RateManagementPanel';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useTanks, useCreateTank, useUpdateTank, useDeleteTank, useTankPurchases, useAddTankPurchase } from '@/api/tanks';
import { useSettings } from '@/api/settings';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency, formatNumber, formatDate } from '@/lib/utils';

const emptyTank = { name: '', fuelType: 'petrol', capacity: '', currentStock: '', lowStockThreshold: '' };

export default function Tanks() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const { data: tanks = [], isLoading } = useTanks();
  const { data: settings } = useSettings();
  const canChangeRate = isAdmin || (user.role === 'manager' && !!settings?.allow_manager_rate_change);
  const createTank = useCreateTank();
  const updateTank = useUpdateTank();
  const deleteTank = useDeleteTank();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyTank);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [purchaseTarget, setPurchaseTarget] = useState(null);

  function openCreate() { setEditing(null); setForm(emptyTank); setFormOpen(true); }
  function openEdit(t) { setEditing(t); setForm({ name: t.name, fuelType: t.fuel_type, capacity: t.capacity, currentStock: t.current_stock, lowStockThreshold: t.low_stock_threshold }); setFormOpen(true); }

  async function handleSave(e) {
    e.preventDefault();
    try {
      if (editing) await updateTank.mutateAsync({ id: editing.id, ...form });
      else await createTank.mutateAsync(form);
      toast.success('Tank saved');
      setFormOpen(false);
    } catch (err) { toast.error(err.message); }
  }

  async function handleDelete() {
    try {
      await deleteTank.mutateAsync(deleteTarget.id);
      toast.success('Tank deleted');
      setDeleteTarget(null);
    } catch (err) { toast.error(err.message); }
  }

  const columns = [
    { key: 'name', header: 'Tank' },
    { key: 'fuel_type', header: 'Fuel', render: (r) => <span className="capitalize">{r.fuel_type}</span> },
    { key: 'capacity', header: 'Capacity (L)', render: (r) => formatNumber(r.capacity) },
    { key: 'current_stock', header: 'Current Stock (L)', render: (r) => formatNumber(r.current_stock) },
    { key: 'low_stock_threshold', header: 'Low Stock Alert', render: (r) => formatNumber(r.low_stock_threshold) },
    ...(isAdmin ? [{
      key: '__actions', header: 'Actions', render: (r) => (
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" onClick={() => setPurchaseTarget(r)}><Droplets className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" onClick={() => openEdit(r)}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(r)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
        </div>
      ),
    }] : []),
  ];

  return (
    <div>
      <PageHeader title="Tank Management" description="Tanks, purchases, stock, and fuel rate history" actions={isAdmin && <Button onClick={openCreate}><Plus className="mr-1 h-4 w-4" /> Add Tank</Button>} />

      <Tabs defaultValue="tanks">
        <TabsList>
          <TabsTrigger value="tanks">Tanks</TabsTrigger>
          <TabsTrigger value="rates">Rate Management</TabsTrigger>
        </TabsList>
        <TabsContent value="tanks">
          <DataTable columns={columns} data={tanks} loading={isLoading} exportName="tanks" title="Tanks" />
        </TabsContent>
        <TabsContent value="rates">
          <RateManagementPanel
            canChangeRate={canChangeRate}
            deniedMessage="Only Admin can change fuel rates right now. Ask an admin to enable this for Managers under Settings."
          />
        </TabsContent>
      </Tabs>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? 'Edit Tank' : 'Add Tank'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1"><Label>Tank Name</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="space-y-1">
              <Label>Fuel Type</Label>
              <Select value={form.fuelType} onChange={(e) => setForm({ ...form, fuelType: e.target.value })} disabled={!!editing}>
                <option value="petrol">Petrol</option>
                <option value="diesel">Diesel</option>
              </Select>
            </div>
            <div className="space-y-1"><Label>Capacity (L)</Label><Input type="number" required value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} /></div>
            {!editing && <div className="space-y-1"><Label>Opening Stock (L)</Label><Input type="number" value={form.currentStock} onChange={(e) => setForm({ ...form, currentStock: e.target.value })} /></div>}
            <div className="space-y-1"><Label>Low Stock Alert (L)</Label><Input type="number" value={form.lowStockThreshold} onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })} /></div>
            <DialogFooter className="col-span-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>Cancel</Button>
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)} title={`Delete ${deleteTarget?.name}?`} onConfirm={handleDelete} loading={deleteTank.isPending} />

      {purchaseTarget && <PurchaseDialog tank={purchaseTarget} onClose={() => setPurchaseTarget(null)} />}
    </div>
  );
}

function PurchaseDialog({ tank, onClose }) {
  const { data: purchases = [] } = useTankPurchases(tank.id);
  const addPurchase = useAddTankPurchase();
  const [form, setForm] = useState({ quantity: '', rate: '', supplier: '', invoiceNo: '', purchaseDate: new Date().toISOString().slice(0, 10) });

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await addPurchase.mutateAsync({ tankId: tank.id, ...form, quantity: Number(form.quantity), rate: Number(form.rate) });
      toast.success('Purchase recorded, stock updated');
      setForm({ ...form, quantity: '', rate: '', supplier: '', invoiceNo: '' });
    } catch (err) { toast.error(err.message); }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Purchase Entry — {tank.name}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
          <div className="space-y-1"><Label className="text-xs">Quantity (L)</Label><Input type="number" required value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></div>
          <div className="space-y-1"><Label className="text-xs">Rate (₹/L)</Label><Input type="number" step="0.01" required value={form.rate} onChange={(e) => setForm({ ...form, rate: e.target.value })} /></div>
          <div className="space-y-1"><Label className="text-xs">Supplier</Label><Input value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} /></div>
          <div className="space-y-1"><Label className="text-xs">Invoice No.</Label><Input value={form.invoiceNo} onChange={(e) => setForm({ ...form, invoiceNo: e.target.value })} /></div>
          <div className="space-y-1"><Label className="text-xs">Date</Label><Input type="date" value={form.purchaseDate} onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })} /></div>
          <div className="col-span-2"><Button type="submit" disabled={addPurchase.isPending}>Record Purchase</Button></div>
        </form>

        <div className="max-h-56 space-y-1 overflow-y-auto pt-2">
          {purchases.map((p) => (
            <div key={p.id} className="flex items-center justify-between rounded-lg border border-border p-2 text-sm">
              <span>{formatDate(p.purchase_date)} &middot; {formatNumber(p.quantity)} L</span>
              <span>{formatCurrency(p.amount)}</span>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
