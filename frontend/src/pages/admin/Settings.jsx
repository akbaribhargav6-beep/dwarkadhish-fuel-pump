import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useSettings, useUpdateSettings } from '@/api/settings';

export default function Settings() {
  const { data: settings, isLoading } = useSettings();
  const update = useUpdateSettings();

  const [form, setForm] = useState({ pumpName: '', gstNumber: '', address: '', receiptFooter: '', whatsappNumber: '' });
  const [printerType, setPrinterType] = useState('thermal');

  useEffect(() => {
    if (settings) {
      setForm({
        pumpName: settings.pump_name || '', gstNumber: settings.gst_number || '',
        address: settings.address || '', receiptFooter: settings.receipt_footer || '',
        whatsappNumber: settings.whatsapp_number || '',
      });
      setPrinterType(settings.printer_config?.type || 'thermal');
    }
  }, [settings]);

  async function handleSave(e) {
    e.preventDefault();
    try {
      await update.mutateAsync({ ...form, printerConfig: { type: printerType } });
      toast.success('Settings saved');
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleToggleManagerRateChange(checked) {
    try {
      await update.mutateAsync({ allowManagerRateChange: checked });
      toast.success(checked ? 'Managers can now change fuel rates' : 'Manager fuel rate access revoked');
    } catch (err) {
      toast.error(err.message);
    }
  }

  if (isLoading) return null;

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title="Settings" description="Company profile, receipt, printer, and permission configuration" />

      <Card>
        <CardHeader><CardTitle>Company Profile</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1"><Label>Pump Name</Label><Input value={form.pumpName} onChange={(e) => setForm({ ...form, pumpName: e.target.value })} /></div>
            <div className="space-y-1"><Label>GST Number</Label><Input value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} /></div>
            <div className="space-y-1"><Label>Address</Label><Textarea rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
            <div className="space-y-1"><Label>Receipt Footer</Label><Textarea rows={2} value={form.receiptFooter} onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })} /></div>
            <div className="space-y-1"><Label>WhatsApp Number (with country code)</Label><Input value={form.whatsappNumber} onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })} placeholder="919999999999" /></div>
            <div className="space-y-1">
              <Label>Default Printer</Label>
              <Select value={printerType} onChange={(e) => setPrinterType(e.target.value)} className="w-48">
                <option value="thermal">Thermal Printer</option>
                <option value="a4">A4 Printer</option>
              </Select>
            </div>
            <Button type="submit" disabled={update.isPending}>
              {update.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save Settings
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Permissions</CardTitle>
          <CardDescription>Control which roles can perform sensitive actions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between rounded-lg border border-border p-3">
            <div>
              <p className="text-sm font-medium">Allow Managers to Change Fuel Rates</p>
              <p className="text-xs text-muted-foreground">Off by default — only Admin can update Petrol/Diesel rates. Turn this on to let Managers update rates too.</p>
            </div>
            <Switch checked={!!settings?.allow_manager_rate_change} onCheckedChange={handleToggleManagerRateChange} disabled={update.isPending} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
