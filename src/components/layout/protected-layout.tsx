import {
  createContext,
  useContext,
  type ReactNode,
} from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useMe } from '@/features/auth'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { TopBand } from '@/components/layout/top-band'
import { PageHeader } from '@/components/layout/page-header'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import type { AdminMe, AdminRole } from '@/lib/api/admin'

const MeContext = createContext<AdminMe | null>(null)

// Роль текущего оператора (доступно внутри защищённых маршрутов)
export function useMeValue(): AdminMe {
  const me = useContext(MeContext)
  if (!me) throw new Error('useMeValue вне защищённого маршрута')
  return me
}

export function ProtectedLayout() {
  const { data: me, isPending } = useMe()

  // Бутстрап сессии: /me при старте приложения
  if (isPending) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-muted/40">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  // 401 при старте → гость
  if (!me) {
    return <Navigate to="/login" replace />
  }

  return (
    <MeContext.Provider value={me}>
      <SidebarProvider>
        <TopBand me={me} />
        <AppSidebar me={me} />
        <SidebarInset className="min-h-[calc(100svh-60px)]">
          <main className="flex-1 space-y-6 p-6 lg:p-10">
            <Outlet />
          </main>
        </SidebarInset>
      </SidebarProvider>
    </MeContext.Provider>
  )
}

// Роут-гард по роли: сервер всё равно проверит (fail closed)
export function RequireRole({
  role,
  children,
}: {
  role: AdminRole
  children: ReactNode
}) {
  const me = useMeValue()

  if (me.role !== role) {
    return (
      <div className="space-y-6">
        <PageHeader title="Недостаточно прав" />
        <Alert variant="destructive">
          <AlertTitle>Доступ только для SUPER_ADMIN</AlertTitle>
          <AlertDescription>
            Ваша роль — {me.role}. Разделы управления аккаунтами доступны
            только суперадминистратору.
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return children
}
