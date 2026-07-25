import { useQuery } from '@tanstack/react-query';
import apiClient from './client';

export function useDayBook(date) {
  return useQuery({ queryKey: ['day-book', date], queryFn: () => apiClient.get('/day-book', { params: { date } }).then((r) => r.data) });
}
