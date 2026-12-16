import { useState, useCallback, useEffect } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import dynamic from 'next/dynamic'
import { planets, PlanetData } from '@/data/planets'
import { easeOutExpo, pageTransition } from '@/animations/variants'
import { useLanguage } from '@/contexts/LanguageContext'
import PlanetSVG from '@/components/planets/PlanetSVG'
import { CREATOR, OWNER, SITE_URL, copyrightLine } from '@/lib/site'

const Planet3D = dynamic(() => import('@/components/planets/Planet3D'), { ssr: false })

export async function getStaticPaths() {
  const paths = planets.map((p) => ({ params: { id: p.id } }))
  return { paths, fallback: false }
}

export async function getStaticProps({ params }: { params: { id: string } }) {
  const planet = planets.find((p) => p.id === params.id)
  if (!planet) return { notFound: true }
  return { props: { planet } }
}

/* -------------------------------------------------------------------------- */
/* Unit-aware comparison                                                       */
/* -------------------------------------------------------------------------- */

function parseValue(raw: string): number {
  const n = parseFloat(raw.replace(/,/g, '').replace(/[^0-9.\-]/g, ''))
  return Number.isFinite(n) ? n : 0
}

/** "24 hours" and "58.6 Earth days" both become Earth days. */
function toEarthDays(dayLength: string): number {
  const v = parseValue(dayLength)
  return /hour/i.test(dayLength) ? v / 24 : v
}

/** "88 days" and "11.86 years" both become Earth days. */
function orbitToEarthDays(orbitalPeriod: string): number {
  const v = parseValue(orbitalPeriod)
  return /year/i.test(orbitalPeriod) ? v * 365.25 : v
}

interface ComparisonMetric {
  key: string
  label: string
  unit: string
  planetValue: number
  earthValue: number
  format: (v: number) => string
}

function formatRatio(planetValue: number, earthValue: number): string {
  if (earthValue === 0) return '—'
  const r = planetValue / earthValue
  if (r === 0) return '0×'
  if (r < 0.01) return `${r.toExponential(1)}×`
  if (r >= 1000) return `${(r / 1000).toFixed(1)}K×`
  return `${r.toFixed(r >= 10 ? 1 : 2)}×`
}

