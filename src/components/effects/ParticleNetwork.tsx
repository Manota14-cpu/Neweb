import { useEffect, useRef } from 'react'
import { getSharedMouse } from '@/hooks/useMousePosition'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'

interface Dot {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
}

const LINK_DISTANCE = 180
const LINK_DISTANCE_SQ = LINK_DISTANCE * LINK_DISTANCE

export default function ParticleNetwork({ count = 50 }: { count?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const dotsRef = useRef<Dot[]>([])
  const reducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animId = 0
    let running = true
    let width = window.innerWidth
    let height = window.innerHeight

    const seed = () => {
      dotsRef.current = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        size: Math.random() * 1.2 + 0.3,
        alpha: Math.random() * 0.3 + 0.05,
      }))
    }

    const resize = () => {
      const prevW = width
      const prevH = height
      width = window.innerWidth
      height = window.innerHeight

      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      // Rescale instead of re-seeding. Mobile browsers fire resize on every
      // address-bar collapse, which used to teleport the whole field.
      if (dotsRef.current.length === count && prevW > 0 && prevH > 0) {
        const sx = width / prevW
        const sy = height / prevH
        dotsRef.current.forEach((d) => { d.x *= sx; d.y *= sy })
      } else {
        seed()
      }
    }

    let resizeTimer: ReturnType<typeof setTimeout>
    const onResize = () => {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(resize, 150)
    }

    seed()
    resize()
    window.addEventListener('resize', onResize)

    const draw = () => {
      if (!running) return
      ctx.clearRect(0, 0, width, height)

      const m = getSharedMouse()
      // Pointer influence is a render-time offset. Adding it to the stored
      // position each frame made the whole field migrate off-screen.
      const ox = m.normalizedX * 12
      const oy = m.normalizedY * 12

      const dots = dotsRef.current
      for (let i = 0; i < dots.length; i++) {
        const dot = dots[i]
        if (!reducedMotion) {
          dot.x += dot.vx
          dot.y += dot.vy
        }
        if (dot.x < 0) dot.x = width
        else if (dot.x > width) dot.x = 0
        if (dot.y < 0) dot.y = height
        else if (dot.y > height) dot.y = 0

        ctx.beginPath()
        ctx.arc(dot.x + ox, dot.y + oy, dot.size, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(199,215,255,${dot.alpha})`
        ctx.fill()
      }

      for (let i = 0; i < dots.length; i++) {
        const a = dots[i]
        for (let j = i + 1; j < dots.length; j++) {
          const b = dots[j]
          const dx = a.x - b.x
          if (dx > LINK_DISTANCE || dx < -LINK_DISTANCE) continue
          const dy = a.y - b.y
          if (dy > LINK_DISTANCE || dy < -LINK_DISTANCE) continue
          const distSq = dx * dx + dy * dy
          if (distSq >= LINK_DISTANCE_SQ) continue
          const alpha = 0.04 * (1 - Math.sqrt(distSq) / LINK_DISTANCE)
          ctx.beginPath()
          ctx.moveTo(a.x + ox, a.y + oy)
          ctx.lineTo(b.x + ox, b.y + oy)
          ctx.strokeStyle = `rgba(126,168,255,${alpha})`
          ctx.stroke()
        }
      }

      animId = requestAnimationFrame(draw)
    }

    const start = () => {
      if (running) return
      running = true
      animId = requestAnimationFrame(draw)
    }
    const stop = () => {
      running = false
      cancelAnimationFrame(animId)
    }
    const onVisibility = () => (document.hidden ? stop() : start())
    document.addEventListener('visibilitychange', onVisibility)

    draw()

    return () => {
      running = false
      cancelAnimationFrame(animId)
      clearTimeout(resizeTimer)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [count, reducedMotion])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="decorative-canvas fixed inset-0 pointer-events-none"
      style={{ zIndex: 1 }}
    />
  )
}
