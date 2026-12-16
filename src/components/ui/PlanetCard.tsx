import { motion } from 'framer-motion'
import Link from 'next/link'
import { PlanetData } from '@/data/planets'
import { scaleIn } from '@/animations/variants'
import { useLanguage } from '@/contexts/LanguageContext'
import PlanetSVG from '@/components/planets/PlanetSVG'

interface PlanetCardProps {
  planet: PlanetData
  index: number
}

function TempBar({ temp }: { temp: string }) {
  const extractTemp = (t: string) => {
    const nums = t.match(/-?\d+/g)
    if (!nums) return 50
    const vals = nums.map(Number)
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length
    return Math.max(5, Math.min(95, ((avg + 273) / 500) * 100))
  }
  const pct = extractTemp(temp)
  const hue = 220 - (pct / 100) * 220
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 rounded-full bg-gray-800/50">
        <motion.div className="h-full rounded-full" style={{ width: `${pct}%`, background: `hsl(${hue}, 70%, 50%)` }} initial={{ width: '0%' }} whileInView={{ width: `${pct}%` }} transition={{ duration: 1, delay: 0.3 }} />
      </div>
      <span className="font-mono text-[11px] text-white/60 tabular-nums whitespace-nowrap">{temp}</span>
    </div>
  )
}

export default function PlanetCard({ planet, index }: PlanetCardProps) {
  const { t } = useLanguage()

  const typeLabels: Record<string, string> = {
    'rocky': t('planets.type.rocky'),
    'gas-giant': t('planets.type.gas-giant'),
    'ice-giant': t('planets.type.ice-giant'),
  }

  const habitabilityConfig: Record<string, { label: string; color: string }> = {
    hostile: { label: t('planets.habitability.hostile'), color: '#FF6B6B' },
    potential: { label: t('planets.habitability.potential'), color: '#FFD93D' },
    habitable: { label: t('planets.habitability.habitable'), color: '#6BCB77' },
  }

  const hab = habitabilityConfig[planet.habitability]

  return (
    <Link
      href={`/planet/${planet.id}`}
      className="block group h-full"
      aria-label={`${t('planetCard.viewDetails')} ${planet.name}`}
    >
      <motion.div
        className="relative rounded-3xl overflow-hidden h-full bg-black border border-white/10 transition-colors duration-300 group-hover:border-white/25 cursor-pointer"
        variants={scaleIn}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.3 }}
        whileHover={{ y: -6 }}
        transition={{ type: "spring", stiffness: 250, damping: 20 }}
      >
        <div className="p-6 flex flex-col h-full">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs text-white/40 tabular-nums">{String(index + 1).padStart(2, '0')}</span>
            <div className="flex items-center gap-1.5 flex-wrap justify-end">
              <span className="eyebrow !text-[10px] px-2 py-1 rounded-md bg-white/[0.04] border border-white/10">
                {typeLabels[planet.type] || planet.type}
              </span>
              <span className="eyebrow !text-[10px] px-2 py-1 rounded-md bg-white/[0.04] border border-white/10" style={{ color: hab.color }}>
                {hab.label}
              </span>
            </div>
          </div>

          <div className="relative my-6 h-[124px] grid place-items-center">
            <div
              aria-hidden="true"
              className="absolute inset-0 m-auto w-28 h-28 rounded-full blur-2xl opacity-30 transition-opacity duration-500 group-hover:opacity-60"
              style={{ background: planet.color }}
            />
            <motion.div
              className="relative"
              whileHover={{ scale: 1.08 }}
              transition={{ duration: 0.4, ease: [0.16,1,0.3,1] }}
            >
              <PlanetSVG planetId={planet.id} size={108} animate interactive />
            </motion.div>
          </div>

          <h3 className="font-heading text-2xl font-semibold text-white leading-tight">{planet.name}</h3>
          <p className="text-sm text-white/50 italic mt-0.5 font-body">{planet.nameLatin}</p>

          <dl className="grid grid-cols-2 gap-px mt-5 mb-4 rounded-xl overflow-hidden bg-white/10 border border-white/10">
            {[
              { label: t('planetCard.stat.diameter'), value: planet.diameter },
              { label: t('planetCard.stat.distance'), value: planet.distanceFromSun },
              { label: t('planetCard.stat.gravity'), value: planet.gravity },
              { label: t('planetCard.stat.moons'), value: planet.moons.toString() },
            ].map((stat) => (
              <div key={stat.label} className="px-3 py-2.5 bg-black">
                <dt className="eyebrow !text-[10px]">{stat.label}</dt>
                <dd className="text-sm text-white mt-1 font-body tabular-nums leading-snug">{stat.value}</dd>
              </div>
            ))}
          </dl>

          <TempBar temp={planet.temperature} />

          <div className="mt-auto pt-5 flex items-center justify-between text-sm font-medium text-white">
            <span className="border-b border-white/25 pb-0.5 transition-colors group-hover:border-white">{t('planetCard.explore')}</span>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">
              <path d="M2 8h12M9 3l5 5-5 5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </motion.div>
    </Link>
  )
}
