import { ArrowRight, QrCode, Shield, Sparkles } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'

const GRID = 36

function inFinder(x: number, y: number, originX: number, originY: number) {
  const lx = x - originX
  const ly = y - originY
  if (lx < 0 || ly < 0 || lx > 6 || ly > 6) return false
  const edge = lx === 0 || ly === 0 || lx === 6 || ly === 6
  const core = lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4
  return edge || core
}

function moduleOn(x: number, y: number) {
  if (
    inFinder(x, y, 1, 1) ||
    inFinder(x, y, GRID - 8, 1) ||
    inFinder(x, y, 1, GRID - 8)
  ) {
    return true
  }
  if (y === 8 && x > 8 && x < GRID - 8) return x % 2 === 0
  if (x === 8 && y > 8 && y < GRID - 8) return y % 2 === 0
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453
  return n - Math.floor(n) > 0.58
}

function QrAtmosphere() {
  const modules = useMemo(() => {
    const cells: { x: number; y: number; delay: number }[] = []
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        if (!moduleOn(x, y)) continue
        cells.push({
          x,
          y,
          delay: ((x * 5 + y * 3) % 18) * 0.28,
        })
      }
    }
    return cells
  }, [])

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 50% 45%, rgba(37,99,235,0.16), transparent 62%), linear-gradient(180deg, #eef3f9 0%, #e4ebf4 100%)',
        }}
      />
      <div className="absolute left-1/2 top-1/2 h-[108vmin] w-[108vmin] -translate-x-1/2 -translate-y-1/2 text-slate-800/45">
        <div className="qr-atmosphere-drift h-full w-full">
        <svg className="h-full w-full" viewBox={`0 0 ${GRID} ${GRID}`} preserveAspectRatio="xMidYMid meet">
          {modules.map((cell) => (
            <rect
              key={`${cell.x}-${cell.y}`}
              className="qr-module"
              x={cell.x + 0.12}
              y={cell.y + 0.12}
              width="0.76"
              height="0.76"
              rx="0.12"
              fill="currentColor"
              style={{ animationDelay: `${cell.delay}s` }}
            />
          ))}
        </svg>
        </div>
      </div>
      <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-white/50 to-transparent" />
      <div className="qr-scan absolute inset-x-[8%] top-0 h-24 bg-gradient-to-b from-transparent via-white/40 to-transparent blur-md" />
    </div>
  )
}

export function LandingPage() {
  const { user, loading } = useAuth()

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-hidden bg-[var(--bg)]">
      <QrAtmosphere />

      <header className="relative z-10 flex w-full items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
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
