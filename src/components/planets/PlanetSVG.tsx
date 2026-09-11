import { motion } from 'framer-motion'
import { useId, useMemo } from 'react'
import { useMouseParallax } from '@/hooks/useMouseParallax'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'

export interface PlanetSVGConfig {
  id: string
  baseColor: string
  highlightColor: string
  shadowColor: string
  atmosphereColor: string
  atmosphereWidth: number
  hasBands: boolean
  hasRings: boolean
  hasCraters: boolean
  hasClouds: boolean
  rotationDuration: number
  rotationDirection: 1 | -1
}

export const planetConfigs: Record<string, PlanetSVGConfig> = {
  mercury: {
    id: 'mercury', baseColor: '#B5B5B5', highlightColor: '#D0D0D0', shadowColor: '#7A7A7A',
    atmosphereColor: '#B5B5B5', atmosphereWidth: 0, hasBands: false, hasRings: false, hasCraters: true, hasClouds: false,
    rotationDuration: 58, rotationDirection: 1,
  },
  venus: {
    id: 'venus', baseColor: '#E8C87A', highlightColor: '#F0D080', shadowColor: '#C8A050',
    atmosphereColor: '#E8C87A', atmosphereWidth: 0.18, hasBands: true, hasRings: false, hasCraters: false, hasClouds: true,
    rotationDuration: 243, rotationDirection: -1,
  },
  earth: {
    id: 'earth', baseColor: '#4B7BE5', highlightColor: '#6BAED6', shadowColor: '#1A3A7C',
    atmosphereColor: '#4B7BE5', atmosphereWidth: 0.1, hasBands: false, hasRings: false, hasCraters: false, hasClouds: true,
    rotationDuration: 24, rotationDirection: 1,
  },
  mars: {
    id: 'mars', baseColor: '#E07040', highlightColor: '#F09060', shadowColor: '#C85030',
    atmosphereColor: '#E07040', atmosphereWidth: 0.05, hasBands: false, hasRings: false, hasCraters: false, hasClouds: false,
    rotationDuration: 24.6, rotationDirection: 1,
  },
  jupiter: {
    id: 'jupiter', baseColor: '#D4A574', highlightColor: '#F0C888', shadowColor: '#B8764A',
    atmosphereColor: '#D4A574', atmosphereWidth: 0.08, hasBands: true, hasRings: false, hasCraters: false, hasClouds: true,
    rotationDuration: 10, rotationDirection: 1,
  },
  saturn: {
    id: 'saturn', baseColor: '#E8D5A3', highlightColor: '#F0E0B0', shadowColor: '#C8B080',
    atmosphereColor: '#E8D5A3', atmosphereWidth: 0.06, hasBands: true, hasRings: true, hasCraters: false, hasClouds: false,
    rotationDuration: 10.5, rotationDirection: 1,
  },
  uranus: {
    id: 'uranus', baseColor: '#7EC8E3', highlightColor: '#9EDAF5', shadowColor: '#5AABB5',
    atmosphereColor: '#7EC8E3', atmosphereWidth: 0.1, hasBands: false, hasRings: true, hasCraters: false, hasClouds: false,
    rotationDuration: 17, rotationDirection: 1,
  },
  neptune: {
    id: 'neptune', baseColor: '#3B5C9C', highlightColor: '#6080C0', shadowColor: '#2A4888',
    atmosphereColor: '#3B5C9C', atmosphereWidth: 0.08, hasBands: false, hasRings: false, hasCraters: false, hasClouds: true,
    rotationDuration: 16, rotationDirection: 1,
  },
}

const TEX_PATH = '/textures/'

/** Equirectangular maps are 2:1, so one full wrap is 400 units across a 200 unit disc. */
const STRIP_W = 400
const DISC = 200

const textureFile: Record<string, string> = {
  mercury: 'mercury.jpg',
  venus: 'venus_surface.jpg',
  earth: 'earth.jpg',
  mars: 'mars.jpg',
  jupiter: 'jupiter.jpg',
  saturn: 'saturn.jpg',
  uranus: 'uranus.jpg',
  neptune: 'neptune.jpg',
}

/**
 * `useId` emits colons (`:r0:`), which are legal in an `id` attribute but break
 * any `document.querySelector('#...')` and some SVG tooling. Strip them.
 */
function useSvgId(): string {
  const raw = useId()
  return useMemo(() => `p${raw.replace(/[^a-zA-Z0-9_-]/g, '')}`, [raw])
}

/** Keep relative rotation speeds readable without waiting 4 minutes for Venus. */
function panDuration(config: PlanetSVGConfig): number {
  return Math.min(60, Math.max(9, config.rotationDuration))
}

/**
 * A surface that scrolls horizontally behind a fixed sphere shading pass.
 * Spinning the whole disc (the previous approach) reads as a rotating coin;
 * panning the map under static lighting reads as a rotating sphere.
 */