function ComparisonTab({ planet }: { planet: PlanetData }) {
  const { t, lang } = useLanguage()

  // Bare toLocaleString() follows the browser locale, which could print
  // "142.984" next to a "142,984 km" stat card on the same page.
  const group = (v: number) => Math.round(v).toLocaleString(lang)
  const compact = (v: number) => (v >= 1000 ? group(v) : v.toFixed(2))

  // Every row now compares like with like. The previous version put Jupiter's
  // "11.86 years" straight against Earth's 365 days and labelled both "days".
  const metrics: ComparisonMetric[] = [
    {
      key: 'diameter',
      label: t('planetDetail.stat.diameter'),
      unit: 'km',
      planetValue: parseValue(planet.diameter),
      earthValue: 12742,
      format: group,
    },
    {
      key: 'gravity',
      label: t('planetDetail.stat.gravity'),
      unit: 'm/s²',
      planetValue: parseValue(planet.gravity),
      earthValue: 9.81,
      format: (v) => v.toFixed(2),
    },
    {
      key: 'day',
      label: t('planetDetail.stat.dayLength'),
      unit: 'Earth days',
      planetValue: toEarthDays(planet.dayLength),
      earthValue: 1,
      format: (v) => (v < 1 ? v.toFixed(2) : v.toFixed(1)),
    },
    {
      key: 'orbital',
      label: t('planetDetail.stat.orbitalPeriod'),
      unit: 'Earth days',
      planetValue: orbitToEarthDays(planet.orbitalPeriod),
      earthValue: 365.25,
      format: compact,
    },
  ]

  const pSize = Math.min(60, Math.max(20, 20 + (planet.size / 11.21) * 40))

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
      <p className="text-[10px] uppercase tracking-wider font-body mb-5 text-white/40">{t('planetDetail.comparison.title')}</p>

      <div className="flex items-center justify-center gap-8 pb-5 mb-6 border-b border-white/5">
        <div className="text-center">
          <div className="mx-auto rounded-full" style={{
            width: pSize, height: pSize,
            background: `radial-gradient(circle at 35% 35%, ${planet.color}, ${planet.color}88)`,
            boxShadow: `0 0 24px ${planet.color}22`,
          }} />
          <p className="text-xs font-bold text-white mt-2">{planet.name}</p>
        </div>
        <span className="text-[10px] font-bold text-white/20">{t('comparator.vs')}</span>
        <div className="text-center">
          <div className="mx-auto rounded-full" style={{
            width: 18, height: 18,
            background: 'radial-gradient(circle at 35% 35%, #4B7BE5, #1A3A7C)',
          }} />
          <p className="text-[10px] font-bold text-white mt-2">{t('planetDetail.comparison.earth')}</p>
        </div>
      </div>

      <div className="space-y-4">
        {metrics.map((m) => {
          const max = Math.max(m.planetValue, m.earthValue) || 1
          return (
            <div key={m.key} className="rounded-lg bg-white/[0.02] border border-white/[0.06] p-4">
              <div className="flex items-baseline justify-between mb-3">
                <span className="text-[11px] font-body text-white/40 tracking-widest uppercase">{m.label}</span>
                <span className="text-[11px] font-body text-white/30">{m.unit}</span>
              </div>

              <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-white/30 shrink-0" />
                  <span className="text-xs text-white/60">{t('planetDetail.comparison.earth')}</span>
                  <span className="text-xs font-bold text-white/80 tabular-nums">{m.format(m.earthValue)}</span>
                </div>
                <span className="text-base font-bold shrink-0" style={{ color: planet.color }}>
                  {formatRatio(m.planetValue, m.earthValue)}
                </span>
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-bold tabular-nums" style={{ color: planet.color }}>{m.format(m.planetValue)}</span>
                  <span className="text-xs text-white/60 truncate">{planet.name}</span>
                  <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: planet.color }} />
                </div>
              </div>

              <div className="relative h-1.5 rounded-full bg-white/5 overflow-hidden">
                <div className="absolute inset-y-0 left-0 rounded-full bg-white/10" style={{ width: `${(m.earthValue / max) * 100}%` }} />
                <motion.div
                  className="absolute inset-y-0 left-0 rounded-full"
                  style={{ background: planet.color }}
                  initial={{ width: '0%' }}
                  animate={{ width: `${(m.planetValue / max) * 100}%` }}
                  transition={{ duration: 0.8, ease: easeOutExpo }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </motion.div>
  )
}

function MoonsTab({ planet }: { planet: PlanetData }) {
  const { t } = useLanguage()

  if (!planet.mainMoons || planet.mainMoons.length === 0) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-8 text-center">
        <p className="text-sm font-body text-white/50">{t('planetDetail.moons.none')}</p>
      </motion.div>
    )
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
      <p className="text-[10px] uppercase tracking-wider font-body mb-5 text-white/50">{t('planetDetail.moons.title')}</p>

      <div className="relative flex items-center justify-center py-10">
        <PlanetSVG planetId={planet.id} size={60} animate={false} />
        {planet.mainMoons.map((moon, i) => {
          const dist = 60 + i * 24
          const dotSize = 6 + i * 2
          return (
            <motion.div
              key={moon.name}
              className="absolute"
              style={{ width: 0, height: 0, left: '50%', top: '50%' }}
              animate={{ rotate: 360 }}
              transition={{ duration: 20 + i * 10, repeat: Infinity, ease: 'linear' }}
            >
              <div style={{
                position: 'absolute',
                width: dotSize,
                height: dotSize,
                left: -dotSize / 2,
                top: -dist,
                borderRadius: '50%',
                background: 'radial-gradient(circle at 40% 35%, rgba(255,255,255,0.55), rgba(255,255,255,0.12))',
              }} />
            </motion.div>
          )
        })}
      </div>

      <p className="text-[11px] uppercase tracking-widest font-body text-white/30 mb-3">
        {t('planetDetail.moonsShown')} · {planet.mainMoons.length}/{planet.moons}
      </p>
      <div className="space-y-3">
        {planet.mainMoons.map((moon) => (
          <div key={moon.name} className="flex items-center justify-between gap-4 px-5 py-4 rounded-lg bg-white/[0.02] border border-white/[0.06]">
            <div className="min-w-0">
              <p className="text-sm text-white font-body">{moon.name}</p>
              <p className="text-[10px] font-body text-white/50 mt-0.5">{moon.note}</p>
            </div>
            <span className="text-[10px] font-body text-white/60 shrink-0">{moon.diameter}</span>
          </div>
        ))}
      </div>
    </motion.div>
  )
}

function NavbarBack({ backLabel }: { backLabel: string }) {
  return (
    <nav className="fixed top-0 left-0 right-0 z-40 flex justify-center px-3 md:px-6 pt-2">
      <div className="w-full max-w-7xl rounded-2xl" style={{
        background: 'rgba(0,0,0,0.8)',
        backdropFilter: 'blur(32px) saturate(1.3)',
        WebkitBackdropFilter: 'blur(32px) saturate(1.3)',
        border: '1px solid rgba(255,255,255,0.06)',
      }}>
        <div className="flex items-center justify-between h-12 md:h-14 px-4 md:px-6">
          <Link
            href="/"
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-[11px] tracking-wider uppercase font-body transition-colors bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-white/70"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <path d="M8 2L4 6l4 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {backLabel}
          </Link>

          <span className="text-[11px] tracking-wider uppercase font-body text-white/40">Solar System</span>
          <div className="w-16" />
        </div>
      </div>
    </nav>
  )
}

