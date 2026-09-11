import { motion } from 'framer-motion'
import { useId, useMemo } from 'react'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { mulberry32, quantize } from '@/lib/prng'

interface SunSVGProps {
  size?: number
  className?: string
  pulsating?: boolean
  showRays?: boolean
}

const RAY_COUNT = 12
const FLARE_COUNT = 8

/**
 * Deterministic per-ray jitter. `Math.random()` during render produced different
 * values on the server and the client, which React reported as a hydration
 * error. A sin-based hash is not safe here either — see `lib/prng`.
 */
function rayTimings(count: number) {
  const rand = mulberry32(0xc0ffee)
  return Array.from({ length: count }, () => {
    const n = rand()
    return { duration: quantize(2 + n * 2, 3), delay: quantize(n * 2, 3) }
  })
}

export default function SunSVG({ size = 200, className, pulsating = true, showRays = true }: SunSVGProps) {
  const raw = useId()
  const uid = useMemo(() => `s${raw.replace(/[^a-zA-Z0-9_-]/g, '')}`, [raw])
  const reducedMotion = usePrefersReducedMotion()

  const animated = pulsating && !reducedMotion
  const spinning = showRays && !reducedMotion

  const rays = useMemo(() => {
    const timings = rayTimings(RAY_COUNT)
    return Array.from({ length: RAY_COUNT }, (_, i) => ({
      x: quantize(200 + Math.cos((i * 30 * Math.PI) / 180) * 160, 3),
      y: quantize(200 + Math.sin((i * 30 * Math.PI) / 180) * 160, 3),
      ...timings[i],
    }))
  }, [])

  const flares = useMemo(
    () => Array.from({ length: FLARE_COUNT }, (_, i) => {
      const angle = (i * 45 * Math.PI) / 180
      return {
        x1: quantize(200 + Math.cos(angle) * 95, 3),
        y1: quantize(200 + Math.sin(angle) * 95, 3),
        x2: quantize(200 + Math.cos(angle) * 140, 3),
        y2: quantize(200 + Math.sin(angle) * 140, 3),
      }
    }),
    [],
  )

  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 400 400"
      className={className}
      role="img"
      aria-label="The Sun"
      animate={animated ? { scale: [1, 1.02, 1] } : undefined}
      transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
    >
      <defs>
        <radialGradient id={`${uid}-sun`} cx="40%" cy="35%" r="60%">
          <stop offset="0%" stopColor="#FFF5E0" />
          <stop offset="25%" stopColor="#FFE066" />
          <stop offset="50%" stopColor="#FFB733" />
          <stop offset="75%" stopColor="#FF8C00" />
          <stop offset="100%" stopColor="#FF6600" stopOpacity="0.67" />
        </radialGradient>
        <radialGradient id={`${uid}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="50%" stopColor="#FFB733" stopOpacity="0.27" />
          <stop offset="70%" stopColor="#FF8C00" stopOpacity="0.13" />
          <stop offset="100%" stopColor="#FF6600" stopOpacity="0" />
        </radialGradient>
        <filter id={`${uid}-corona`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="12" />
        </filter>
        <filter id={`${uid}-glow-filter`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      {showRays && (
        <motion.g
          animate={spinning ? { rotate: 360 } : undefined}
          transition={{ duration: 60, repeat: Infinity, ease: 'linear' }}
          style={{ transformOrigin: '200px 200px' }}
        >
          {rays.map((ray, i) => (
            <motion.line
              key={i}
              x1="200" y1="200" x2={ray.x} y2={ray.y}
              stroke="#FFB733"
              strokeWidth={1.5}
              opacity={0.15}
              animate={reducedMotion ? undefined : { opacity: [0.08, 0.2, 0.08] }}
              transition={{ duration: ray.duration, repeat: Infinity, ease: 'easeInOut', delay: ray.delay }}
            />
          ))}
        </motion.g>
      )}

      <circle cx="200" cy="200" r={120} fill={`url(#${uid}-glow)`} filter={`url(#${uid}-corona)`} />

      {/* Animating the `r` attribute made Framer write r="undefined" on the
          first paint, which the SVG parser rejects. Scale the group instead. */}
      <motion.g
        style={{ transformOrigin: '200px 200px' }}
        animate={animated ? { scale: [1, 1.055, 1] } : undefined}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      >
        <circle
          cx="200" cy="200" r={90}
          fill={`url(#${uid}-sun)`}
          filter={`url(#${uid}-glow-filter)`}
        />
      </motion.g>

      {showRays && (
        <motion.g
          animate={spinning ? { rotate: -360 } : undefined}
          transition={{ duration: 80, repeat: Infinity, ease: 'linear' }}
          style={{ transformOrigin: '200px 200px' }}
        >
          {flares.map((flare, i) => (
            <line
              key={i}
              x1={flare.x1} y1={flare.y1} x2={flare.x2} y2={flare.y2}
              stroke="#FFE066" strokeWidth={2} opacity={0.1} strokeLinecap="round"
            />
          ))}
        </motion.g>
      )}

      <circle cx="200" cy="200" r={88} fill="none" stroke="#FFE066" strokeWidth={1} opacity={0.15} />

      <ellipse cx="155" cy="145" rx="35" ry="25" fill="white" opacity={0.08} style={{ filter: 'blur(12px)' }} />
    </motion.svg>
  )
}