function RotatingSurface({ uid, config, animate }: { uid: string; config: PlanetSVGConfig; animate: boolean }) {
  const src = `${TEX_PATH}${textureFile[config.id]}`
  const duration = panDuration(config)
  const from = 0
  const to = config.rotationDirection === -1 ? STRIP_W : -STRIP_W

  return (
    <g clipPath={`url(#${uid}-clip)`}>
      <motion.g
        animate={animate ? { x: [from, to] } : undefined}
        transition={animate ? { duration, repeat: Infinity, ease: 'linear' } : undefined}
      >
        <image href={src} x={0} y={0} width={STRIP_W} height={DISC} preserveAspectRatio="none" />
        <image
          href={src}
          x={config.rotationDirection === -1 ? -STRIP_W : STRIP_W}
          y={0}
          width={STRIP_W}
          height={DISC}
          preserveAspectRatio="none"
        />
      </motion.g>

      {/* Static lighting: sunlit limb, terminator falloff, limb darkening. */}
      <circle cx="100" cy="100" r="100" fill={`url(#${uid}-shade)`} />
      <circle cx="100" cy="100" r="100" fill={`url(#${uid}-specular)`} />
    </g>
  )
}

function SaturnRings({ uid, front }: { uid: string; front: boolean }) {
  const bands = [
    { rx: 168, ry: 46, w: 10, c: '#B9A67E', o: 0.55 },
    { rx: 154, ry: 42, w: 20, c: '#E8D5A3', o: 0.9 },
    { rx: 138, ry: 38, w: 16, c: '#F2E4BB', o: 1 },
    { rx: 126, ry: 34, w: 5, c: '#2B2417', o: 0.85 },
    { rx: 114, ry: 31, w: 12, c: '#C8B080', o: 0.6 },
  ]
  const content = bands.map((ring, i) => (
    <ellipse
      key={i}
      cx="100" cy="100"
      rx={ring.rx} ry={ring.ry}
      fill="none"
      stroke={ring.c}
      strokeWidth={ring.w}
      opacity={front ? ring.o : ring.o * 0.55}
    />
  ))

  if (!front) return <g>{content}</g>
  // The near half of the ring passes in front of the planet.
  return <g clipPath={`url(#${uid}-ring-front)`}>{content}</g>
}

export interface PlanetSVGProps {
  planetId: string
  size?: number
  animate?: boolean
  showAtmosphere?: boolean
  interactive?: boolean
  className?: string
  title?: string
}

export default function PlanetSVG({
  planetId,
  size = 200,
  animate = true,
  showAtmosphere = true,
  interactive = false,
  className,
  title,
}: PlanetSVGProps) {
  const cfg = planetConfigs[planetId]
  const uid = useSvgId()
  const reducedMotion = usePrefersReducedMotion()

  // The parallax offset lives on a wrapper element. Framer Motion owns
  // `transform` on the <svg> itself, and two writers per frame cancel out.
  const wrapperRef = useMouseParallax<HTMLSpanElement>({
    strengthX: planetId === 'jupiter' ? 8 : 4,
    enabled: interactive && !reducedMotion,
  })

  if (!cfg) return null

  const spin = animate && !reducedMotion
  const hasRings = cfg.id === 'saturn'
  // Saturn's rings extend past the 200 unit disc, so the viewBox has to breathe.
  const viewBox = hasRings ? '-90 -20 380 240' : '0 0 200 200'
  const width = hasRings ? size * 1.9 : size
  const height = hasRings ? size * 1.2 : size

  return (
    <span
      ref={wrapperRef}
      className="inline-block will-change-transform"
      style={{ lineHeight: 0 }}
    >
      <motion.svg
        width={width}
        height={height}
        viewBox={viewBox}
        className={className}
        role="img"
        aria-label={title ?? `${cfg.id} planet`}
        whileHover={interactive && !reducedMotion ? { scale: 1.05 } : undefined}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        style={{ overflow: 'visible' }}
      >
        <defs>
          <clipPath id={`${uid}-clip`}>
            <circle cx="100" cy="100" r="100" />
          </clipPath>
          <clipPath id={`${uid}-ring-front`}>
            <rect x="-90" y="100" width="380" height="140" />
          </clipPath>

          {/* Terminator: lit toward the upper left, falling to night at the limb. */}
          <radialGradient id={`${uid}-shade`} cx="32%" cy="28%" r="78%">
            <stop offset="0%" stopColor="#000000" stopOpacity="0" />
            <stop offset="45%" stopColor="#000000" stopOpacity="0.12" />
            <stop offset="78%" stopColor="#000000" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.92" />
          </radialGradient>

          {/* Soft specular sheen on the sunlit shoulder. */}
          <radialGradient id={`${uid}-specular`} cx="30%" cy="26%" r="42%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
            <stop offset="60%" stopColor="#FFFFFF" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={`${uid}-atmo`} cx="50%" cy="50%" r="50%">
            <stop offset="72%" stopColor={cfg.atmosphereColor} stopOpacity="0" />
            <stop offset="93%" stopColor={cfg.atmosphereColor} stopOpacity={0.18 + cfg.atmosphereWidth} />
            <stop offset="100%" stopColor={cfg.atmosphereColor} stopOpacity="0" />
          </radialGradient>
        </defs>

        {hasRings && <SaturnRings uid={uid} front={false} />}

        {showAtmosphere && cfg.atmosphereWidth > 0 && (
          <circle cx="100" cy="100" r={100 + cfg.atmosphereWidth * 40} fill={`url(#${uid}-atmo)`} />
        )}

        <RotatingSurface uid={uid} config={cfg} animate={spin} />

        {hasRings && <SaturnRings uid={uid} front />}
      </motion.svg>
    </span>
  )
}
