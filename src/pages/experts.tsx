import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowUpRight,
  MoreHorizontal,
  Plus,
  Search,
  Trash2,
  TriangleAlert,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { PageHeader } from '@/components/layout/page-header'
import { Stamp } from '@/components/stamp'
import { ApiError } from '@/lib/api'
import {
  DIRECTION_LABEL,
  EXPERT_DIRECTIONS,
  deleteExpertProfile,
  listExpertProfiles,
  type ExpertDirection,
  type ExpertProfileListItem,
} from '@/lib/api/admin'
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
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
import {
  ConfirmDeleteDialog,
  ExpertProfileFormDialog,
} from '@/pages/expert-profile-form'

const PAGE_SIZE = 20

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('ru-RU')
}

export function ExpertsPage() {
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [direction, setDirection] = useState<'all' | ExpertDirection>('all')
  const [createOpen, setCreateOpen] = useState(false)
  const [deleting, setDeleting] = useState<ExpertProfileListItem | null>(null)

  // Дебаунс поиска — серверный query-параметр, не клиентский фильтр
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const list = useQuery({
    queryKey: ['expert-profiles', page, search, direction],
    queryFn: () =>
      listExpertProfiles({
        page,
        pageSize: PAGE_SIZE,
        search: search || undefined,
        direction: direction === 'all' ? undefined : direction,
      }),
  })

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['expert-profiles'] })

  const remove = useMutation({
    mutationFn: deleteExpertProfile,
    onSuccess: () => {
      toast.success(`Профиль «${deleting?.slug}» удалён — вместе с сертификатами`)
      setDeleting(null)
      void invalidate()
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        toast.error(error.messages[0] ?? 'Не удалось удалить профиль')
      }
    },
  })

  const totalPages = list.data
    ? Math.max(1, Math.ceil(list.data.total / list.data.pageSize))
    : 1

  return (
    <div className="space-y-6">
      <PageHeader
        title="Эксперты"
        description="Роспись специалистов центра · контент hy / en / ru"
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value)
                setPage(1)
              }}
              placeholder="Имя или slug"
              className="w-56 pl-8"
            />
          </div>
          <Select
            value={direction}
            onValueChange={(v) => {
              setDirection(v as 'all' | ExpertDirection)
              setPage(1)
            }}
          >
            <SelectTrigger className="w-64">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все направления</SelectItem>
              {EXPERT_DIRECTIONS.map((d) => (
                <SelectItem key={d} value={d}>
                  {DIRECTION_LABEL[d]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus />
          Создать эксперта
        </Button>
      </div>

      <p className="text-sm text-muted-foreground">
        {list.data
          ? `Всего: ${list.data.total} · страница ${list.data.page} из ${totalPages}`
          : 'Реестр профилей'}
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
              <TableHead className="w-14">№</TableHead>
              <TableHead>Эксперт</TableHead>
              <TableHead>Направления</TableHead>
              <TableHead className="text-right">Сертификаты</TableHead>
              <TableHead className="text-right">Обновлён</TableHead>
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

            {!list.isPending && !list.isError && list.data?.items.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="h-24 text-center text-muted-foreground"
                >
                  {search || direction !== 'all'
                    ? 'Под фильтры ничего не подошло'
                    : 'Экспертов нет — создайте первый профиль'}
                </TableCell>
              </TableRow>
            )}

            {list.data?.items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-mono text-[13px] tabular-nums text-muted-foreground">
                  {item.sortOrder}
                </TableCell>
                <TableCell>
                  <Link
                    to={`/experts/${item.id}`}
                    className="group flex flex-col gap-0.5"
                  >
                    <span className="font-medium underline-offset-4 group-hover:underline">
                      {item.name.ru}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {item.name.hy} · <span className="font-mono">{item.slug}</span>
                    </span>
                  </Link>
                </TableCell>
                <TableCell>
                  <span className="flex flex-wrap gap-1">
                    {item.directions.map((d) => (
                      <Stamp key={d} variant="neutral">
                        {DIRECTION_LABEL[d]}
                      </Stamp>
                    ))}
                  </span>
                </TableCell>
                <TableCell className="text-right font-mono text-[13px] tabular-nums">
                  {item.certificateCount}
                </TableCell>
                <TableCell className="text-right font-mono text-[13px] tabular-nums text-muted-foreground">
                  {formatDate(item.updatedAt)}
                </TableCell>
                <TableCell>
                  <div className="flex justify-end">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Действия с профилем ${item.name.ru}`}
                        >
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem asChild>
                          <Link to={`/experts/${item.id}`}>
                            <ArrowUpRight />
                            Открыть карточку
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => setDeleting(item)}
                        >
                          <Trash2 />
                          Удалить
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {list.data && totalPages > 1 && (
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
            Стр. {list.data.page} из {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Далее
          </Button>
        </div>
      )}

      <ExpertProfileFormDialog
        open={createOpen}
        profile={null}
        onOpenChange={setCreateOpen}
        onSaved={() => {
          setCreateOpen(false)
          void invalidate()
        }}
      />

      <ConfirmDeleteDialog
        profile={deleting}
        onOpenChange={(open) => {
          if (!open) setDeleting(null)
        }}
        onConfirmed={() => {
          if (deleting) remove.mutate(deleting.id)
        }}
        pending={remove.isPending}
      />
    </div>
  )
}
