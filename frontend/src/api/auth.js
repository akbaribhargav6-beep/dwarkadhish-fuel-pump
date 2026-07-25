import { useQuery } from '@tanstack/react-query';
import apiClient from './client';

/**
 * Fresh copy of the logged-in user's profile — unlike the cached AuthContext user (set once
 * at login), this refetches so admin/manager changes to an operator's standing assignment
 * (default shift, fuel-rate permission) show up without the operator having to log out/in.
 */
export function useCurrentUser() {
  return useQuery({
    queryKey: ['auth', 'me'],
    queryFn: () => apiClient.get('/auth/me').then((r) => r.data),
    enabled: !!localStorage.getItem('fse_token'),
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });
}
