import { useQuery } from '@tanstack/react-query';
import apiClient from './client';

export function useAttendance(params) {
  return useQuery({ queryKey: ['attendance', params], queryFn: () => apiClient.get('/attendance', { params }).then((r) => r.data) });
}

export function useAttendanceSummary(params) {
  return useQuery({
    queryKey: ['attendance-summary', params],
    queryFn: () => apiClient.get('/attendance/summary', { params }).then((r) => r.data),
  });
}
