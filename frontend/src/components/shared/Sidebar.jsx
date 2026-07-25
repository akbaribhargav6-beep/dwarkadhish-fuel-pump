import { NavLink } from 'react-router-dom';
import { Fuel } from 'lucide-react';
import { cn } from '@/lib/utils';
import { NAV_BY_ROLE } from '@/lib/navigation';
import { useCurrentUser } from '@/api/auth';

export function Sidebar({ role, onNavigate, className }) {
  const { data: me } = useCurrentUser();
  const items = (NAV_BY_ROLE[role] || []).filter((item) => !item.requires || me?.[item.requires]);
  return (
    <aside className={cn('flex h-full w-64 flex-col bg-sidebar text-sidebar-foreground', className)}>
      <div className="flex items-center gap-2 px-5 py-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
          <Fuel className="h-4.5 w-4.5 text-primary-foreground" />
        </div>
        <div>
          <p className="text-sm font-semibold leading-tight">Fuel Station ERP</p>
          <p className="text-[11px] capitalize text-sidebar-foreground/60">{role} panel</p>
        </div>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-sidebar-foreground/80 hover:bg-white/10 hover:text-sidebar-foreground'
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
