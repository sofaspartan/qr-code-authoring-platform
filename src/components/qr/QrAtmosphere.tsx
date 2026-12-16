import { useEffect, useMemo, useState } from 'react'

/** Same module pitch as the earlier full-screen field. */
const CELL = '3vmin'

function unitRandom(x: number, y: number) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return n - Math.floor(n)
}

function coverGrid() {
  if (typeof window === 'undefined') return { cols: 96, rows: 72 }
  const vmin = Math.min(window.innerWidth, window.innerHeight) || 1
  const cell = Math.max(8, vmin * 0.03)
  return {
    cols: Math.ceil(window.innerWidth / cell) + 6,
    rows: Math.ceil(window.innerHeight / cell) + 6,
  }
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

  const marks = useMemo(() => {
    const cells: { x: number; y: number; delay: number; duration: number }[] = []
    for (let y = 0; y < grid.rows; y++) {
      for (let x = 0; x < grid.cols; x++) {
        const phase = unitRandom(x, y)
        const pace = unitRandom(x + 17, y + 29)
        const duration = 9 + pace * 6
        cells.push({
          x,
          y,
          duration,
          delay: -phase * duration,
        })
      }
    }
    return cells
  }, [grid.cols, grid.rows])

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden bg-[#0084f0]" aria-hidden>
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <div
          className="grid"
          style={{
            gridTemplateColumns: `repeat(${grid.cols}, ${CELL})`,
            width: `calc(${grid.cols} * ${CELL})`,
          }}
        >
          {marks.map((cell) => (
            <span
              key={`${cell.x}-${cell.y}`}
              className="qr-mark"
              style={{
                animationDelay: `${cell.delay}s`,
                animationDuration: `${cell.duration}s`,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
