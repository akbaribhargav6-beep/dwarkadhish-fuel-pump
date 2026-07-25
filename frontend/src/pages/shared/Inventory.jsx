import { useState } from 'react';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, PackagePlus } from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable } from '@/components/shared/DataTable';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useInventoryItems, useCreateInventoryItem, useUpdateInventoryItem, useDeleteInventoryItem, usePurchaseInventory } from '@/api/inventory';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency, formatNumber } from '@/lib/utils';

const emptyForm = { name: '', category: 'oil', unit: 'pcs', purchaseRate: '', saleRate: '', stockQty: '', lowStockThreshold: '' };

export default function Inventory() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const { data: items = [], isLoading } = useInventoryItems();
  const createItem = useCreateInventoryItem();
  const updateItem = useUpdateInventoryItem();
  const deleteItem = useDeleteInventoryItem();
  const purchase = usePurchaseInventory();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [purchaseTarget, setPurchaseTarget] = useState(null);
  const [purchaseQty, setPurchaseQty] = useState('');

  function openCreate() { setEditing(null); setForm(emptyForm); setFormOpen(true); }
  function openEdit(i) { setEditing(i); setForm({ name: i.name, category: i.category, unit: i.unit, purchaseRate: i.purchase_rate, saleRate: i.sale_rate, stockQty: i.stock_qty, lowStockThreshold: i.low_stock_threshold }); setFormOpen(true); }

  async function handleSave(e) {
    e.preventDefault();
    try {
      if (editing) await updateItem.mutateAsync({ id: editing.id, ...form });
      else await createItem.mutateAsync(form);
      toast.success('Item saved');
      setFormOpen(false);
    } catch (err) { toast.error(err.message); }
  }

  async function handleDelete() {
    try {
      await deleteItem.mutateAsync(deleteTarget.id);
      toast.success('Item deleted');
      setDeleteTarget(null);
    } catch (err) { toast.error(err.message); }
  }

  async function handlePurchase() {
    try {
      await purchase.mutateAsync({ id: purchaseTarget.id, quantity: Number(purchaseQty) });
      toast.success('Stock updated');
      setPurchaseTarget(null);
      setPurchaseQty('');
    } catch (err) { toast.error(err.message); }
  }

  const columns = [
    { key: 'name', header: 'Item' },
    { key: 'category', header: 'Category', render: (r) => <Badge variant="outline" className="capitalize">{r.category}</Badge> },
    { key: 'unit', header: 'Unit' },
    { key: 'purchase_rate', header: 'Purchase Rate', render: (r) => formatCurrency(r.purchase_rate) },
    { key: 'sale_rate', header: 'Sale Rate', render: (r) => formatCurrency(r.sale_rate) },
    {
      key: 'stock_qty', header: 'Stock', render: (r) => (
        <span className={Number(r.stock_qty) <= Number(r.low_stock_threshold) ? 'font-semibold text-destructive' : ''}>{formatNumber(r.stock_qty, 0)}</span>
      ),
    },
    ...(isAdmin || user.role === 'manager' ? [{
      key: '__actions', header: 'Actions', render: (r) => (
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" onClick={() => setPurchaseTarget(r)}><PackagePlus className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" onClick={() => openEdit(r)}><Pencil className="h-4 w-4" /></Button>
          {isAdmin && <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(r)}><Trash2 className="h-4 w-4 text-destructive" /></Button>}
        </div>
      ),
    }] : []),
  ];

  return (
    <div>
      <PageHeader title="Inventory Management" description="Oil, lubricants, coolant, grease, and accessories" actions={<Button onClick={openCreate}><Plus className="mr-1 h-4 w-4" /> Add Item</Button>} />

      <DataTable columns={columns} data={items} loading={isLoading} exportName="inventory" title="Inventory" />

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? 'Edit Item' : 'Add Item'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1"><Label>Name</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="space-y-1">
              <Label>Category</Label>
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="oil">Oil</option>
                <option value="lubricant">Lubricant</option>
                <option value="coolant">Coolant</option>
                <option value="grease">Grease</option>
                <option value="accessory">Accessory</option>
              </Select>
            </div>
            <div className="space-y-1"><Label>Unit</Label><Input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} /></div>
            <div className="space-y-1"><Label>Purchase Rate</Label><Input type="number" step="0.01" value={form.purchaseRate} onChange={(e) => setForm({ ...form, purchaseRate: e.target.value })} /></div>
            <div className="space-y-1"><Label>Sale Rate</Label><Input type="number" step="0.01" value={form.saleRate} onChange={(e) => setForm({ ...form, saleRate: e.target.value })} /></div>
            {!editing && <div className="space-y-1"><Label>Opening Stock</Label><Input type="number" value={form.stockQty} onChange={(e) => setForm({ ...form, stockQty: e.target.value })} /></div>}
            <div className="space-y-1"><Label>Low Stock Alert</Label><Input type="number" value={form.lowStockThreshold} onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })} /></div>
            <DialogFooter className="col-span-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>Cancel</Button>
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!purchaseTarget} onOpenChange={(o) => !o && setPurchaseTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Purchase — {purchaseTarget?.name}</DialogTitle></DialogHeader>
          <div className="space-y-1"><Label>Quantity to Add</Label><Input type="number" value={purchaseQty} onChange={(e) => setPurchaseQty(e.target.value)} /></div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPurchaseTarget(null)}>Cancel</Button>
            <Button onClick={handlePurchase} disabled={purchase.isPending}>Add Stock</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)} title={`Delete ${deleteTarget?.name}?`} onConfirm={handleDelete} loading={deleteItem.isPending} />
    </div>
  );
}
