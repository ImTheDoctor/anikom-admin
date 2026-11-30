import { TriangleAlert } from 'lucide-react'
import { useServiceDown } from '@/lib/service-status'

// Глобальный баннер деградации сервиса (503, fail closed)
export function ServiceBanner() {
  const down = useServiceDown()
  if (!down) return null

  return (
    <div className="fixed inset-x-0 top-0 z-50 flex items-center justify-center gap-2 bg-destructive px-4 py-2 text-sm font-medium text-white">
      <TriangleAlert className="size-4" />
      Сервис временно недоступен. Запросы будут повторены автоматически.
    </div>
  )
}
