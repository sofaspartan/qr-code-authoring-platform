import { ArrowRight, Shield, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PublicHeader } from '@/components/layout/PublicHeader'
import { QrAtmosphere } from '@/components/qr/QrAtmosphere'
import { Button } from '@/components/ui/button'

export function LandingPage() {
  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-hidden bg-[var(--bg)]">
      <QrAtmosphere />
      <PublicHeader />

      <main className="relative z-10 flex w-full flex-1 items-center justify-center px-4 py-8 sm:px-8">
        <div className="w-full max-w-2xl rounded-3xl border border-white/70 bg-[var(--surface)]/88 p-8 shadow-[0_24px_80px_-32px_rgba(15,23,42,0.35)] backdrop-blur-md sm:p-12">
          <p className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)]">
            <Sparkles className="h-4 w-4" />
            Dynamic QR management
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-[var(--text)] sm:text-5xl sm:leading-[1.1]">
            Qraft
          </h1>
          <p className="mt-4 text-lg text-[var(--text-muted)]">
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
