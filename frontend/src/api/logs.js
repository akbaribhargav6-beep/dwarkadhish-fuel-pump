import { useQuery } from '@tanstack/react-query';
import apiClient from './client';

export function useLogs(params) {
  return useQuery({ queryKey: ['logs', params], queryFn: () => apiClient.get('/logs', { params }) });
}
