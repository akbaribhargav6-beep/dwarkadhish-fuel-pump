import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from './client';

export function useNozzles(params) {
  return useQuery({ queryKey: ['nozzles', params], queryFn: () => apiClient.get('/nozzles', { params }).then((r) => r.data) });
}

export function useCreateNozzle() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (payload) => apiClient.post('/nozzles', payload), onSuccess: () => qc.invalidateQueries({ queryKey: ['nozzles'] }) });
}

export function useUpdateNozzle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }) => apiClient.put(`/nozzles/${id}`, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['nozzles'] }),
  });
}

export function useDeleteNozzle() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id) => apiClient.delete(`/nozzles/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ['nozzles'] }) });
}
