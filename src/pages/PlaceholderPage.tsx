import type { LucideIcon } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function PlaceholderPage({
  title,
  description,
  phase,
  icon: Icon,
}: {
  title: string
  description: string
  phase: string
  icon: LucideIcon
}) {
  return (
    <div className="mx-auto max-w-3xl">
      <Card>
        <CardHeader>
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--surface-muted)]">
            <Icon className="h-5 w-5 text-[var(--text-muted)]" />
          </div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border border-dashed border-[var(--border)] bg-[var(--surface-muted)]/40 px-4 py-8 text-center text-sm text-[var(--text-muted)]">
            Scheduled for <span className="font-medium text-[var(--text)]">{phase}</span>.
            Navigation and ownership boundaries are already in place.
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
