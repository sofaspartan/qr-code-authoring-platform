import { useMemo } from 'react'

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

export function QrAtmosphere() {
  const modules = useMemo(() => {
    const cells: { x: number; y: number; delay: number }[] = []
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        if (!moduleOn(x, y)) continue
        cells.push({
          x,
          y,
          delay: -((x * 5 + y * 3) % 18) * 0.36,
        })
      }
    }
    return cells
  }, [])

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 50% 45%, rgba(37,99,235,0.16), transparent 62%), linear-gradient(180deg, #eef3f9 0%, #e4ebf4 100%)',
        }}
      />
      <div className="absolute left-1/2 top-1/2 h-[160vmax] w-[160vmax] -translate-x-1/2 -translate-y-1/2 text-slate-800/45">
        <div className="qr-atmosphere-drift h-full w-full">
          <svg
            className="h-full w-full"
            viewBox={`0 0 ${GRID} ${GRID}`}
            preserveAspectRatio="xMidYMid slice"
          >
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
      <div className="qr-scan absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-transparent via-white/40 to-transparent blur-md" />
    </div>
  )
}
