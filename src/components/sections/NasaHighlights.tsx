import { motion } from 'framer-motion'
import { ElitePlanCard } from '@/components/ui/ElitePlanCard'
import SectionHeader from '@/components/ui/SectionHeader'
import { staggerContainer } from '@/animations/variants'
import { useLanguage } from '@/contexts/LanguageContext'

const highlights = [
  { id: 'pillars', imageUrl: '/images/highlights/pillars.webp', nasaId: 'GSFC_20171208_Archive_e000842' },
  { id: 'first-moon', imageUrl: '/images/highlights/first-moon.webp', nasaId: 'as11-40-5903' },
  { id: 'blue-marble', imageUrl: '/images/highlights/blue-marble.webp', nasaId: 'GSFC_20171208_Archive_e001386' },
  { id: 'webb-deep', imageUrl: '/images/highlights/webb-deep.webp', nasaId: 'webb_first_deep_field' },
]

export default function NasaHighlights() {
  const { t } = useLanguage()
  return (
    <motion.section id="nasa-highlights" className="relative py-16 md:py-20 overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <SectionHeader
          index="10"
          title={t('nasahighlights.title')}
          subtitle={t('nasahighlights.subtitle')}
          tag={t('nasahighlights.tag')}
        />

        <motion.div
          className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5"
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
        >
          {highlights.map((item) => (
            <ElitePlanCard
              key={item.id}
              imageUrl={item.imageUrl}
              title={t(`nasahighlights.item.${item.id}.title`)}
              subtitle={t(`nasahighlights.item.${item.id}.subtitle`)}
              description={t(`nasahighlights.item.${item.id}.description`)}
              highlights={[0,1,2].map((i) => t(`nasahighlights.item.${item.id}.highlight.${i}`))}
              href={`https://images.nasa.gov/details/${item.nasaId}`}
            />
          ))}
        </motion.div>
      </div>
    </motion.section>
  )
}
