import type * as React from 'react'
import { cn } from '@/lib/utils'

type StampVariant =
  | 'neutral'
  | 'review'
  | 'published'
  | 'overdue'
  | 'changed'
  | 'info'

const VARIANTS: Record<StampVariant, string> = {
  // Штампы статусов: uppercase, рамка 1px, почти квадратные (DESIGN.md §Components)
  neutral: 'border-border text-muted-foreground',
  info: 'border-border text-foreground',
  review: 'border-warning bg-warning/10 text-foreground',
  changed: 'border-warning bg-warning/10 text-foreground',
  published: 'border-primary bg-primary/5 text-primary',
  overdue: 'border-destructive bg-destructive text-white',
}

export function Stamp({
  variant = 'neutral',
  className,
  children,
  ...props
}: React.ComponentProps<'span'> & { variant?: StampVariant }) {
  return (
    <span
      data-slot="stamp"
      className={cn(
        'inline-flex items-center gap-1 rounded-[3px] border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] whitespace-nowrap',
        VARIANTS[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  )
}
