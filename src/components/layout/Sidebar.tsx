import {
  BarChart3,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Package,
  Palette,
  QrCode,
  Settings,
  Download,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

const navItems = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/qr-codes', label: 'QR Codes', icon: QrCode },
  { to: '/app/styles', label: 'Style templates', icon: Palette },
  { to: '/app/folders', label: 'Folders & Campaigns', icon: FolderKanban },
  { to: '/app/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/app/assets', label: 'Asset Library', icon: Package },
  { to: '/app/exports', label: 'Exports', icon: Download },
  { to: '/app/settings', label: 'Settings', icon: Settings },
]

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth()

  return (
    <aside className="flex h-full w-64 flex-col border-r border-[var(--border)] bg-[var(--surface)]">
      <div className="flex items-center gap-2.5 border-b border-[var(--border)] px-5 py-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-white">
          <QrCode className="h-4 w-4" />
        </div>
        <div>
          <div className="text-sm font-semibold tracking-tight text-[var(--text)]">Qraft</div>
          <div className="text-xs text-[var(--text-muted)]">QR Platform</div>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-[var(--surface-muted)] text-[var(--text)]'
                  : 'text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]',
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-[var(--border)] p-4">
        <div className="mb-3 truncate text-sm">
          <div className="font-medium text-[var(--text)]">
            {user?.firstName} {user?.lastName}
          </div>
          <div className="truncate text-xs text-[var(--text-muted)]">{user?.email}</div>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() => void logout()}
        >
          <LogOut className="h-3.5 w-3.5" />
          Log out
        </Button>
      </div>
    </aside>
  )
}
