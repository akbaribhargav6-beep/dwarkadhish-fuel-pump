import { Navigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

export function RequireAuth({ children }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

export function RequireRole({ roles, children }) {
  const { user } = useAuth();
  if (!user || !roles.includes(user.role)) return <Navigate to={`/${user?.role || 'login'}`} replace />;
  return children;
}
