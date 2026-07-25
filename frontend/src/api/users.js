import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from './client';

export function useUsers(params) {
  return useQuery({ queryKey: ['users', params], queryFn: () => apiClient.get('/users', { params }).then((r) => r.data) });
}

export function useUser(id) {
  return useQuery({ queryKey: ['users', id], queryFn: () => apiClient.get(`/users/${id}`).then((r) => r.data), enabled: !!id });
}

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (payload) => apiClient.post('/users', payload), onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }) });
}

export function useUpdateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }) => apiClient.put(`/users/${id}`, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}

export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id) => apiClient.delete(`/users/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }) });
}

export function useResetPassword() {
  return useMutation({ mutationFn: ({ id, password }) => apiClient.post(`/users/${id}/reset-password`, { password }) });
}

export function useUpdateAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }) => apiClient.post(`/users/${id}/assignment`, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] });
      qc.invalidateQueries({ queryKey: ['nozzles'] });
    },
  });
}

export function useUploadUserPhoto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, file }) => {
      const form = new FormData();
      form.append('photo', file);
      return apiClient.post(`/users/${id}/photo`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}

export function useSalaries(employeeId) {
  return useQuery({
    queryKey: ['salaries', employeeId],
    queryFn: () => apiClient.get(`/users/${employeeId}/salaries`).then((r) => r.data),
    enabled: !!employeeId,
  });
}

export function useUpsertSalary() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ employeeId, ...payload }) => apiClient.post(`/users/${employeeId}/salaries`, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['salaries'] }),
  });
}
