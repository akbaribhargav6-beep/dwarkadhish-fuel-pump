import { Outlet } from 'react-router-dom';
import { Fuel } from 'lucide-react';
import { ThemeToggle } from '@/components/shared/ThemeToggle';

export function AuthLayout() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary">
            <Fuel className="h-6 w-6 text-primary-foreground" />
          </div>
          <h1 className="text-xl font-semibold">Fuel Station ERP</h1>
          <p className="text-sm text-muted-foreground">Sign in to continue</p>
        </div>
        <Outlet />
      </div>
    </div>
  );
}
