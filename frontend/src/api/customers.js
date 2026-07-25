import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from './client';

export function useCustomers(params) {
  return useQuery({ queryKey: ['customers', params], queryFn: () => apiClient.get('/customers', { params }).then((r) => r.data) });
}

export function useCustomer(id) {
  return useQuery({ queryKey: ['customers', id], queryFn: () => apiClient.get(`/customers/${id}`).then((r) => r.data), enabled: !!id });
}

export function useCustomerLedger(id) {
  return useQuery({
    queryKey: ['customer-ledger', id],
    queryFn: () => apiClient.get(`/customers/${id}/ledger`).then((r) => r.data),
    enabled: !!id,
  });
}

export function useOutstandingReport() {
  return useQuery({ queryKey: ['customers', 'outstanding-report'], queryFn: () => apiClient.get('/customers/outstanding-report').then((r) => r.data) });
}

export function useCreateCustomer() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (payload) => apiClient.post('/customers', payload), onSuccess: () => qc.invalidateQueries({ queryKey: ['customers'] }) });
}

export function useUpdateCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }) => apiClient.put(`/customers/${id}`, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['customers'] }),
  });
}

export function useDeleteCustomer() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id) => apiClient.delete(`/customers/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ['customers'] }) });
}

export function useAddCreditTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ customerId, ...payload }) => apiClient.post(`/customers/${customerId}/transactions`, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['customers'] });
      qc.invalidateQueries({ queryKey: ['customer-ledger'] });
      qc.invalidateQueries({ queryKey: ['pending-credit-total'] });
      qc.invalidateQueries({ queryKey: ['todays-credit-entries'] });
    },
  });
}

/** Today's credit given by me that hasn't been tied to a submitted Daily Entry yet — feeds the read-only Credit Given box. */
export function usePendingCreditTotal(date) {
  return useQuery({
    queryKey: ['pending-credit-total', date],
    queryFn: () => apiClient.get('/customers/credit/pending-total', { params: { date } }).then((r) => r.data),
    refetchInterval: 15_000,
  });
}

export function useTodaysCreditEntries(date) {
  return useQuery({
    queryKey: ['todays-credit-entries', date],
    queryFn: () => apiClient.get('/customers/credit/today', { params: { date } }).then((r) => r.data),
  });
}
