import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ApiError } from '@/lib/api'
import {
  fetchMe,
  logout as logoutRequest,
  otpRequest as otpRequestApi,
  otpVerify as otpVerifyApi,
  type AdminMe,
} from '@/lib/api/admin'

// Сессия — единственный источник правды: 200 → админ, 401 → null (гость)
export function useMe() {
  return useQuery<AdminMe | null>({
    queryKey: ['me'],
    queryFn: async () => {
      try {
        return await fetchMe()
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null
        throw error
      }
    },
    staleTime: 60_000,
    retry: false,
  })
}

export function useLogout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: logoutRequest,
    onSettled: () => {
      // 204 и 401 считаем выходом выполненным
      queryClient.setQueryData(['me'], null)
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' })
      toast.success('Вы вышли из системы')
    },
  })
}

export function useOtpRequest() {
  return useMutation({
    mutationFn: (email: string) => otpRequestApi(email),
  })
}

export function useOtpVerify() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ email, code }: { email: string; code: string }) =>
      otpVerifyApi(email, code),
    onSuccess: async () => {
      // Set-Cookie уже поставлен браузером — подтягиваем профиль и чистим гостевые кэши
      await queryClient.invalidateQueries({ queryKey: ['me'] })
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' })
    },
  })
}
