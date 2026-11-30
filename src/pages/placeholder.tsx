import { Construction } from 'lucide-react'
import { PageHeader } from '@/components/layout/page-header'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Stamp } from '@/components/stamp'

// Честная заглушка раздела: страница в работе (прецедент — сайт anicom-web)
export function PlaceholderPage({
  title,
  description,
  stamp = 'В РАБОТЕ',
}: {
  title: string
  description: string
  stamp?: string
}) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} />
      <div className="rounded-lg border">
        <div className="flex min-h-64 items-center justify-center p-8">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Construction />
              </EmptyMedia>
              <EmptyTitle>Раздел в разработке</EmptyTitle>
              <EmptyDescription>
                Появится после подключения API — дизайн и компоненты уже
                зафиксированы в DESIGN.md.
              </EmptyDescription>
              <Stamp variant="review" className="mt-2">
                {stamp}
              </Stamp>
            </EmptyHeader>
          </Empty>
        </div>
      </div>
    </div>
  )
}
