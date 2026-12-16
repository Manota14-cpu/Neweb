import { motion } from 'framer-motion'
import { planets } from '@/data/planets'
import { useLanguage } from '@/contexts/LanguageContext'
import SectionHeader from '@/components/ui/SectionHeader'
import PlanetSVG from '@/components/planets/PlanetSVG'

/** Metric 0 is the hero figure; the rest sit in the grid beside it. */
const gridMetricIds = [1, 2, 3, 4, 5, 6, 7, 8]
const ease = [0.16, 1, 0.3, 1] as const

function diameterKm(diameter: string): number {
  return Number(diameter.replace(/[^\d.]/g, '')) || 1
}

/**
 * Every planet drawn at true relative scale against Jupiter. A lineup like
 * this reads faster than a bar chart: Earth next to Jupiter says it all.
 */
function ScaleLineup() {
  const { t } = useLanguage()
  const max = Math.max(...planets.map((p) => diameterKm(p.diameter)))
  const maxPx = 168

  return (
    <motion.figure
      className="mt-4 rounded-3xl border border-white/10 bg-white/[0.02] p-6 md:p-8"
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.6, ease }}
    >
      <figcaption className="eyebrow mb-6">{t('data.planetSizes')}</figcaption>
      <div className="overflow-x-auto -mx-2 px-2 pb-2">
        <ol className="flex items-end gap-6 md:gap-8 min-w-[780px]">
          {planets.map((planet, i) => {
            const size = Math.max(6, Math.round((diameterKm(planet.diameter) / max) * maxPx))
            return (
              <motion.li
                key={planet.id}
                className="flex flex-col items-center gap-3 flex-1"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.05 * i, duration: 0.6, ease }}
              >
                {/* Saturn's rings need room beyond the disc. */}
                <div className="flex items-end justify-center w-full" style={{ height: maxPx }}>
                  <PlanetSVG planetId={planet.id} size={size} animate={false} showAtmosphere={false} />
                </div>
                <div className="text-center">
                  <p className="font-heading text-sm md:text-base text-white">{planet.name}</p>
                  <p className="font-mono text-[11px] text-white/45 tabular-nums mt-0.5">{planet.diameter}</p>
                </div>
              </motion.li>
            )
          })}
        </ol>
      </div>
    </motion.figure>
  )
}

export default function SpaceDashboard() {
  const { t } = useLanguage()
  const heroValue = t('data.metric.0.value')
  const firstSpace = heroValue.indexOf(' ')
  const heroSplit = firstSpace > 0 ? firstSpace : heroValue.length
  return (
    <section id="data" className="relative py-16 md:py-24">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <SectionHeader index="07" align="left" title={t('data.title')} subtitle={t('data.subtitle')} tag={t('data.tag')} />

        <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-4">
          {/* Hero figure, after the oversized counter on the Visual Solution pages. */}
          <motion.div
            className="relative overflow-hidden rounded-3xl border border-white/10 p-6 md:p-8 flex flex-col justify-between min-h-[260px]"
            style={{ background: 'radial-gradient(120% 90% at 100% 0%, rgba(59,130,246,0.22), rgba(0,0,0,0) 60%), #050608' }}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, ease }}
          >
            <p className="eyebrow">{t('data.metric.0.label')}</p>
            <p className="font-heading font-light text-white leading-[0.85] tracking-tight tabular-nums text-[clamp(4.5rem,10vw,8.5rem)] mt-8">
              {/* "13.8 billion years": the figure huge, the unit at reading size. */}
              {heroValue.slice(0, heroSplit)}
              <span className="block mt-3 font-mono font-normal text-base tracking-[0.08em] text-white/60">{heroValue.slice(heroSplit + 1)}</span>
            </p>
          </motion.div>

          <dl className="grid grid-cols-2 sm:grid-cols-4 rounded-3xl border border-white/10 overflow-hidden bg-white/10 gap-px">
            {gridMetricIds.map((id, i) => (
              <motion.div
                key={id}
                className="bg-black p-5 flex flex-col justify-between gap-6 min-h-[128px]"
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.04 * i, duration: 0.5 }}
              >
                <dt className="eyebrow !text-[11px]">{t(`data.metric.${id}.label`)}</dt>
                <dd className="font-heading text-xl md:text-2xl font-semibold text-white tabular-nums leading-tight">
                  {t(`data.metric.${id}.value`)}
                </dd>
              </motion.div>
            ))}
          </dl>
        </div>

        <ScaleLineup />
      </div>
    </section>
  )
}
