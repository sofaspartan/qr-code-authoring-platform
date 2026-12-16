import type { ReactNode } from 'react'
import { PublicHeader } from '@/components/layout/PublicHeader'
import { QrAtmosphere } from '@/components/qr/QrAtmosphere'

export function AuthLayout({
  children,
  title,
  subtitle,
}: {
  children: ReactNode
  title: string
  subtitle: string
}) {
  return (
    <div className="relative flex min-h-screen w-full flex-col bg-[var(--bg)]">
      <QrAtmosphere />
      <PublicHeader />

      <main className="relative z-10 flex w-full flex-1 flex-col px-4 py-4 sm:px-8 sm:py-6">
        <div className="m-auto w-full max-w-md rounded-2xl border border-white/70 bg-[var(--surface)]/92 p-6 shadow-[0_24px_80px_-32px_rgba(15,23,42,0.35)] backdrop-blur-md sm:p-8">
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)]">{title}</h1>
            <p className="mt-1.5 text-sm text-[var(--text-muted)]">{subtitle}</p>
          </div>
          {children}
        </div>
      </main>
    </div>
  )
}
