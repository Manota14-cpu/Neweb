import { useMemo, useRef } from 'react'
import { motion, useMotionValueEvent, useScroll, useTransform } from 'framer-motion'
import { planets } from '@/data/planets'
import { useLanguage } from '@/contexts/LanguageContext'
import PlanetSVG from '@/components/planets/PlanetSVG'
import { mulberry32 } from '@/lib/prng'

/**
 * The Solar System at true distance, after "If the Moon Were Only 1 Pixel":
 * vertical scroll drives a horizontal track at 1 px = 1,000,000 km, so the
 * reader feels how empty it is. Distances are to scale; planet sizes are not
 * (at this scale Jupiter would be 0.14 px wide).
 *
 * Plain sticky positioning plus a scroll-linked transform: no scroll pinning
 * library, nothing that fights the smooth-scroll loop, and a native fallback
 * (the page simply scrolls) if JavaScript never runs.
 */

const KM_PER_PX = 1_000_000
const LIGHT_KM_S = 299_792.458

/** "57.9 million km" / "1.43 billion km" -> millions of km. */
function millionsKm(distance: string): number {
  const n = parseFloat(distance.replace(/,/g, ''))
  return /billion/i.test(distance) ? n * 1000 : n
}

function lightTime(millions: number): string {
  const s = (millions * 1e6) / LIGHT_KM_S
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = Math.round(s % 60)
  if (h > 0) return `${h} h ${String(m).padStart(2, '0')} min`
  return `${m} min ${String(sec).padStart(2, '0')} s`
}

/** Marker sizes: readable, ordered like the real planets, not to scale. */
const MARKER: Record<string, number> = {
  mercury: 14, venus: 22, earth: 24, mars: 18, jupiter: 72, saturn: 84, uranus: 40, neptune: 38,
}

const VOIDS = [
  { key: 'journey.void.1', at: 520, top: '34%' },
  { key: 'journey.void.0', at: 660, top: '64%' },
  { key: 'journey.void.2', at: 1079, top: '34%' },
  { key: 'journey.void.3', at: 3650, top: '64%' },
] as const

/** Label stacking for the crowded inner planets: side and extra offset. */
const LABEL: Record<string, { above: boolean; lift: number }> = {
  mercury: { above: false, lift: 0 }, venus: { above: true, lift: 0 },
  earth: { above: false, lift: 64 }, mars: { above: true, lift: 64 },
}

