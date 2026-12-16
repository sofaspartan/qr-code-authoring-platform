import { Menu, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, Outlet } from 'react-router-dom'
import { readStashedRecoveryCodes } from '@/lib/recovery-codes'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Sidebar } from './Sidebar'

export function AppShell() {
  const { recoveryCodes } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  if ((recoveryCodes && recoveryCodes.length > 0) || readStashedRecoveryCodes()) {
    return <Navigate to="/recovery-codes" replace />
  }

  return (
    <div className="flex min-h-screen bg-[var(--bg)]">
      <div className="hidden lg:block">
        <div className="sticky top-0 h-screen">
          <Sidebar />
        </div>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full w-64 shadow-xl">
            <Sidebar onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur">
          <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
            <span className="text-sm font-medium text-[var(--text-muted)] lg:hidden">
              Qraft
            </span>
          </div>
          <Link to="/app/qr-codes/new">
            <Button size="sm">
              <Plus className="h-4 w-4" />
              Create QR
            </Button>
          </Link>
          </div>
        </header>

        <main className="flex-1 py-6 lg:py-8">
          <div className="mx-auto w-full max-w-6xl px-4 lg:px-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
