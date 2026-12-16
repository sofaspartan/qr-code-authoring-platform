import { QrCode } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'

export function PublicHeader() {
  const { user, loading } = useAuth()

  return (
    <header className="relative z-10 w-full px-4 pt-4 sm:px-6 sm:pt-5 lg:px-8">
      <div className="flex items-center justify-between rounded-2xl border border-white/70 bg-[var(--surface)]/92 px-4 py-3 shadow-[0_24px_80px_-32px_rgba(15,23,42,0.35)] backdrop-blur-md sm:px-5">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-white">
            <QrCode className="h-4 w-4" />
          </div>
          <span className="text-lg font-semibold tracking-tight text-[var(--text)]">Qraft</span>
        </Link>
        <div className="flex items-center gap-2">
          {!loading && user ? (
            <Link to="/app">
              <Button>Open dashboard</Button>
            </Link>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost">Sign in</Button>
              </Link>
              <Link to="/register">
                <Button>Get started</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
