import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  MoreHorizontal,
  Plus,
  PowerOff,
  RotateCcw,
  TriangleAlert,
  UserRoundPen,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { PageHeader } from '@/components/layout/page-header'
import { useMeValue } from '@/components/layout/protected-layout'
import { Stamp } from '@/components/stamp'
import { ApiError } from '@/lib/api'
import {
  createAdminSchema,
  deactivateAdminUser,
  activateAdminUser,
  createAdminUser,
  listAdminUsers,
  updateAdminSchema,
  updateAdminUser,
  type AdminRole,
  type AdminUser,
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
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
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

const ROLE_LABEL: Record<AdminRole, string> = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  EDITOR: 'EDITOR',
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('ru-RU')
}

type StatusFilter = 'all' | 'active' | 'inactive'

export function AdminsPage() {
  const me = useMeValue()
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [createOpen, setCreateOpen] = useState(false)
  const [editing, setEditing] = useState<AdminUser | null>(null)
  const [confirming, setConfirming] = useState<AdminUser | null>(null)

  const list = useQuery({
    queryKey: ['admin-users', page],
    queryFn: () => listAdminUsers(page),
  })

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['admin-users'] })

  const toggleActive = useMutation({
    mutationFn: (user: AdminUser) =>
      user.isActive
        ? deactivateAdminUser(user.id)
        : activateAdminUser(user.id),
    onSuccess: (updated) => {
      toast.success(
        updated.isActive
          ? `${updated.email} реактивирован`
          : `${updated.email} деактивирован — сессии отозваны`,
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
        title="Админы"
        description="Учётные записи операторов панели · доступ по OTP"
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Tabs
          value={statusFilter}
          onValueChange={(v) => setStatusFilter(v as StatusFilter)}
        >
          <TabsList>
            <TabsTrigger value="all">Все</TabsTrigger>
            <TabsTrigger value="active">Активные</TabsTrigger>
            <TabsTrigger value="inactive">Деактивированные</TabsTrigger>
          </TabsList>
        </Tabs>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus />
          Создать админа
        </Button>
      </div>

      <p className="text-sm text-muted-foreground">
        {list.data
          ? `Всего: ${list.data.total} · страница ${list.data.page} из ${list.data.totalPages}`
          : 'Реестр учётных записей'}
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
                  {Array.from({ length: 5 }).map((_, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-4 w-3/4" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}

            {!list.isPending && !list.isError && rows.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="h-24 text-center text-muted-foreground"
                >
                  {statusFilter === 'all'
                    ? 'Админов нет — создайте первую учётную запись'
                    : statusFilter === 'active'
                      ? 'Активных админов на этой странице нет'
                      : 'Деактивированных админов на этой странице нет'}
                </TableCell>
              </TableRow>
            )}

            {rows.map((user) => {
              const isSelf = user.id === me.id
              return (
                <TableRow key={user.id} className={user.isActive ? undefined : 'opacity-70'}>
                  <TableCell className="font-medium">
                    <span className="flex items-center gap-2">
                      {user.email}
                      {isSelf && <Stamp variant="published">Это вы</Stamp>}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Stamp variant={user.role === 'SUPER_ADMIN' ? 'published' : 'info'}>
                      {ROLE_LABEL[user.role]}
                    </Stamp>
                  </TableCell>
                  <TableCell>
                    <Stamp variant={user.isActive ? 'info' : 'neutral'}>
                      {user.isActive ? 'Активен' : 'Деактивирован'}
                    </Stamp>
                  </TableCell>
                  <TableCell className="text-right font-mono text-[13px] tabular-nums text-muted-foreground">
                    {formatDate(user.createdAt)}
                  </TableCell>
                  <TableCell>
                    {!isSelf && (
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
                              <DropdownMenuItem onClick={() => setEditing(user)}>
                                <UserRoundPen />
                                Изменить
                              </DropdownMenuItem>
                            )}
                            {user.isActive ? (
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() => setConfirming(user)}
                              >
                                <PowerOff />
                                Деактивировать
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem
                                onClick={() => toggleActive.mutate(user)}
                                disabled={toggleActive.isPending}
                              >
                                <RotateCcw />
                                Реактивировать
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      {/* Пагинация total / totalPages */}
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

      <CreateAdminDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={() => {
          setCreateOpen(false)
          void invalidate()
        }}
      />

      <EditAdminDialog
        user={editing}
        onOpenChange={(open) => {
          if (!open) setEditing(null)
        }}
        onSaved={() => {
          setEditing(null)
          void invalidate()
        }}
      />

      <ConfirmDeactivateDialog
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

// ── Создание: email + роль (по умолчанию EDITOR), 409 в форме ────────────

function CreateAdminDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: () => void
}) {
  const form = useForm<z.infer<typeof createAdminSchema>>({
    resolver: zodResolver(createAdminSchema),
    defaultValues: { email: '', role: 'EDITOR' },
  })

  const mutation = useMutation({
    mutationFn: createAdminUser,
    onSuccess: (user) => {
      toast.success(`${user.email} создан — вход по OTP доступен сразу`)
      form.reset()
      onCreated()
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        if (error.status === 409) {
          form.setError('email', { message: error.messages[0] })
          return
        }
        form.setError('root', {
          message: error.messages[0] ?? 'Не удалось создать админа',
        })
      }
    },
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Новый админ</DialogTitle>
          <DialogDescription>
            Email — будущий логин. Письмо не отправляется: аккаунт активен
            сразу и входит через OTP.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
          className="space-y-4"
        >
          <FieldGroup>
            <Field data-invalid={!!form.formState.errors.email}>
              <FieldLabel htmlFor="create-email">Email</FieldLabel>
              <Input
                id="create-email"
                type="email"
                placeholder="editor@anikom.dev"
                {...form.register('email')}
              />
              {form.formState.errors.email && (
                <FieldError>{form.formState.errors.email.message}</FieldError>
              )}
            </Field>
            <Field>
              <FieldLabel htmlFor="create-role">Роль</FieldLabel>
              <Select
                value={form.watch('role')}
                onValueChange={(v) =>
                  form.setValue('role', v as AdminRole)
                }
              >
                <SelectTrigger id="create-role" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EDITOR">EDITOR</SelectItem>
                  <SelectItem value="SUPER_ADMIN">SUPER_ADMIN</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </FieldGroup>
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
              Создать
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ── Редактирование: email и/или роль, self-ошибки сервера в форме ────────

function EditAdminDialog({
  user,
  onOpenChange,
  onSaved,
}: {
  user: AdminUser | null
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}) {
  const form = useForm<z.infer<typeof updateAdminSchema>>({
    resolver: zodResolver(updateAdminSchema),
    defaultValues: { email: user?.email ?? '', role: user?.role ?? 'EDITOR' },
  })

  // Ре-синхронизация при открытии другой строки
  const [lastId, setLastId] = useState<string | null>(null)
  if (user && user.id !== lastId) {
    setLastId(user.id)
    form.reset({ email: user.email, role: user.role })
  }

  const mutation = useMutation({
    mutationFn: (values: z.infer<typeof updateAdminSchema>) =>
      updateAdminUser(user?.id ?? '', values),
    onSuccess: () => {
      toast.success('Изменения сохранены')
      form.reset()
      onSaved()
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        // Частные сообщения сервера полезны в UI: self-email, self-понижение,
        // занятый email, последний SUPER_ADMIN
        const message = error.messages[0] ?? 'Не удалось сохранить'
        if (error.status === 409) {
          if (/email/i.test(message)) {
            form.setError('email', { message })
          } else {
            form.setError('role', { message })
          }
          return
        }
        form.setError('root', { message })
      }
    },
  })

  return (
    <Dialog
      open={user !== null}
      onOpenChange={onOpenChange}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Изменить админа</DialogTitle>
          <DialogDescription>
            Email — логин для входа по OTP. Активность меняется отдельным
            действием.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
          className="space-y-4"
        >
          <FieldGroup>
            <Field data-invalid={!!form.formState.errors.email}>
              <FieldLabel htmlFor="edit-email">Email</FieldLabel>
              <Input
                id="edit-email"
                type="email"
                {...form.register('email')}
              />
              {form.formState.errors.email && (
                <FieldError>{form.formState.errors.email.message}</FieldError>
              )}
            </Field>
            <Field data-invalid={!!form.formState.errors.role}>
              <FieldLabel htmlFor="edit-role">Роль</FieldLabel>
              <Select
                value={form.watch('role')}
                onValueChange={(v) =>
                  form.setValue('role', v as AdminRole)
                }
              >
                <SelectTrigger id="edit-role" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EDITOR">EDITOR</SelectItem>
                  <SelectItem value="SUPER_ADMIN">SUPER_ADMIN</SelectItem>
                </SelectContent>
              </Select>
              {form.formState.errors.role && (
                <FieldError>{form.formState.errors.role.message}</FieldError>
              )}
            </Field>
          </FieldGroup>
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

// ── Подтверждение деактивации: сессии админа умирают мгновенно ───────────

function ConfirmDeactivateDialog({
  user,
  onOpenChange,
  onConfirmed,
  pending,
}: {
  user: AdminUser | null
  onOpenChange: (open: boolean) => void
  onConfirmed: () => void
  pending: boolean
}) {
  return (
    <AlertDialog open={user !== null} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Деактивировать {user?.email}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Все активные сессии этого админа будут отозваны мгновенно — его
            куки перестанут работать. Аккаунт можно реактивировать позже;
            удаления нет.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Отмена</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-white hover:bg-destructive/90"
            onClick={(event) => {
              event.preventDefault()
              onConfirmed()
            }}
            disabled={pending}
          >
            Деактивировать
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

