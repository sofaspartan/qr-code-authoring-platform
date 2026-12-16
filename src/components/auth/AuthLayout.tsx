import { QrCode } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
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
    <div className="relative min-h-screen bg-[var(--bg)]">
      <QrAtmosphere />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-12">
        <Link to="/" className="mb-8 flex items-center justify-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent)] text-white shadow-sm">
            <QrCode className="h-5 w-5" />
          </div>
          <span className="text-xl font-semibold tracking-tight text-[var(--text)]">Qraft</span>
        </Link>

        <div className="rounded-2xl border border-white/70 bg-[var(--surface)]/92 p-6 shadow-[0_24px_80px_-32px_rgba(15,23,42,0.35)] backdrop-blur-md sm:p-8">
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)]">{title}</h1>
            <p className="mt-1.5 text-sm text-[var(--text-muted)]">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}
