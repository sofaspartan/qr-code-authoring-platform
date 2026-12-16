import { ArrowRight, QrCode, Shield, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'

export function LandingPage() {
  const { user, loading } = useAuth()

  return (
    <div className="relative min-h-screen overflow-hidden bg-[var(--bg)]">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 90% 55% at 50% -15%, rgba(37,99,235,0.14), transparent 60%), linear-gradient(180deg, #f8fafc 0%, #e8eef6 100%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            'linear-gradient(rgba(15,23,42,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.035) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
          maskImage: 'linear-gradient(180deg, black, transparent 85%)',
        }}
      />

      <header className="relative mx-auto flex max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-white">
            <QrCode className="h-4 w-4" />
          </div>
          <span className="text-lg font-semibold tracking-tight">Qraft</span>
        </div>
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
      </header>

      <main className="relative mx-auto flex max-w-5xl flex-col px-4 pb-20 pt-16 sm:px-6 sm:pt-24">
        <div className="max-w-2xl">
          <p className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)]">
            <Sparkles className="h-4 w-4" />
            Dynamic QR management
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-[var(--text)] sm:text-5xl sm:leading-[1.1]">
            Qraft
          </h1>
          <p className="mt-4 max-w-xl text-lg text-[var(--text-muted)]">
            Create branded dynamic QR codes, change destinations without reprinting, and track
            every scan — built for individuals and teams.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register">
              <Button size="lg">
                Create free account
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/login">
              <Button size="lg" variant="outline">
                Sign in
              </Button>
            </Link>
          </div>
          <div className="mt-10 flex items-start gap-2 text-sm text-[var(--text-muted)]">
            <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
            No email reset required — recovery codes are issued at signup for account recovery.
          </div>
        </div>
      </main>
    </div>
  )
}
