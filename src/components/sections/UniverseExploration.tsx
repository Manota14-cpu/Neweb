import { motion, AnimatePresence } from 'framer-motion'
import { useState } from 'react'
import { universeTopics } from '@/data/universe'
import { staggerContainer } from '@/animations/variants'
import { useLanguage } from '@/contexts/LanguageContext'
import SectionHeader from '@/components/ui/SectionHeader'

/** Line icons drawn for each topic; emoji rendered differently on every OS. */
function TopicIcon({ id, color }: { id: string; color: string }) {
  const common = { width: 28, height: 28, viewBox: '0 0 28 28', fill: 'none', stroke: color, strokeWidth: 1.4, strokeLinecap: 'round' as const, 'aria-hidden': true }
  switch (id) {
    case 'black-holes':
      return (<svg {...common}><circle cx="14" cy="14" r="4" fill={color} fillOpacity="0.9" stroke="none" /><ellipse cx="14" cy="14" rx="12" ry="4.5" /><path d="M5 9.5c2.5-3 6-4.5 9-4.5s6.5 1.5 9 4.5" opacity="0.5" /></svg>)
    case 'nebulae':
      return (<svg {...common}><path d="M4 18c0-4 3-6 6-6 1-4 4-6 7.5-5S23 11 22.5 14c2.5.5 3 4.5 0 5.5-3 1-6-.5-9 0S4 22 4 18Z" /><circle cx="11" cy="9" r="0.9" fill={color} stroke="none" /><circle cx="20" cy="22" r="0.9" fill={color} stroke="none" /></svg>)
    case 'exoplanets':
      return (<svg {...common}><circle cx="12" cy="15" r="6" /><path d="M3.5 19.5C1.5 17 9 11.5 17 9.5s11.5-.5 8.5 3" /><circle cx="22" cy="6" r="2" fill={color} stroke="none" /></svg>)
    case 'galaxies':
      return (<svg {...common}><circle cx="14" cy="14" r="1.6" fill={color} stroke="none" /><path d="M14 14c4-1 6 2 4.5 5-2 4-9 4-11.5-1C4.5 12 9 5.5 16 5.5" /><path d="M14 14c-4 1-6-2-4.5-5 2-4 9-4 11.5 1 2.5 6-2 12.5-9 12.5" opacity="0.6" /></svg>)
    default:
      return (<svg {...common}><circle cx="14" cy="14" r="10" strokeDasharray="2 3" /><circle cx="14" cy="14" r="5" opacity="0.6" /><circle cx="14" cy="14" r="1.2" fill={color} stroke="none" /></svg>)
  }
}

/** NASA imagery per topic (self-hosted). Artist concepts are labelled as such. */
const TOPIC_MEDIA: Record<string, { src: string; credit: string }> = {
  'black-holes': { src: '/images/universe/black-holes.webp', credit: 'NASA/JPL-Caltech · illustration' },
  nebulae: { src: '/images/universe/nebulae.webp', credit: 'NASA, ESA, CSA, STScI · Webb' },
  exoplanets: { src: '/images/universe/exoplanets.webp', credit: 'NASA/JPL-Caltech · illustration' },
  galaxies: { src: '/images/universe/galaxies.webp', credit: 'NASA, ESA · Hubble' },
  'dark-matter': { src: '/images/universe/dark-matter.webp', credit: 'NASA, ESA, CFHT · Abell 520' },
}

/** Bento layout on wide screens: two wide cards, then three. */
const SPAN = ['lg:col-span-3', 'lg:col-span-3', 'lg:col-span-2', 'lg:col-span-2', 'lg:col-span-2']

function TopicCard({ topic, index }: { topic: typeof universeTopics[0]; index: number }) {
  const { t } = useLanguage()
  const [expanded, setExpanded] = useState(false)

  return (
    <motion.div
      className={`relative group ${SPAN[index] ?? 'lg:col-span-2'}`}
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ delay: index * 0.1, duration: 0.8, ease: [0.16,1,0.3,1] }}
      onClick={() => setExpanded(!expanded)}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpanded(!expanded) } }}
      role="button"
      tabIndex={0}
      aria-expanded={expanded}
    >
      <motion.div
        className="relative rounded-3xl overflow-hidden cursor-pointer h-full bg-black border border-white/10 transition-colors group-hover:border-white/25"
        animate={{ scale: expanded ? 1.02 : 1 }}
        transition={{ type: "spring", stiffness: 250, damping: 20 }}
        whileHover={{ scale: 1.015 }}
      >
        {TOPIC_MEDIA[topic.id] && (
          <div className={`relative overflow-hidden ${index < 2 ? 'aspect-[16/7]' : 'aspect-[16/9]'}`}>
            <img
              src={TOPIC_MEDIA[topic.id].src}
              alt=""
              width={1200}
              height={750}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.2s] ease-premium group-hover:scale-[1.05]"
            />
            <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0) 40%, #000 100%)' }} />
            <span className="eyebrow !text-[10px] !text-white/60 absolute top-3 right-3 px-2 py-1 rounded-md bg-black/50 backdrop-blur-sm">
              {TOPIC_MEDIA[topic.id].credit}
            </span>
          </div>
        )}
        <div className="p-6 md:p-8 -mt-10 relative">
          <div className="flex items-start justify-between mb-5">
            <span
              className="w-12 h-12 rounded-2xl grid place-items-center border backdrop-blur-md"
              style={{ background: `${topic.color}22`, borderColor: `${topic.color}44` }}
            >
              <TopicIcon id={topic.id} color={topic.color} />
            </span>
            <motion.div
              animate={{ rotate: expanded ? 45 : 0 }}
              transition={{ duration: 0.3 }}
              className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 bg-gray-800/50 border border-gray-700/50"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M6 1v10M1 6h10" stroke="rgba(255,255,255,0.3)" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
            </motion.div>
          </div>

          <h3 className="font-heading text-xl md:text-2xl font-bold text-white mb-1.5">{t(`universe.topic.${topic.id}.title`)}</h3>
          <p className="eyebrow mb-3" style={{ color: topic.color }}>{t(`universe.topic.${topic.id}.subtitle`)}</p>
          <p className="text-sm leading-relaxed font-body text-white/70">{t(`universe.topic.${topic.id}.description`)}</p>

          <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.4, ease: [0.16,1,0.3,1] }}
              className="overflow-hidden"
            >
              <div className="mt-5 pt-5 border-t border-gray-800/50">
                <p className="eyebrow mb-3">{t('universe.keyFacts')}</p>
                <ul className="space-y-2">
                  {topic.facts.map((fact, i) => (
                    <motion.li
                      key={i}
                      className="flex items-start gap-2 text-sm font-body text-white/70"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                    >
                      <span className="w-1 h-1 rounded-full mt-2 flex-shrink-0" style={{ background: topic.color }} />
                      {t(`universe.topic.${topic.id}.fact.${i}`)}
                    </motion.li>
                  ))}
                </ul>
              </div>
            </motion.div>
          )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  )
}

export default function UniverseExploration() {
  const { t } = useLanguage()

  return (
    <motion.section id="universe" className="relative py-16 md:py-20 overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <SectionHeader index="07" title={t('universe.title')} subtitle={t('universe.subtitle')} tag={t('universe.tag')} />

        <motion.div
          className="grid md:grid-cols-2 lg:grid-cols-6 gap-4 md:gap-5"
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
        >
          {universeTopics.map((topic, i) => (
            <TopicCard key={topic.id} topic={topic} index={i} />
          ))}
        </motion.div>
      </div>
    </motion.section>
  )
}
