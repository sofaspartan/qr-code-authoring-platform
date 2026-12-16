import { useEffect, useMemo, useState } from 'react'

const GRID = 36
/** Same module size as the earlier 108vmin / 36-cell field. */
const CELL = '3vmin'

function coverGrid() {
  if (typeof window === 'undefined') return { cols: 96, rows: 72 }
  const vmin = Math.min(window.innerWidth, window.innerHeight) || 1
  const cell = Math.max(8, vmin * 0.03)
  return {
    cols: Math.ceil(window.innerWidth / cell) + 8,
    rows: Math.ceil(window.innerHeight / cell) + 8,
  }
}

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
  const [grid, setGrid] = useState(coverGrid)

  useEffect(() => {
    function measure() {
      setGrid(coverGrid())
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  const modules = useMemo(() => {
    const cells: { x: number; y: number; delay: number }[] = []
    for (let y = 0; y < grid.rows; y++) {
      for (let x = 0; x < grid.cols; x++) {
        if (!moduleOn(x % GRID, y % GRID)) continue
        cells.push({
          x,
          y,
          delay: -(((x % GRID) * 5 + (y % GRID) * 3) % 18) * 0.36,
        })
      }
    }
    return cells
  }, [grid.cols, grid.rows])

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 50% 45%, rgba(37,99,235,0.16), transparent 62%), linear-gradient(180deg, #eef3f9 0%, #e4ebf4 100%)',
        }}
      />
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-slate-800/45">
        <div className="qr-atmosphere-drift">
          <svg
            className="block"
            style={{
              width: `calc(${grid.cols} * ${CELL})`,
              height: `calc(${grid.rows} * ${CELL})`,
            }}
            viewBox={`0 0 ${grid.cols} ${grid.rows}`}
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