export default function ScaleJourney() {
  const { t } = useLanguage()
  const outerRef = useRef<HTMLElement>(null)
  const kmRef = useRef<HTMLSpanElement>(null)
  const lightRef = useRef<HTMLSpanElement>(null)

  const stops = useMemo(() => planets.map((p) => ({ ...p, at: millionsKm(p.distanceFromSun) })), [])
  const length = Math.ceil(stops[stops.length - 1].at) // px of horizontal travel

  // Asteroid belt (2.2-3.2 AU), seeded so server and client agree.
  const belt = useMemo(() => {
    const rnd = mulberry32(42)
    return Array.from({ length: 140 }, () => ({
      x: 329 + rnd() * 149,
      y: 50 + (rnd() - 0.5) * 34,
      s: rnd() < 0.15 ? 2 : 1,
    }))
  }, [])

  const { scrollYProgress } = useScroll({ target: outerRef, offset: ['start start', 'end end'] })
  const x = useTransform(scrollYProgress, (p) => -p * length)
  const bar = useTransform(scrollYProgress, (p) => `${p * 100}%`)

  // Write the counters straight to the DOM: re-rendering React 60x a second
  // for two strings would be wasteful.
  useMotionValueEvent(scrollYProgress, 'change', (p) => {
    const millions = p * length
    if (kmRef.current) kmRef.current.textContent = Math.round(millions * 1e6).toLocaleString('en-US')
    if (lightRef.current) lightRef.current.textContent = lightTime(millions)
  })

  return (
    <section
      id="journey"
      ref={outerRef}
      className="relative"
      style={{ height: `calc(100vh + ${length}px)` }}
      aria-label={t('journey.title')}
    >
      <div className="sticky top-0 h-screen overflow-hidden">
        {/* Heading */}
        <div className="absolute top-24 md:top-28 left-0 right-0 z-20 pointer-events-none">
          <div className="max-w-7xl mx-auto px-6 md:px-12">
            <p className="eyebrow flex items-center gap-3">
              <span className="text-white/90">03</span>
              <span aria-hidden="true" className="h-px w-8 bg-white/25" />
              <span>{t('journey.tag')}</span>
            </p>
            <h2 className="mt-4 font-heading text-[clamp(2.25rem,5vw,4rem)] font-semibold leading-none tracking-tight text-gradient">
              {t('journey.title')}
            </h2>
            <p className="mt-4 max-w-[46ch] text-white/65">{t('journey.subtitle')}</p>
          </div>
        </div>

        {/* Centre line: "you are here". */}
        <div aria-hidden="true" className="absolute top-[18%] bottom-[18%] left-1/2 w-px bg-gradient-to-b from-transparent via-white/40 to-transparent z-10" />

        {/* Track */}
        <motion.div className="absolute inset-y-0 left-1/2" style={{ x, width: length + 1 }} aria-hidden="true">
          {/* Ruler: a tick every 100 million km, a label every 500. */}
          <div
            className="absolute left-0 right-0 top-1/2 h-3 -translate-y-1/2"
            style={{
              backgroundImage: 'linear-gradient(90deg, rgba(255,255,255,0.18) 1px, transparent 1px)',
              backgroundSize: '100px 100%',
            }}
          />
          <div className="absolute left-0 right-0 top-1/2 h-px bg-white/10" />
          {Array.from({ length: Math.floor((length - 150) / 500) + 1 }, (_, i) => (
            <span key={i} className="absolute top-1/2 mt-4 font-mono text-[10px] text-white/30 -translate-x-1/2" style={{ left: i * 500 }}>
              {(i * 0.5).toFixed(1)} B km
            </span>
          ))}

          {/* The Sun, enlarged: at this scale it would be 1.4 px wide. */}
          <div
            className="absolute top-1/2 rounded-full"
            style={{
              left: -36, width: 72, height: 72, marginTop: -36,
              background: 'radial-gradient(circle at 45% 45%, #FFF6D5 0%, #FFC861 35%, #FF8A1E 70%, rgba(255,120,20,0) 72%)',
              boxShadow: '0 0 120px 40px rgba(255,150,40,0.35)',
            }}
          />

          {belt.map((b, i) => (
            <span key={i} className="absolute rounded-full bg-white/35" style={{ left: b.x, top: `${b.y}%`, width: b.s, height: b.s }} />
          ))}

          {stops.map((p, i) => {
            const size = MARKER[p.id] ?? 20
            const { above, lift } = LABEL[p.id] ?? { above: i % 2 === 1, lift: 0 }
            return (
              <div key={p.id} className="absolute top-1/2" style={{ left: p.at }}>
                <div className="absolute -translate-x-1/2 -translate-y-1/2">
                  <PlanetSVG planetId={p.id} size={size} animate={false} showAtmosphere={false} />
                </div>
                {lift > 0 && (
                  <span
                    className="absolute w-px -translate-x-1/2 bg-white/20"
                    style={above ? { bottom: size / 2 + 4, height: lift + 10 } : { top: size / 2 + 4, height: lift + 22 }}
                  />
                )}
                <div
                  className={`absolute -translate-x-1/2 text-center whitespace-nowrap ${above ? 'bottom-0' : 'top-0'}`}
                  style={above ? { marginBottom: size / 2 + 18 + lift } : { marginTop: size / 2 + 30 + lift }}
                >
                  <p className="font-heading text-lg text-white">{p.name}</p>
                  <p className="font-mono text-[11px] text-white/50 tabular-nums">{p.distanceFromSun}</p>
                  <p className="font-mono text-[11px] tabular-nums inline-flex items-center gap-1" style={{ color: p.color }}>
                    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><circle cx="5" cy="5" r="2.2" fill="currentColor" /><path d="M5 0v1.6M5 8.4V10M0 5h1.6M8.4 5H10M1.5 1.5l1.1 1.1M7.4 7.4l1.1 1.1M8.5 1.5 7.4 2.6M2.6 7.4 1.5 8.5" stroke="currentColor" strokeWidth="0.9" /></svg>
                    {lightTime(p.at)}
                  </p>
                </div>
              </div>
            )
          })}

          {VOIDS.map((v) => (
            <p key={v.key} className="absolute max-w-[26ch] text-white/55 text-base leading-snug -translate-x-1/2" style={{ left: v.at, top: v.top }}>
              {t(v.key)}
            </p>
          ))}

          <p className="absolute top-[34%] w-[min(300px,70vw)] text-white/70 text-base leading-snug" style={{ left: length + 70 }}>
            {t('journey.end')}
          </p>
        </motion.div>

        {/* HUD */}
        <div className="absolute bottom-6 md:bottom-8 left-0 right-0 z-20">
          <div className="max-w-7xl mx-auto px-6 md:px-12">
            <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 rounded-2xl border border-white/10 bg-black/60 backdrop-blur-md px-5 py-4">
              <div>
                <p className="eyebrow !text-[11px]">{t('journey.distance')}</p>
                <p className="font-heading text-2xl md:text-4xl text-white tabular-nums leading-tight mt-1">
                  <span ref={kmRef}>0</span> <span className="text-white/50 text-lg md:text-2xl">km</span>
                </p>
              </div>
              <div>
                <p className="eyebrow !text-[11px]">{t('journey.light')}</p>
                <p className="font-mono text-lg md:text-2xl text-white tabular-nums mt-1"><span ref={lightRef}>0 min 00 s</span></p>
              </div>
              <p className="eyebrow !text-[11px] !text-white/40 hidden sm:block">{t('journey.scale')}</p>
              <div className="w-full h-px bg-white/10 relative overflow-hidden">
                <motion.div className="absolute inset-y-0 left-0 bg-white/70" style={{ width: bar }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
