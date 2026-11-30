import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  MoreHorizontal,
  ShieldBan,
  ShieldCheck,
  TriangleAlert,
  UserRoundPen,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import type { MouseEvent } from 'react'
import { z } from 'zod'
import { PageHeader } from '@/components/layout/page-header'
import { Stamp } from '@/components/stamp'
import { ApiError } from '@/lib/api'
import {
  activateWebUser,
  deactivateWebUser,
  listWebUsers,
  updateWebUserRole,
  webRoleSchema,
  type WebRole,
  type WebUser,
} from '@/lib/api/admin'
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Field,
  FieldError,
  FieldLabel,
} from '@/components/ui/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

const ROLE_LABEL: Record<WebRole, string> = {
  EXPERT: 'EXPERT',
  CLIENT: 'CLIENT',
}

function fullName(user: WebUser) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ')
  return name || '—'
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('ru-RU')
}

type StatusFilter = 'all' | 'active' | 'inactive'

export function WebUsersPage() {
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [roleTarget, setRoleTarget] = useState<WebUser | null>(null)
  const [confirming, setConfirming] = useState<WebUser | null>(null)
  const queryClient = useQueryClient()

  const list = useQuery({
    queryKey: ['web-users', page],
    queryFn: () => listWebUsers(page),
  })

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['web-users'] })

  const toggleActive = useMutation({
    mutationFn: (user: WebUser) =>
      user.isActive
        ? deactivateWebUser(user.id)
        : activateWebUser(user.id),
    onSuccess: (updated) => {
      toast.success(
        updated.isActive
          ? `${updated.email} разблокирован`
          : `${updated.email} заблокирован — сессии отозваны`,
      )
      void invalidate()
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        toast.error(error.messages[0] ?? 'Не удалось изменить статус')
      }
    },
  })

  // Бэкенд фильтров не отдаёт — фильтруем текущую страницу (TODO: query-параметр)
  const rows = (list.data?.users ?? []).filter((user) =>
    statusFilter === 'all'
      ? true
      : statusFilter === 'active'
        ? user.isActive
        : !user.isActive,
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Пользователи сайта"
        description="Регистрация самостоятельная (OTP на сайте) · здесь роль и блокировки"
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Tabs
          value={statusFilter}
          onValueChange={(v) => setStatusFilter(v as StatusFilter)}
        >
          <TabsList>
            <TabsTrigger value="all">Все</TabsTrigger>
            <TabsTrigger value="active">Активные</TabsTrigger>
            <TabsTrigger value="inactive">Заблокированные</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <p className="text-sm text-muted-foreground">
        {list.data
          ? `Всего: ${list.data.total} · страница ${list.data.page} из ${list.data.totalPages}`
          : 'Реестр веб-аккаунтов'}
      </p>

      {list.isError && (
        <Alert variant="destructive">
          <TriangleAlert />
          <AlertTitle>Не удалось загрузить список</AlertTitle>
          <AlertDescription>
            {list.error instanceof ApiError
              ? list.error.messages[0]
              : 'Проверьте соединение с API'}
          </AlertDescription>
        </Alert>
      )}

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Email</TableHead>
              <TableHead>Имя</TableHead>
              <TableHead>Роль</TableHead>
              <TableHead>Статус</TableHead>
              <TableHead className="text-right">Создан</TableHead>
              <TableHead className="w-1" aria-label="Действия" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.isPending &&
              Array.from({ length: 4 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 6 }).map((_, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-4 w-3/4" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}

            {!list.isPending && !list.isError && rows.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="h-24 text-center text-muted-foreground"
                >
                  {statusFilter === 'all'
                    ? 'Пользователей сайта нет'
                    : statusFilter === 'active'
                      ? 'Активных пользователей на этой странице нет'
                      : 'Заблокированных пользователей на этой странице нет'}
                </TableCell>
              </TableRow>
            )}

            {rows.map((user) => (
              <TableRow key={user.id} className={user.isActive ? undefined : 'opacity-70'}>
                <TableCell className="font-medium">{user.email}</TableCell>
                <TableCell className="text-muted-foreground">
                  {fullName(user)}
                </TableCell>
                <TableCell>
                  <Stamp
                    variant={user.role === 'EXPERT' ? 'published' : 'info'}
                  >
                    {ROLE_LABEL[user.role]}
                  </Stamp>
                </TableCell>
                <TableCell>
                  <Stamp variant={user.isActive ? 'info' : 'neutral'}>
                    {user.isActive ? 'Активен' : 'Заблокирован'}
                  </Stamp>
                </TableCell>
                <TableCell className="text-right font-mono text-[13px] tabular-nums text-muted-foreground">
                  {formatDate(user.createdAt)}
                </TableCell>
                <TableCell>
                  <div className="flex justify-end">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Действия с ${user.email}`}
                        >
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        {user.isActive && (
                          <DropdownMenuItem onClick={() => setRoleTarget(user)}>
                            <UserRoundPen />
                            Сменить роль
                          </DropdownMenuItem>
                        )}
                        {user.isActive ? (
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => setConfirming(user)}
                          >
                            <ShieldBan />
                            Блокировать
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem
                            onClick={() => toggleActive.mutate(user)}
                            disabled={toggleActive.isPending}
                          >
                            <ShieldCheck />
                            Разблокировать
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {list.data && list.data.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Назад
          </Button>
          <span className="text-sm text-muted-foreground tabular-nums">
            Стр. {list.data.page} из {list.data.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= list.data.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Далее
          </Button>
        </div>
      )}

      <RoleDialog
        user={roleTarget}
        onOpenChange={(open) => {
          if (!open) setRoleTarget(null)
        }}
        onSaved={() => {
          setRoleTarget(null)
          void invalidate()
        }}
      />

      <ConfirmBlockDialog
        user={confirming}
        onOpenChange={(open) => {
          if (!open) setConfirming(null)
        }}
        onConfirmed={() => {
          if (confirming) toggleActive.mutate(confirming)
          setConfirming(null)
        }}
        pending={toggleActive.isPending}
      />
    </div>
  )
}

function RoleDialog({

  user,
  onOpenChange,
  onSaved,
}: {
  user: WebUser | null
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}) {
  const form = useForm<z.infer<typeof webRoleSchema>>({
    resolver: zodResolver(webRoleSchema),
    defaultValues: { role: user?.role ?? 'CLIENT' },
  })

  const [lastId, setLastId] = useState<string | null>(null)
  if (user && user.id !== lastId) {
    setLastId(user.id)
    form.reset({ role: user.role })
  }

  const mutation = useMutation({
    mutationFn: (values: z.infer<typeof webRoleSchema>) =>
      updateWebUserRole(user?.id ?? '', values.role),
    onSuccess: (updated) => {
      toast.success(`Роль ${updated.email} → ${updated.role}`)
      form.reset()
      onSaved()
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        form.setError('root', {
          message: error.messages[0] ?? 'Не удалось сменить роль',
        })
      }
    },
  })

  return (
    <Dialog open={user !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Сменить роль</DialogTitle>
          <DialogDescription className="truncate">
            {user?.email} · email не редактируется
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
          className="space-y-4"
        >
          <Field data-invalid={!!form.formState.errors.role}>
            <FieldLabel htmlFor="web-role">Роль</FieldLabel>
            <Select
              value={form.watch('role')}
              onValueChange={(v) => form.setValue('role', v as WebRole)}
            >
              <SelectTrigger id="web-role" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CLIENT">CLIENT</SelectItem>
                <SelectItem value="EXPERT">EXPERT</SelectItem>
              </SelectContent>
            </Select>
            {form.formState.errors.role && (
              <FieldError>{form.formState.errors.role.message}</FieldError>
            )}
          </Field>
          {form.formState.errors.root && (
            <p className="text-sm text-destructive">
              {form.formState.errors.root.message}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Отмена
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              Сохранить
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function ConfirmBlockDialog({
  user,
  onOpenChange,
  onConfirmed,
  pending,
}: {
  user: WebUser | null
  onOpenChange: (open: boolean) => void
  onConfirmed: () => void
  pending: boolean
}) {
  return (
    <AlertDialog open={user !== null} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {user?.isActive ? 'Заблокировать' : 'Разблокировать'}{' '}
            {user?.email}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            {user?.isActive
              ? 'Все активные сессии пользователя будут отозваны мгновенно; вход по OTP будет отклонён.'
              : 'Пользователь снова сможет входить на сайт по OTP.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Отмена</AlertDialogCancel>
          <AlertDialogAction
            className={user?.isActive ? 'bg-destructive text-white hover:bg-destructive/90' : undefined}
            onClick={(event: MouseEvent<HTMLButtonElement>) => {
              event.preventDefault()
              onConfirmed()
            }}
            disabled={pending}
          >
            {user?.isActive ? 'Заблокировать' : 'Разблокировать'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