export default function PlanetPage({ planet }: { planet: PlanetData | null }) {
  const { t, lang } = useLanguage()
  const [activeTab, setActiveTab] = useState<'info' | 'compare' | 'moons'>('info')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(timer)
  }, [copied])

  // Copies the page URL. It used to copy the planet's name with no feedback.
  const share = useCallback(async () => {
    const url = window.location.href
    try {
      if (navigator.share) {
        await navigator.share({ title: planet?.name ?? 'Planet', url })
        return
      }
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      // User dismissed the share sheet, or the clipboard is unavailable.
    }
  }, [planet])

  if (!planet) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#000000' }}>
        <div className="text-center">
          <p className="text-sm font-body text-white/50">{t('planetDetail.notFound')}</p>
          <Link href="/" className="inline-block mt-4 px-4 py-2 rounded-lg text-[11px] tracking-wider uppercase font-body bg-white/[0.04] border border-white/[0.06] text-white/70">
            {t('planetDetail.backToHome')}
          </Link>
        </div>
      </div>
    )
  }

  const tabs = [
    { id: 'info' as const, label: t('planetDetail.tab.info') },
    { id: 'compare' as const, label: t('planetDetail.tab.comparison') },
    { id: 'moons' as const, label: `${t('planetDetail.tab.moons')} (${planet.moons})` },
  ]

  const description = t(`planet.${planet.id}.description`)
  const pageTitle = `${planet.name} — ${planet.nameLatin} | ${OWNER.name}`
  const canonical = `${SITE_URL}/planet/${planet.id}`

  return (
    <motion.div
      style={{ background: '#000000', minHeight: '100vh' }}
      variants={pageTransition}
      initial="initial"
      animate="animate"
    >
      {/* Every planet page previously inherited one shared <title> from _document. */}
      <Head>
        <title>{pageTitle}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={canonical} />
        <meta property="og:type" content="article" />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={canonical} />
        <meta property="og:image" content={`${SITE_URL}/og-image.jpg`} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={pageTitle} />
        <meta name="twitter:description" content={description} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Place',
              name: planet.name,
              alternateName: planet.nameLatin,
              description,
              url: canonical,
              inLanguage: lang,
            }),
          }}
        />
      </Head>

      <NavbarBack backLabel={t('planetDetail.back')} />

      <div className="max-w-5xl mx-auto px-6 sm:px-10 lg:px-12 pt-24 pb-16">
        <div className="rounded-2xl border border-white/[0.06] overflow-hidden" style={{ background: '#0A0A0A' }}>
          <div className="h-0.5" style={{ background: `linear-gradient(90deg, ${planet.color}, ${planet.color}66, transparent)` }} />

          <div className="p-8 sm:p-10 lg:p-12">
            <div className="mb-8">
              <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-bold text-white">{planet.name}</h1>
              <p className="text-sm sm:text-base text-white/40 italic font-body mt-1">{planet.nameLatin}</p>
            </div>

            <div className="flex flex-col sm:flex-row gap-8 mb-8">
              <div className="relative w-full sm:w-[220px] h-[220px] shrink-0 mx-auto sm:mx-0">
                <div
                  className="absolute inset-0 rounded-full pointer-events-none"
                  style={{
                    background: `radial-gradient(circle at 50% 50%, ${planet.color}14, transparent 62%)`,
                    filter: 'blur(24px)',
                  }}
                />
                <Planet3D planetId={planet.id} size={220} />
              </div>

              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div>
                  <p className="text-sm leading-relaxed font-body text-white/80">{description}</p>
                  <div className="flex flex-wrap items-center gap-3 mt-5">
                    <button
                      type="button"
                      onClick={share}
                      className="px-4 py-2 rounded-lg text-[11px] tracking-wider uppercase font-body transition-colors bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-white/70"
                    >
                      {copied ? t('planetDetail.shareCopied') : t('planetDetail.share')}
                    </button>
                    {/* Replaces a permanently disabled "View in 3D — coming soon"
                        button that sat next to a live, interactive 3D model. */}
                    <span className="text-[11px] tracking-wider uppercase font-body text-white/35">
                      {t('planetDetail.dragHint')}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2 mt-6 border-b border-white/[0.06] pb-4 flex-wrap" role="tablist">
                  {tabs.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={activeTab === tab.id}
                      aria-controls={`panel-${tab.id}`}
                      id={`tab-${tab.id}`}
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-4 py-2 rounded-lg text-[10px] tracking-wider uppercase font-body transition-all ${
                        activeTab === tab.id
                          ? 'bg-white/[0.08] text-white'
                          : 'bg-transparent text-white/40 hover:text-white/70'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div role="tabpanel" id={`panel-${activeTab}`} aria-labelledby={`tab-${activeTab}`}>
              <AnimatePresence mode="wait" initial={false}>
                {activeTab === 'info' && (
                  <motion.div
                    key="info"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="grid grid-cols-2 gap-4">
                      {[
                        { label: t('planetDetail.stat.diameter'), value: planet.diameter },
                        { label: t('planetDetail.stat.distance'), value: planet.distanceFromSun },
                        { label: t('planetDetail.stat.orbitalPeriod'), value: planet.orbitalPeriod },
                        { label: t('planetDetail.stat.dayLength'), value: planet.dayLength },
                        { label: t('planetDetail.stat.gravity'), value: planet.gravity },
                        { label: t('planetDetail.stat.temperature'), value: planet.temperature },
                        { label: t('planetDetail.stat.moons'), value: planet.moons.toString() },
                        { label: t('planetDetail.stat.discovery'), value: planet.discovery },
                      ].map((s) => (
                        <div key={s.label} className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                          <p className="text-[11px] uppercase tracking-wider font-body text-white/40">{s.label}</p>
                          <p className="text-sm text-white/90 mt-1.5 font-body font-medium">{s.value}</p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-8 p-5 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                      <p className="text-[11px] uppercase tracking-wider font-body mb-3 text-white/50">{t('planetDetail.atmosphere')}</p>
                      <p className="text-sm font-body text-white/80 leading-relaxed">{planet.atmosphere}</p>
                    </div>

                    <div className="mt-8">
                      <p className="text-[11px] uppercase tracking-wider font-body mb-4 text-white/50">{t('planetDetail.missions')}</p>
                      <div className="flex flex-wrap gap-3">
                        {planet.missions.map((m) => (
                          <span key={m} className="px-3 py-1.5 rounded-full text-[10px] font-body bg-white/[0.03] border border-white/[0.06] text-white/70">
                            {m}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-8">
                      <p className="text-[11px] uppercase tracking-wider font-body mb-4 text-white/50">{t('planetDetail.facts')}</p>
                      <ul className="space-y-3">
                        {planet.facts.map((f, i) => (
                          <li key={i} className="flex items-start gap-3 text-sm font-body text-white/70 leading-relaxed">
                            <span className="w-1.5 h-1.5 rounded-full mt-2 shrink-0" style={{ background: planet.color }} />
                            {f}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </motion.div>
                )}
                {activeTab === 'compare' && <ComparisonTab key="compare" planet={planet} />}
                {activeTab === 'moons' && <MoonsTab key="moons" planet={planet} />}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Prev / next keeps the reader moving through the system instead of
            ending on a dead end that only offers "Back". */}
        {(() => {
          const i = planets.findIndex((p) => p.id === planet.id)
          const prev = planets[(i - 1 + planets.length) % planets.length]
          const next = planets[(i + 1) % planets.length]
          return (
            <nav aria-label="Planets" className="mt-6 grid grid-cols-2 gap-3">
              {[{ p: prev, label: t('planetDetail.prev'), dir: -1 }, { p: next, label: t('planetDetail.next'), dir: 1 }].map(({ p, label, dir }) => (
                <Link
                  key={p.id}
                  href={`/planet/${p.id}`}
                  className={`group flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5 transition-colors hover:border-white/25 hover:bg-white/[0.04] ${dir > 0 ? 'flex-row-reverse text-right' : ''}`}
                >
                  <PlanetSVG planetId={p.id} size={44} animate={false} showAtmosphere={false} />
                  <span className="min-w-0">
                    <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-white/50">
                      {dir < 0 ? '← ' : ''}{label}{dir > 0 ? ' →' : ''}
                    </span>
                    <span className="block font-heading text-lg sm:text-xl text-white mt-0.5 truncate">{p.name}</span>
                  </span>
                </Link>
              ))}
            </nav>
          )
        })()}

        {/* This page has no <Footer>, so the notice is repeated here rather
            than only appearing on the home page. */}
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-body text-white/40">
          <p className="text-center sm:text-left">
            {copyrightLine()}. {t('footer.rights')}
          </p>
          <p className="text-center sm:text-right">
            {t('footer.createdBy')}{' '}
            <a
              href={CREATOR.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/70 underline decoration-white/20 underline-offset-4 transition-colors hover:text-white hover:decoration-white/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70"
            >
              {CREATOR.name}
            </a>
          </p>
        </div>
      </div>
    </motion.div>
  )
}
