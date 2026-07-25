import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Sidebar } from '@/components/shared/Sidebar';
import { Topbar } from '@/components/shared/Topbar';
import { useAuth } from '@/context/AuthContext';
import { NAV_BY_ROLE } from '@/lib/navigation';
import { cn } from '@/lib/utils';

export function DashboardLayout({ role }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (user && user.role !== role) {
    // Logged in as a different role — bounce to their own dashboard rather than 403 silently.
    navigate(`/${user.role}/dashboard`, { replace: true });
    return null;
  }

  const current = (NAV_BY_ROLE[role] || []).find((item) => location.pathname.startsWith(item.to));

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar role={role} className="hidden lg:flex" />

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <Sidebar role={role} onNavigate={() => setMobileOpen(false)} className={cn('absolute left-0 top-0 z-50 animate-slide-up')} />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenuClick={() => setMobileOpen(true)} title={current?.label || 'Dashboard'} />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
