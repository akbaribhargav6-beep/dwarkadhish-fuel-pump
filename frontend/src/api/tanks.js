import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from './client';

export function useTanks() {
  return useQuery({ queryKey: ['tanks'], queryFn: () => apiClient.get('/tanks').then((r) => r.data) });
}

export function useTankPurchases(tankId) {
  return useQuery({
    queryKey: ['tank-purchases', tankId],
    queryFn: () => apiClient.get(`/tanks/${tankId}/purchases`).then((r) => r.data),
    enabled: !!tankId,
  });
}

export function useCurrentRates() {
  return useQuery({ queryKey: ['fuel-rates', 'current'], queryFn: () => apiClient.get('/tanks/rates/current').then((r) => r.data) });
}

export function useRateHistory(fuelType) {
  return useQuery({
    queryKey: ['fuel-rates', 'history', fuelType],
    queryFn: () => apiClient.get('/tanks/rates/history', { params: { fuelType } }).then((r) => r.data),
  });
}

export function useCreateTank() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (payload) => apiClient.post('/tanks', payload), onSuccess: () => qc.invalidateQueries({ queryKey: ['tanks'] }) });
}

export function useUpdateTank() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }) => apiClient.put(`/tanks/${id}`, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tanks'] }),
  });
}

export function useDeleteTank() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id) => apiClient.delete(`/tanks/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ['tanks'] }) });
}

export function useAddTankPurchase() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ tankId, ...payload }) => apiClient.post(`/tanks/${tankId}/purchases`, payload),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tanks'] }); qc.invalidateQueries({ queryKey: ['tank-purchases'] }); },
  });
}

export function useSetRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => apiClient.post('/tanks/rates', payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fuel-rates'] }),
  });
}
