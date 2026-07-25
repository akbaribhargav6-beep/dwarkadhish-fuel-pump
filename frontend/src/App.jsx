import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthLayout } from '@/layouts/AuthLayout';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { RequireAuth, RequireRole } from '@/components/shared/RoleGuard';
import { useAuth } from '@/context/AuthContext';

import Login from '@/pages/auth/Login';
import NotFound from '@/pages/NotFound';

import OperatorDashboard from '@/pages/operator/Dashboard';
import DailyEntry from '@/pages/operator/DailyEntry';
import QuickCredit from '@/pages/operator/QuickCredit';
import OperatorAttendance from '@/pages/operator/Attendance';
import OperatorFuelRates from '@/pages/operator/FuelRates';

import SharedDashboard from '@/pages/shared/Dashboard';
import DailyEntryApproval from '@/pages/shared/DailyEntryApproval';
import Credit from '@/pages/shared/Credit';
import DayBook from '@/pages/shared/DayBook';
import ConsolidatedReport from '@/pages/shared/ConsolidatedReport';
import Reports from '@/pages/shared/Reports';
import Shifts from '@/pages/shared/Shifts';
import Employees from '@/pages/shared/Employees';
import Nozzles from '@/pages/shared/Nozzles';
import Tanks from '@/pages/shared/Tanks';
import Inventory from '@/pages/shared/Inventory';

import SystemLogs from '@/pages/admin/SystemLogs';
import Settings from '@/pages/admin/Settings';

function RootRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={`/${user.role}/dashboard`} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />

      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
      </Route>

      {/* Admin */}
      <Route
        path="/admin"
        element={
          <RequireAuth>
            <RequireRole roles={['admin']}><DashboardLayout role="admin" /></RequireRole>
          </RequireAuth>
        }
      >
        <Route path="dashboard" element={<SharedDashboard />} />
        <Route path="daily-entry-approval" element={<DailyEntryApproval />} />
        <Route path="credit" element={<Credit />} />
        <Route path="day-book" element={<DayBook />} />
        <Route path="24-hour-report" element={<ConsolidatedReport />} />
        <Route path="reports" element={<Reports />} />
        <Route path="shifts" element={<Shifts />} />
        <Route path="employees" element={<Employees />} />
        <Route path="nozzles" element={<Nozzles />} />
        <Route path="tanks" element={<Tanks />} />
        <Route path="inventory" element={<Inventory />} />
        <Route path="logs" element={<SystemLogs />} />
        <Route path="settings" element={<Settings />} />
        <Route index element={<Navigate to="dashboard" replace />} />
      </Route>

      {/* Manager */}
      <Route
        path="/manager"
        element={
          <RequireAuth>
            <RequireRole roles={['manager']}><DashboardLayout role="manager" /></RequireRole>
          </RequireAuth>
        }
      >
        <Route path="dashboard" element={<SharedDashboard />} />
        <Route path="daily-entry-approval" element={<DailyEntryApproval />} />
        <Route path="credit" element={<Credit />} />
        <Route path="day-book" element={<DayBook />} />
        <Route path="24-hour-report" element={<ConsolidatedReport />} />
        <Route path="reports" element={<Reports />} />
        <Route path="shifts" element={<Shifts />} />
        <Route path="employees" element={<Employees />} />
        <Route path="nozzles" element={<Nozzles />} />
        <Route path="tanks" element={<Tanks />} />
        <Route path="inventory" element={<Inventory />} />
        <Route index element={<Navigate to="dashboard" replace />} />
      </Route>

      {/* Operator */}
      <Route
        path="/operator"
        element={
          <RequireAuth>
            <RequireRole roles={['operator']}><DashboardLayout role="operator" /></RequireRole>
          </RequireAuth>
        }
      >
        <Route path="dashboard" element={<OperatorDashboard />} />
        <Route path="daily-entry" element={<DailyEntry />} />
        <Route path="quick-credit" element={<QuickCredit />} />
        <Route path="attendance" element={<OperatorAttendance />} />
        <Route path="fuel-rates" element={<OperatorFuelRates />} />
        <Route index element={<Navigate to="dashboard" replace />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
