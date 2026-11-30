import { CalendarClock, TriangleAlert } from 'lucide-react'
import { PageHeader } from '@/components/layout/page-header'
import { Stamp } from '@/components/stamp'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

type RequestRow = {
  id: number
  code: string
  applicant: string
  subject: string
  stage: 'new' | 'review' | 'expert' | 'published' | 'overdue'
  due: string
  changedAt?: string
}

// Демонстрационные данные — заменить на GET /requests через src/lib/api.ts
const DEMO_ROWS: RequestRow[] = [
  { id: 1, code: 'Z-2026-0117', applicant: 'Араик Мартиросян', subject: 'Автотехническая экспертиза', stage: 'review', due: '02.12.2026', changedAt: '14:32' },
  { id: 2, code: 'Z-2026-0118', applicant: 'Гаянэ Саргсян', subject: 'Почерковедческая экспертиза', stage: 'published', due: '28.11.2026' },
  { id: 3, code: 'Z-2026-0119', applicant: 'Тигран Петросян', subject: 'Строительно-техническая экспертиза', stage: 'expert', due: '05.12.2026' },
  { id: 4, code: 'Z-2026-0120', applicant: 'Ашот Аванесов', subject: 'Товароведческая экспертиза', stage: 'new', due: '09.12.2026' },
  { id: 5, code: 'Z-2026-0121', applicant: 'Мариам Ованесян', subject: 'Компьютерная экспертиза', stage: 'overdue', due: '12.11.2026' },
  { id: 6, code: 'Z-2026-0122', applicant: 'Левон Абрамян', subject: 'Оценочная экспертиза', stage: 'new', due: '15.12.2026' },
]

const STAGE_STAMPS: Record<RequestRow['stage'], { label: string; variant: 'neutral' | 'review' | 'published' | 'overdue' }> = {
  new: { label: 'Новая', variant: 'neutral' },
  review: { label: 'На рецензии', variant: 'review' },
  expert: { label: 'У эксперта', variant: 'neutral' },
  published: { label: 'Опубликована', variant: 'published' },
  overdue: { label: 'Просрочена', variant: 'overdue' },
}

// Демонстрационные сводки — заменить на метрики API
const KPI = [
  { value: '42', label: 'Заявок за месяц', alert: false },
  { value: '17', label: 'В работе', alert: false },
  { value: '31', label: 'Опубликовано', alert: false },
  { value: '3', label: 'Просрочено', alert: true },
]

// Демонстрационные отметки ревью — заменить на данные API
const REVIEW_NOTES = [
  { row: 5, text: 'Срок пропущен — связаться с заявителем', changed: true },
  { row: 2, text: 'Заключение подписано, ожидает выгрузки', changed: false },
  { row: 1, text: 'Назначен эксперт Аванесов А.', changed: false },
]

export function DashboardPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Протокол заявок"
        description="Ежедневный реестр обращений · 14 ноября 2026"
      />

      {/* KPI-полоса реестра: одна hairline-полоса, не карточки */}
      <div className="grid grid-cols-2 divide-border border-y md:grid-cols-4 md:divide-x">
        {KPI.map((kpi) => (
          <div key={kpi.label} className="px-1 py-4 md:px-6 md:first:pl-0 md:last:pr-0">
            <div
              className={`font-mono text-[26px] font-semibold tabular-nums ${
                kpi.alert ? 'text-destructive' : 'text-foreground'
              }`}
            >
              {kpi.value}
            </div>
            <div className="mt-1 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
              {kpi.label}
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-start gap-8">
        {/* Реестр заявок */}
        <div className="min-w-0 flex-1 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              Сортировка по дате поступления
            </p>
            <p className="hidden text-xs text-muted-foreground sm:block">
              Демонстрационные данные · подключите API
            </p>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-14">№</TableHead>
                  <TableHead>Идентификатор</TableHead>
                  <TableHead>Заявитель</TableHead>
                  <TableHead className="hidden sm:table-cell">Предмет экспертизы</TableHead>
                  <TableHead>Стадия</TableHead>
                  <TableHead className="text-right">Срок</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {DEMO_ROWS.map((row) => (
                  <TableRow
                    key={row.code}
                    className={row.changedAt ? 'bg-warning/5' : undefined}
                  >
                    <TableCell className="font-mono text-[13px] text-muted-foreground tabular-nums">
                      {String(row.id).padStart(2, '0')}
                    </TableCell>
                    <TableCell className="font-mono text-[13px] tabular-nums">
                      {row.code}
                      {row.changedAt && (
                        <Stamp variant="changed" className="ml-2">
                          Изменено {row.changedAt}
                        </Stamp>
                      )}
                    </TableCell>
                    <TableCell className="font-medium">{row.applicant}</TableCell>
                    <TableCell className="hidden text-muted-foreground sm:table-cell">
                      {row.subject}
                    </TableCell>
                    <TableCell>
                      <Stamp variant={STAGE_STAMPS[row.stage].variant}>
                        {STAGE_STAMPS[row.stage].label}
                      </Stamp>
                    </TableCell>
                    <TableCell className="text-right font-mono text-[13px] tabular-nums">
                      {row.due}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* Маргиналия ревью */}
        <aside className="hidden w-[272px] shrink-0 border-l xl:block xl:pl-6">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Отметки ревью
          </h2>
          <ul className="mt-4 space-y-4">
            {REVIEW_NOTES.map((note) => (
              <li key={note.row} className="border-l pl-3 text-[13px] leading-snug">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    Стр. {String(note.row).padStart(2, '0')}
                  </span>
                  {note.changed && <Stamp variant="changed">Изменено</Stamp>}
                </div>
                <p className="mt-1">{note.text}</p>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex items-center gap-2 border-t pt-4 text-xs text-muted-foreground">
            <CalendarClock className="size-3.5" />
            Обновление каждые 5 минут
          </div>
        </aside>
      </div>

      <Alert>
        <TriangleAlert />
        <AlertTitle>API ещё не подключён</AlertTitle>
        <AlertDescription>
          Реестр показывает демонстрационные данные. Настройте{' '}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">VITE_API_URL</code>{' '}
          и запросы через{' '}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">src/lib/api.ts</code>.
        </AlertDescription>
      </Alert>
    </div>
  )
}
