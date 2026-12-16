import { motion, useScroll, useTransform } from 'framer-motion'
import { useRef, useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { planets, type PlanetData } from '@/data/planets'
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver'
import { useMouseParallax } from '@/hooks/useMouseParallax'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { useLanguage } from '@/contexts/LanguageContext'
import SectionHeader from '@/components/ui/SectionHeader'
import PlanetSVG from '@/components/planets/PlanetSVG'
import SunSVG from '@/components/planets/SunSVG'

/** Orbit radius as a fraction of half the stage, so the system scales with its box. */
const MAX_ORBIT = 0.95
const MIN_ORBIT = 0.3

function orbitFraction(index: number, total: number): number {
  return MIN_ORBIT + (MAX_ORBIT - MIN_ORBIT) * (index / Math.max(1, total - 1))
}

interface PlanetOrbitProps {
  planet: PlanetData
  index: number
  total: number
  stage: number
  isVisible: boolean
  animate: boolean
  viewDetailsLabel: string
}

function PlanetOrbit({ planet, index, total, stage, isVisible, animate, viewDetailsLabel }: PlanetOrbitProps) {
  const [hovered, setHovered] = useState(false)
  const half = stage / 2
  const orbitRadius = Math.max(24, orbitFraction(index, total) * half)
  // Sun disc is 26% of the stage; keep markers readable but proportional.
  const dotSize = Math.max(10, Math.min(34, stage * 0.018 + Math.min(planet.size, 8) * (stage * 0.004)))
  const orbitDuration = 30 + index * 15

  // Parallax rides a plain wrapper: Framer Motion owns `transform` on the arm.
  const wrapperRef = useMouseParallax<HTMLDivElement>({
    strengthX: (index + 1) * 2,
    enabled: animate,
  })

  // Spread the starting angles (golden angle) so the planets do not all
  // begin stacked in one vertical line above the Sun.
  const start = (index * 137.5) % 360
  const spin = animate ? { rotate: [start, start + 360] } : { rotate: start }
  const counterSpin = animate ? { rotate: [-start, -start - 360] } : { rotate: -start }
  const spinTransition = { duration: orbitDuration, repeat: Infinity, ease: 'linear' as const }

  return (
    <div
      ref={wrapperRef}
      className="absolute"
      style={{ left: '50%', top: '50%', width: 0, height: 0 }}
    >
      <motion.svg
        className="absolute pointer-events-none overflow-visible"
        width={orbitRadius * 2}
        height={orbitRadius * 2}
        style={{ left: -orbitRadius, top: -orbitRadius }}
        initial={{ opacity: 0 }}
        animate={isVisible ? { opacity: 1 } : { opacity: 0 }}
        transition={{ delay: index * 0.08, duration: 0.8 }}
      >
        <circle
          cx={orbitRadius}
          cy={orbitRadius}
          r={Math.max(1, orbitRadius - 1)}
          fill="none"
          stroke={hovered ? `${planet.color}66` : 'rgba(199,215,255,0.12)'}
          strokeWidth={hovered ? 2 : 1}
          strokeDasharray="3 8"
          style={{ transition: 'stroke 0.3s, stroke-width 0.3s' }}
        />
      </motion.svg>

      {/* Arm: 0x0 box at the system centre, so rotating it sweeps the marker. */}
      <motion.div
        className="absolute"
        style={{ left: 0, top: 0, width: 0, height: 0 }}
        initial={{ rotate: start }}
        animate={spin}
        transition={spinTransition}
      >
        <div className="absolute" style={{ left: 0, top: -orbitRadius }}>
          {/* Counter-rotation at the same rate keeps the label upright. */}
          <motion.div initial={{ rotate: -start }} animate={counterSpin} transition={spinTransition}>
            <motion.div
              className="absolute flex flex-col items-center"
              style={{ left: -dotSize / 2, top: -dotSize / 2 }}
              initial={{ opacity: 0 }}
              animate={isVisible ? { opacity: 1 } : { opacity: 0 }}
              transition={{ delay: index * 0.08, duration: 0.6 }}
            >
              <Link
                href={`/planet/${planet.id}`}
                className="flex flex-col items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/70"
                aria-label={`${viewDetailsLabel} ${planet.name}`}
                onMouseEnter={() => setHovered(true)}
                onMouseLeave={() => setHovered(false)}
                onFocus={() => setHovered(true)}
                onBlur={() => setHovered(false)}
              >
                <motion.span
                  className="block"
                  animate={{ scale: hovered ? 1.6 : 1 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                >
                  <PlanetSVG planetId={planet.id} size={dotSize} animate={false} showAtmosphere={false} />
                </motion.span>

                <span
                  className="mt-2 whitespace-nowrap font-mono uppercase text-center"
                  style={{
                    color: planet.color,
                    fontSize: hovered ? 12 : 11,
                    letterSpacing: '0.08em',
                    opacity: hovered ? 1 : 0.8,
                    textShadow: '0 0 12px rgba(0,0,0,0.9)',
                    transition: 'font-size 0.2s, opacity 0.2s',
                  }}
                >
                  {planet.name}
                  <span
                    className="block text-[11px] tracking-normal font-normal text-white"
                    style={{ opacity: hovered ? 0.8 : 0, transition: 'opacity 0.2s' }}
                  >
                    {planet.distanceFromSun}
                  </span>
                </span>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </motion.div>
    </div>
  )
}

export default function OrbitSystem() {
  const { t } = useLanguage()
  const ref = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const { ref: headerRef, isVisible } = useIntersectionObserver({ threshold: 0.15 })
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const opacity = useTransform(scrollYProgress, [0, 0.2, 0.8, 1], [0, 1, 1, 0])
  const scale = useTransform(scrollYProgress, [0, 0.3], [0.92, 1])
  const reducedMotion = usePrefersReducedMotion()

  // Radii are derived from the measured stage so nothing is clipped on mobile.
  const [stage, setStage] = useState(0)

  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      setStage(Math.round(entry.contentRect.width))
    })
    observer.observe(el)
    setStage(Math.round(el.getBoundingClientRect().width))
    return () => observer.disconnect()
  }, [])

  const sunRef = useMouseParallax<HTMLDivElement>({
    strengthX: 6,
    prefix: 'translate(-50%, -50%) ',
    enabled: !reducedMotion,
  })

  const sunSize = useMemo(() => Math.max(90, Math.min(240, stage * 0.26)), [stage])
  const viewDetails = t('planetCard.viewDetails')

  return (
    <motion.section id="solar-system" ref={ref} className="relative py-12 md:py-16" style={{ opacity }}>
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div ref={headerRef}>
          <SectionHeader index="01" title={t('orbitsystem.title')} subtitle={t('orbitsystem.subtitle')} tag={t('orbitsystem.tag')} />
        </div>

        <motion.div
          ref={stageRef}
          className="relative w-full max-w-3xl lg:max-w-5xl mx-auto"
          style={{ aspectRatio: '1 / 1', scale }}
        >
          <div
            ref={sunRef}
            className="absolute top-1/2 left-1/2 z-10 flex items-center justify-center"
            style={{ transform: 'translate(-50%, -50%)' }}
          >
            <SunSVG size={sunSize} />
          </div>

          {stage > 0 && planets.map((planet, i) => (
            <PlanetOrbit
              key={planet.id}
              planet={planet}
              index={i}
              total={planets.length}
              stage={stage}
              isVisible={isVisible}
              animate={!reducedMotion}
              viewDetailsLabel={viewDetails}
            />
          ))}
        </motion.div>
      </div>
    </motion.section>
  )
}
