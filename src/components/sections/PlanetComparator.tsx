import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { planets, PlanetData } from '@/data/planets'
import { easeOutExpo } from '@/animations/variants'
import { useLanguage } from '@/contexts/LanguageContext'
import SectionHeader from '@/components/ui/SectionHeader'
import PlanetSVG from '@/components/planets/PlanetSVG'

/** Strips thousands separators before parsing, e.g. "142,984 km" -> 142984. */
function parseValue(raw: string): number {
  const n = parseFloat(raw.replace(/,/g, ''))
  return Number.isFinite(n) ? n : 0
}

/** Normalises "24 hours" / "58.6 Earth days" to Earth days. */
function toEarthDays(dayLength: string): number {
  const value = parseValue(dayLength)
  if (/hour/i.test(dayLength)) return value / 24
  return value
}

interface MetricSpec {
  id: string
  labelKey: 'comparator.metric.diameter' | 'comparator.metric.gravity' | 'comparator.metric.dayLength' | 'comparator.metric.moons'
  read: (p: PlanetData) => number
  scale: number
  unit: string
  format: (v: number) => string
}

const METRICS: MetricSpec[] = [
  {
    id: 'diameter',
    labelKey: 'comparator.metric.diameter',
    read: (p) => parseValue(p.diameter),
    scale: 142984,
    unit: 'km',
    format: (v) => v.toLocaleString(),
  },
  {
    id: 'gravity',
    labelKey: 'comparator.metric.gravity',
    read: (p) => parseValue(p.gravity),
    scale: 25,
    unit: 'm/s²',
    format: (v) => v.toFixed(2),
  },
  {
    id: 'dayLength',
    labelKey: 'comparator.metric.dayLength',
    read: (p) => toEarthDays(p.dayLength),
    scale: 250,
    unit: 'Earth days',
    format: (v) => (v < 1 ? v.toFixed(2) : v.toFixed(1)),
  },
  {
    id: 'moons',
    labelKey: 'comparator.metric.moons',
    read: (p) => p.moons,
    scale: 150,
    unit: '',
    format: (v) => String(v),
  },
]

interface MetricBarProps {
  label: string
  unit: string
  nameA: string
  nameB: string
  displayA: string
  displayB: string
  pctA: number
  pctB: number
  colorA: string
  colorB: string
}

function MetricBar({ label, unit, nameA, nameB, displayA, displayB, pctA, pctB, colorA, colorB }: MetricBarProps) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between items-baseline text-[10px] font-body">
        <span className="text-white uppercase tracking-wider">{label}</span>
        {unit && <span className="text-white/40">{unit}</span>}
      </div>

      {[
        { name: nameA, display: displayA, pct: pctA, color: colorA },
        { name: nameB, display: displayB, pct: pctB, color: colorB },
      ].map((row) => (
        <div key={row.name} className="flex items-center gap-3">
          <span className="w-16 shrink-0 text-[11px] font-body text-white/60 truncate">{row.name}</span>
          <div className="flex-1 h-3 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
            <motion.div
              className="h-full rounded-full"
              style={{ background: row.color }}
              initial={{ width: '0%' }}
              animate={{ width: `${row.pct}%` }}
              transition={{ duration: 0.8, ease: easeOutExpo }}
            />
          </div>
          {/* The old bars showed no numbers at all, only a unit label. */}
          <span className="w-24 shrink-0 text-right text-[10px] font-body text-white/80 tabular-nums">
            {row.display}
          </span>
        </div>
      ))}
    </div>
  )
}

