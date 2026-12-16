import { useEffect, useRef } from 'react'

function unitRandom(x: number, y: number) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return n - Math.floor(n)
}

/**
 * One static canvas instead of a DOM node per mark. Painting once (and again
 * only when the window resizes) keeps the field from animating thousands of
 * shapes on every frame.
 */
export function QrAtmosphere() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    let frame = 0

    function draw() {
      const width = window.innerWidth
      const height = window.innerHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas!.width = Math.max(1, Math.floor(width * dpr))
      canvas!.height = Math.max(1, Math.floor(height * dpr))
      canvas!.style.width = `${width}px`
      canvas!.style.height = `${height}px`

      const ctx = canvas!.getContext('2d')
      if (!ctx) return

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)

      const vmin = Math.min(width, height) || 1
      const cell = Math.max(8, vmin * 0.03)
      const cols = Math.ceil(width / cell) + 2
      const rows = Math.ceil(height / cell) + 2
      const offsetX = (width - cols * cell) / 2
      const offsetY = (height - rows * cell) / 2

      ctx.fillStyle = '#7af4ff'
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const dot = unitRandom(x, y) > 0.46
          const size = cell * (dot ? 0.3 : 0.58)
          const px = offsetX + x * cell + (cell - size) / 2
          const py = offsetY + y * cell + (cell - size) / 2
          ctx.globalAlpha = dot ? 0.55 : 0.92
          ctx.beginPath()
          ctx.roundRect(px, py, size, size, dot ? size / 2 : size * 0.18)
          ctx.fill()
        }
      }
    }

    function schedule() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(draw)
    }

    schedule()
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', schedule)
    }
  }, [])

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden bg-[#0084f0]" aria-hidden>
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" />
    </div>
  )
}
