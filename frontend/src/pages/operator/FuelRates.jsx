import { PageHeader } from '@/components/shared/PageHeader';
import { RateManagementPanel } from '@/components/shared/RateManagementPanel';
import { useCurrentUser } from '@/api/auth';

export default function FuelRates() {
  const { data: me } = useCurrentUser();

  return (
    <div>
      <PageHeader title="Fuel Rates" description="Petrol and Diesel rates" />
      <RateManagementPanel
        canChangeRate={!!me?.can_change_fuel_rate}
        deniedMessage="You don't have permission to change fuel rates. Ask your admin/manager to enable this under Operator Management."
      />
    </div>
  );
}
