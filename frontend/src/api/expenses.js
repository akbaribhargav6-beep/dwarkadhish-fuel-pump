import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from './client';

export function useExpenses(params) {
  return useQuery({ queryKey: ['expenses', params], queryFn: () => apiClient.get('/expenses', { params }).then((r) => r.data) });
}

export function useUpdateExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }) => apiClient.put(`/expenses/${id}`, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['expenses'] });
      qc.invalidateQueries({ queryKey: ['day-book'] });
      qc.invalidateQueries({ queryKey: ['daily-entries'] });
    },
  });
}

export function useDeleteExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => apiClient.delete(`/expenses/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['expenses'] });
      qc.invalidateQueries({ queryKey: ['day-book'] });
      qc.invalidateQueries({ queryKey: ['daily-entries'] });
    },
  });
}
