import { useQuery } from '@tanstack/react-query';
import apiClient from './client';

export function useDashboard(date) {
  return useQuery({
    queryKey: ['dashboard', date],
    queryFn: () => apiClient.get('/dashboard', { params: { date } }).then((r) => r.data),
    refetchInterval: 60_000,
  });
}
