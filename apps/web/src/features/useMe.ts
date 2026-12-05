import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, isApiError, qk } from '../lib/api';
import { disconnectSocket } from '../lib/socket';

export function useMe() {
  return useQuery({
    queryKey: qk.me,
    queryFn: api.auth.me,
    retry: (count, err) => {
      if (isApiError(err) && err.status === 401) return false;
      return count < 1;
    },
    staleTime: 60_000,
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.auth.logout,
    onSuccess: () => {
      disconnectSocket();
      qc.clear();
    },
  });
}
