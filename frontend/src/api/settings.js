import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from './client';

export function useSettings() {
  return useQuery({ queryKey: ['settings'], queryFn: () => apiClient.get('/settings').then((r) => r.data) });
}

export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (payload) => apiClient.put('/settings', payload), onSuccess: () => qc.invalidateQueries({ queryKey: ['settings'] }) });
}
