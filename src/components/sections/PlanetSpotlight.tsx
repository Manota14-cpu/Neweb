import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { AnimatePresence, motion } from 'framer-motion'
import { planets } from '@/data/planets'
import { useLanguage } from '@/contexts/LanguageContext'
import SectionHeader from '@/components/ui/SectionHeader'
import PlanetSVG from '@/components/planets/PlanetSVG'

// Three.js stays out of the main bundle and off the server.
const Planet3D = dynamic(() => import('@/components/planets/Planet3D'), {
  ssr: false,
  loading: () => null,
})

const ease = [0.16, 1, 0.3, 1] as const

/**
 * One planet at a time, after the "Solar Journey" pattern: a large rotatable
 * model between two columns, physical data on one side and the story on the
 * other, with a rail of every planet to switch between them.
 *
 * The rail is an ARIA tablist: arrow keys, Home and End move between planets.
 */
export default function PlanetSpotlight() {
  const { t } = useLanguage()
  const [active, setActive] = useState(2) // Earth: the reference everyone knows.
  const [near, setNear] = useState(false)
  const sectionRef = useRef<HTMLElement>(null)
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([])
  const stageRef = useRef<HTMLDivElement>(null)
  // Planet3D takes a pixel size; a fixed 460 overflowed narrow phones.
  const [stage, setStage] = useState(460)
  useEffect(() => {
    const el = stageRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([e]) => setStage(Math.round(e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const planet = planets[active]

  // Only start loading the WebGL model when the section is close to view.
  useEffect(() => {
    const el = sectionRef.current
    if (!el || typeof IntersectionObserver === 'undefined') { setNear(true); return }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setNear(true); io.disconnect() }
    }, { rootMargin: '600px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const select = useCallback((i: number, focus = false) => {
    const next = (i + planets.length) % planets.length
    setActive(next)
    if (focus) tabsRef.current[next]?.focus()
  }, [])

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const map: Record<string, number> = { ArrowRight: active + 1, ArrowLeft: active - 1, Home: 0, End: planets.length - 1 }
    if (e.key in map) { e.preventDefault(); select(map[e.key], true) }
  }

  const specs = [
    { label: t('planetDetail.stat.distance'), value: planet.distanceFromSun },
    { label: t('planetDetail.stat.diameter'), value: planet.diameter },
    { label: t('planetDetail.stat.orbitalPeriod'), value: planet.orbitalPeriod },
    { label: t('planetDetail.stat.dayLength'), value: planet.dayLength },
    { label: t('planetDetail.stat.gravity'), value: planet.gravity },
    { label: t('planetDetail.stat.temperature'), value: planet.temperature },
    { label: t('planetDetail.stat.moons'), value: String(planet.moons) },
  ]

  return (
    <section id="spotlight" ref={sectionRef} className="relative py-16 md:py-24 overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <SectionHeader index="02" align="left" title={t('spotlight.title')} subtitle={t('spotlight.subtitle')} tag={t('spotlight.tag')} />

        <div
          id="spotlight-panel"
          role="tabpanel"
          aria-labelledby={`spotlight-tab-${planet.id}`}
          className="relative grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1fr)] gap-8 lg:gap-6 items-center min-h-[560px]"
        >
          {/* Giant outlined name behind the model. */}
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.p
              key={planet.id}
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center font-heading font-bold uppercase leading-none tracking-tight whitespace-nowrap text-[clamp(5rem,17vw,15rem)]"
              style={{ color: 'transparent', WebkitTextStroke: `1px ${planet.color}40` }}
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -40 }}
              transition={{ duration: 0.7, ease }}
            >
              {planet.name}
            </motion.p>
          </AnimatePresence>

          {/* Left: the numbers. */}
          <div className="relative order-2 lg:order-1">
            <p className="font-mono text-xs text-white/40 tabular-nums mb-4">
              {String(active + 1).padStart(2, '0')} / {String(planets.length).padStart(2, '0')}
            </p>
            <AnimatePresence mode="wait" initial={false}>
              <motion.dl
                key={planet.id}
                className="divide-y divide-white/10 border-y border-white/10"
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 16 }}
                transition={{ duration: 0.35, ease }}
              >
                {specs.map((s) => (
                  <div key={s.label} className="flex items-baseline justify-between gap-4 py-3">
                    <dt className="eyebrow !text-[11px] shrink-0">{s.label}</dt>
                    <dd className="text-sm text-white text-right tabular-nums">{s.value}</dd>
                  </div>
                ))}
              </motion.dl>
            </AnimatePresence>
          </div>

          {/* Centre: the model. */}
          <div ref={stageRef} className="relative order-1 lg:order-2 mx-auto w-full max-w-[460px] aspect-square">
            <div
              aria-hidden="true"
              className="absolute inset-[12%] rounded-full blur-3xl transition-colors duration-700"
              style={{ background: `${planet.color}2e` }}
            />
            {/* Static disc first; the WebGL model replaces it once loaded. */}
            <div className="absolute inset-0 grid place-items-center">
              {near ? (
                <Planet3D planetId={planet.id} size={stage} />
              ) : (
                <PlanetSVG planetId={planet.id} size={Math.round(stage * 0.56)} animate={false} />
              )}
            </div>
          </div>

          {/* Right: the story. */}
          <div className="relative order-3">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={planet.id}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.35, ease }}
              >
                <p className="eyebrow" style={{ color: planet.color }}>{planet.nameLatin}</p>
                <h3 className="mt-2 font-heading text-4xl md:text-5xl font-semibold text-white leading-none">{planet.name}</h3>
                <p className="mt-5 text-base leading-relaxed text-white/70">{t(`planet.${planet.id}.description`)}</p>
                <Link
                  href={`/planet/${planet.id}`}
                  className="group mt-7 inline-flex items-center gap-3 rounded-full bg-white text-black px-5 h-12 text-sm font-medium transition-colors hover:bg-white/85"
                >
                  {t('spotlight.explore')}
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">
                    <path d="M2 8h12M9 3l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* The rail. */}
        <div
          role="tablist"
          aria-label={t('spotlight.choose')}
          onKeyDown={onKeyDown}
          className="mt-10 grid grid-cols-4 sm:grid-cols-8 gap-2 rounded-3xl border border-white/10 bg-white/[0.02] p-2"
        >
          {planets.map((p, i) => {
            const selected = i === active
            return (
              <button
                key={p.id}
                ref={(el) => { tabsRef.current[i] = el }}
                id={`spotlight-tab-${p.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls="spotlight-panel"
                tabIndex={selected ? 0 : -1}
                onClick={() => select(i)}
                className={`relative flex flex-col items-center gap-2 rounded-2xl px-2 py-3 transition-colors ${selected ? 'text-white' : 'text-white/50 hover:text-white hover:bg-white/[0.04]'}`}
              >
                {selected && (
                  <motion.span
                    layoutId="spotlight-active"
                    className="absolute inset-0 rounded-2xl bg-white/[0.08] border border-white/15"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  />
                )}
                <span className="relative h-9 grid place-items-center">
                  <PlanetSVG planetId={p.id} size={p.id === 'saturn' ? 34 : 26} animate={false} showAtmosphere={false} />
                </span>
                <span className="relative font-mono text-[11px] uppercase tracking-[0.06em]">{p.name}</span>
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
