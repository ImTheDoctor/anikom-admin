import { Construction } from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { PageHeader } from '@/components/layout/page-header'

export function AuditPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Журнал событий"
        description="Действия администраторов и системные события"
      />

      <Card>
        <CardHeader>
          <CardTitle>События</CardTitle>
          <CardDescription>Здесь появится лог после подключения API</CardDescription>
        </CardHeader>
        <CardContent>
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Construction />
              </EmptyMedia>
              <EmptyTitle>Журнал пуст</EmptyTitle>
              <EmptyDescription>
                Страница-заглушка. Добавьте запросы через TanStack Query, когда
                бэкенд будет готов.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </CardContent>
      </Card>
    </div>
  )
}
