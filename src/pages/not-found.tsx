import { Home } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'

export function NotFoundPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4">
      <p className="text-7xl font-bold text-muted-foreground/40">404</p>
      <p className="text-lg font-medium">Страница не найдена</p>
      <Button asChild variant="outline">
        <Link to="/">
          <Home />
          На главную
        </Link>
      </Button>
    </div>
  )
}
