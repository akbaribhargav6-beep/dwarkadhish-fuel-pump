import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from './client';

export function useInventoryItems(params) {
  return useQuery({ queryKey: ['inventory', params], queryFn: () => apiClient.get('/inventory', { params }).then((r) => r.data) });
}

export function useInventoryTransactions(params) {
  return useQuery({
    queryKey: ['inventory-transactions', params],
    queryFn: () => apiClient.get('/inventory/transactions', { params }).then((r) => r.data),
  });
}

export function useCreateInventoryItem() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (payload) => apiClient.post('/inventory', payload), onSuccess: () => qc.invalidateQueries({ queryKey: ['inventory'] }) });
}

export function useUpdateInventoryItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }) => apiClient.put(`/inventory/${id}`, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['inventory'] }),
  });
}

export function useDeleteInventoryItem() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id) => apiClient.delete(`/inventory/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ['inventory'] }) });
}

export function usePurchaseInventory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }) => apiClient.post(`/inventory/${id}/purchase`, payload),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['inventory'] }); qc.invalidateQueries({ queryKey: ['inventory-transactions'] }); },
  });
}
