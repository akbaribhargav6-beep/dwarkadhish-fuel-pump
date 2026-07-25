import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from './client';

export function useDailyEntries(params) {
  return useQuery({ queryKey: ['daily-entries', params], queryFn: () => apiClient.get('/daily-entries', { params }).then((r) => r.data) });
}

export function useDailyEntry(id) {
  return useQuery({
    queryKey: ['daily-entries', id],
    queryFn: () => apiClient.get(`/daily-entries/${id}`).then((r) => r.data),
    enabled: !!id,
  });
}

export function useOpeningMeter(nozzleId, fuelType) {
  return useQuery({
    queryKey: ['opening-meter', nozzleId, fuelType],
    queryFn: () => apiClient.get('/daily-entries/opening-meter', { params: { nozzleId, fuelType } }).then((r) => r.data),
    enabled: !!nozzleId,
  });
}

export function useCreateDailyEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => apiClient.post('/daily-entries', payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['daily-entries'] });
      qc.invalidateQueries({ queryKey: ['pending-credit-total'] });
      qc.invalidateQueries({ queryKey: ['todays-credit-entries'] });
    },
  });
}

export function useUpdateDailyEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }) => apiClient.put(`/daily-entries/${id}`, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['daily-entries'] });
      qc.invalidateQueries({ queryKey: ['pending-credit-total'] });
      qc.invalidateQueries({ queryKey: ['todays-credit-entries'] });
    },
  });
}

export function useApproveDailyEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => apiClient.post(`/daily-entries/${id}/approve`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['daily-entries'] }),
  });
}

export function useRejectDailyEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }) => apiClient.post(`/daily-entries/${id}/reject`, { reason }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['daily-entries'] }),
  });
}