function PlanetSelect({
  selected, onSelect, label, id,
}: { selected: PlanetData | null; onSelect: (p: PlanetData) => void; label: string; id: string }) {
  const { t } = useLanguage()
  return (
    <div>
      <label htmlFor={id} className="block text-[10px] uppercase tracking-wider font-body mb-2 text-white">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={selected?.id ?? ''}
          onChange={(e) => {
            const p = planets.find((pl) => pl.id === e.target.value)
            if (p) onSelect(p)
          }}
          className="w-full px-4 py-3 pr-10 rounded-xl text-sm font-body outline-none appearance-none cursor-pointer bg-white/5 border border-white/10 text-white focus-visible:border-white/40"
        >
          <option value="" disabled>{t('comparator.selectPlanet')}</option>
          {planets.map((p) => (
            // Options render in the OS widget, which does not inherit the dark
            // text colour — set both or the labels come out black on navy.
            <option key={p.id} value={p.id} style={{ background: '#0A0A0A', color: '#FAFAFA' }}>
              {p.name}
            </option>
          ))}
        </select>
        <svg className="absolute right-4 top-1/2 -translate-y-1/2 w-3 h-3 pointer-events-none text-white/40" viewBox="0 0 12 12" fill="none">
          <path d="M3 5l3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  )
}

export default function PlanetComparator() {
  const { t } = useLanguage()
  // Pre-selecting gives the section something to show instead of an empty state.
  const [planetA, setPlanetA] = useState<PlanetData | null>(() => planets.find((p) => p.id === 'earth') ?? null)
  const [planetB, setPlanetB] = useState<PlanetData | null>(() => planets.find((p) => p.id === 'jupiter') ?? null)

  // `t` is part of the dependency list: the previous memo keyed only on the two
  // planets, so switching language left every metric label in the old language.
  const metrics = useMemo(() => {
    if (!planetA || !planetB) return []
    return METRICS.map((m) => {
      const a = m.read(planetA)
      const b = m.read(planetB)
      const max = Math.max(a, b, m.scale * 0.02) || 1
      return {
        id: m.id,
        label: t(m.labelKey),
        unit: m.unit,
        displayA: `${m.format(a)}${m.unit ? ` ${m.unit}` : ''}`,
        displayB: `${m.format(b)}${m.unit ? ` ${m.unit}` : ''}`,
        pctA: Math.min(100, (a / max) * 100),
        pctB: Math.min(100, (b / max) * 100),
      }
    })
  }, [planetA, planetB, t])

  return (
    <motion.section id="compare" className="relative py-16 md:py-20">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <SectionHeader
          index="03"
          title={t('comparator.title')}
          subtitle={t('comparator.subtitle')}
          tag={t('comparator.tag')}
        />

        {/* Two selects in a three-column grid left a dead third column. */}
        <div className="grid sm:grid-cols-2 gap-6 mb-12 max-w-2xl mx-auto">
          <PlanetSelect id="compare-a" selected={planetA} onSelect={setPlanetA} label={t('comparator.planetA')} />
          <PlanetSelect id="compare-b" selected={planetB} onSelect={setPlanetB} label={t('comparator.planetB')} />
        </div>

        <AnimatePresence mode="wait">
          {planetA && planetB ? (
            <motion.div
              key={`${planetA.id}-${planetB.id}`}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.6, ease: easeOutExpo }}
            >
              <div className="grid grid-cols-[1fr_auto_1fr] gap-4 md:gap-8 mb-10 items-center max-w-2xl mx-auto">
                {[planetA, planetB].map((p, i) => (
                  <div key={p.id + i} className={`flex flex-col items-center ${i === 1 ? 'order-3' : ''}`}>
                    <PlanetSVG planetId={p.id} size={120} showAtmosphere animate />
                    <p className="text-lg font-heading text-white mt-3">{p.name}</p>
                    <p className="text-[10px] font-body text-white/50 uppercase tracking-wider">
                      {t(`planets.type.${p.type}` as 'planets.type.rocky')}
                    </p>
                  </div>
                ))}
                <div className="flex items-center justify-center order-2">
                  <span className="text-xl text-white/40 font-heading">{t('comparator.vs')}</span>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-x-10 gap-y-8 max-w-4xl mx-auto">
                {metrics.map((m) => (
                  <MetricBar
                    key={m.id}
                    label={m.label}
                    unit={m.unit}
                    nameA={planetA.name}
                    nameB={planetB.name}
                    displayA={m.displayA}
                    displayB={m.displayB}
                    pctA={m.pctA}
                    pctB={m.pctB}
                    colorA={planetA.color}
                    colorB={planetB.color}
                  />
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-12">
              <p className="text-sm font-body text-white">{t('comparator.empty')}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.section>
  )
}
