import { QueryClient } from '@tanstack/react-query'

// Отдельный модуль, чтобы api.ts и main.tsx ссылались на один инстанс без циклов
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})
