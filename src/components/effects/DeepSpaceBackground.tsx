import { useEffect, useRef, useMemo } from 'react'
import { getSharedMouse } from '@/hooks/useMousePosition'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'

interface Star {
  x: number
  y: number
  size: number
  baseAlpha: number
  layer: number
  twinkleSpeed: number
  twinkleOffset: number
  isBright: boolean
  pulsePhase: number
}

const STAR_COUNT = 1200
const LAYER_SPEEDS = [0.02, 0.06, 0.12]
const LAYER_ALPHAS = [0.4, 0.6, 0.9]
/** Alpha is quantised into buckets so the whole field draws in ~12 fills. */
const ALPHA_BUCKETS = 12

export default function DeepSpaceBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reducedMotion = usePrefersReducedMotion()

  const stars = useMemo(() => {
    const s: Star[] = []
    for (let i = 0; i < STAR_COUNT; i++) {
      const layer = Math.random() > 0.6 ? 2 : Math.random() > 0.5 ? 1 : 0
      s.push({
        x: Math.random() * 100,
        y: Math.random() * 100,
        size: layer === 0 ? Math.random() * 0.6 + 0.1 : layer === 1 ? Math.random() * 1 + 0.3 : Math.random() * 1.8 + 0.5,
        baseAlpha: layer === 0 ? Math.random() * 0.3 + 0.1 : layer === 1 ? Math.random() * 0.5 + 0.2 : Math.random() * 0.7 + 0.3,
        layer,
        twinkleSpeed: Math.random() * 1.5 + 0.3,
        twinkleOffset: Math.random() * Math.PI * 2,
        isBright: Math.random() > 0.92,
        pulsePhase: Math.random() * Math.PI * 2,
      })
    }
    return s
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return

    let animId = 0
    let elapsed = 0
    let running = true
    let width = 0
    let height = 0

    const resize = () => {
      // The canvas used to be sized in CSS pixels only, so every star was
      // upscaled and blurry on high-DPI displays.
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    let resizeTimer: ReturnType<typeof setTimeout>
    const onResize = () => {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(resize, 150)
    }

    resize()
    window.addEventListener('resize', onResize)

    // One path per alpha bucket instead of 1200 individual arc/fill pairs.
    const buckets: Star[][] = Array.from({ length: ALPHA_BUCKETS }, () => [])

    const draw = () => {
      if (!running) return
      elapsed += 0.003

      ctx.clearRect(0, 0, width, height)
      const m = getSharedMouse()

      for (let b = 0; b < ALPHA_BUCKETS; b++) buckets[b].length = 0

      for (let i = 0; i < stars.length; i++) {
        const star = stars[i]
        const twinkle = reducedMotion
          ? 1
          : Math.sin(elapsed * star.twinkleSpeed * 6 + star.twinkleOffset) * 0.25 + 0.75
        let alpha = star.baseAlpha * twinkle * LAYER_ALPHAS[star.layer]
        if (star.isBright && !reducedMotion) {
          alpha += Math.sin(elapsed * 1.2 + star.pulsePhase) * 0.15
        }
        alpha = alpha < 0 ? 0 : alpha > 1 ? 1 : alpha
        const bucket = Math.min(ALPHA_BUCKETS - 1, Math.floor(alpha * ALPHA_BUCKETS))
        buckets[bucket].push(star)
      }

      for (let b = 0; b < ALPHA_BUCKETS; b++) {
        const group = buckets[b]
        if (group.length === 0) continue
        ctx.beginPath()
        for (let i = 0; i < group.length; i++) {
          const star = group[i]
          const parallax = LAYER_SPEEDS[star.layer] * 5 * (star.layer + 1) * 0.5
          const sx = (star.x * width) / 100 + m.normalizedX * parallax
          const sy = (star.y * height) / 100 + m.normalizedY * parallax
          ctx.moveTo(sx + star.size, sy)
          ctx.arc(sx, sy, star.size, 0, Math.PI * 2)
        }
        ctx.fillStyle = `rgba(250,250,250,${((b + 0.5) / ALPHA_BUCKETS).toFixed(3)})`
        ctx.fill()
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
  }, [stars, reducedMotion])

  return (
    <>
      {/* The nebula wash used to be painted every third frame with
          `ctx.filter = 'blur(60px)'` over the full viewport — one of the most
          expensive canvas operations there is. It is static, so CSS draws it. */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          zIndex: 0,
          background:
            'radial-gradient(60% 50% at 70% 30%, rgba(59,130,246,0.05), transparent 70%), radial-gradient(50% 45% at 30% 70%, rgba(139,92,246,0.04), transparent 70%)',
        }}
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="decorative-canvas fixed inset-0 pointer-events-none"
        style={{ zIndex: 0 }}
      />
      <div className="fixed inset-0 pointer-events-none noise" style={{ zIndex: 1 }} />
    </>
  )
}
