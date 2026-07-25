import {
  LayoutDashboard, ClipboardCheck, Wallet, BookOpen, FileBarChart, Clock, Users,
  Fuel, Droplets, Boxes, ScrollText, Settings, Gauge, Wallet2, FileClock,
} from 'lucide-react';

export const NAV_BY_ROLE = {
  admin: [
    { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/admin/daily-entry-approval', label: 'Daily Entry', icon: ClipboardCheck },
    { to: '/admin/credit', label: 'Credit (Udhaar Khata)', icon: Wallet },
    { to: '/admin/day-book', label: 'Day Book', icon: BookOpen },
    { to: '/admin/24-hour-report', label: '24-Hour Report', icon: FileClock },
    { to: '/admin/reports', label: 'Reports', icon: FileBarChart },
    { to: '/admin/shifts', label: 'Shift Management', icon: Clock },
    { to: '/admin/employees', label: 'Employee Management', icon: Users },
    { to: '/admin/nozzles', label: 'Nozzle Management', icon: Fuel },
    { to: '/admin/tanks', label: 'Tank Management', icon: Droplets },
    { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
    { to: '/admin/logs', label: 'System Logs', icon: ScrollText },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ],
  manager: [
    { to: '/manager/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/manager/daily-entry-approval', label: 'Daily Entry', icon: ClipboardCheck },
    { to: '/manager/credit', label: 'Credit (Udhaar Khata)', icon: Wallet },
    { to: '/manager/day-book', label: 'Day Book', icon: BookOpen },
    { to: '/manager/24-hour-report', label: '24-Hour Report', icon: FileClock },
    { to: '/manager/reports', label: 'Reports', icon: FileBarChart },
    { to: '/manager/shifts', label: 'Shift Management', icon: Clock },
    { to: '/manager/employees', label: 'Operator Management', icon: Users },
    { to: '/manager/nozzles', label: 'Nozzle Management', icon: Fuel },
    { to: '/manager/tanks', label: 'Tank Management', icon: Droplets },
    { to: '/manager/inventory', label: 'Inventory', icon: Boxes },
  ],
  operator: [
    { to: '/operator/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/operator/daily-entry', label: 'Daily Entry', icon: Gauge },
    { to: '/operator/quick-credit', label: 'Quick Credit Entry', icon: Wallet2 },
    { to: '/operator/attendance', label: 'My Attendance', icon: Clock },
    { to: '/operator/fuel-rates', label: 'Fuel Rates', icon: Fuel, requires: 'can_change_fuel_rate' },
  ],
};
