import { motion, useScroll, useTransform } from 'framer-motion'
import { useRef } from 'react'
import { discoveries } from '@/data/discoveries'
import { fadeInUp, staggerContainer, easeOutExpo } from '@/animations/variants'
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver'
import { useMouseParallax } from '@/hooks/useMouseParallax'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { useLanguage } from '@/contexts/LanguageContext'
import SectionHeader from '@/components/ui/SectionHeader'

function DiscoveryItem({ discovery, index, t }: { discovery: typeof discoveries[0]; index: number; t: (key: any) => string }) {
  const { ref, isVisible } = useIntersectionObserver<HTMLDivElement>({ threshold: 0.2 })
  const isLeft = index % 2 === 0
  const reducedMotion = usePrefersReducedMotion()
  // One shared rAF driver instead of a separate loop per discovery item, and
  // on its own wrapper so it does not overwrite Framer Motion's transform.
  const parallaxRef = useMouseParallax<HTMLDivElement>({
    strengthX: isLeft ? 5 : -5,
    enabled: !reducedMotion,
  })

  return (
    <motion.div ref={ref} className="group/discovery relative mb-20 md:mb-28 last:mb-0 pl-6 md:pl-0">
      {/* `md:direction-rtl` was not a real Tailwind class; ordering is handled
          by the md:order-* utilities below. */}
      <div className="grid md:grid-cols-2 gap-8 md:gap-16 items-center">
        <motion.div
          className={`relative ${isLeft ? 'md:order-1' : 'md:order-2'}`}
          initial={{ opacity: 0, x: isLeft ? -40 : 40, scale: 0.95 }}
          animate={isVisible ? { opacity: 1, x: 0, scale: 1 } : {}}
          transition={{ duration: 0.8, ease: easeOutExpo }}
        >
          <div ref={parallaxRef} className="will-change-transform">
            <figure
              className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-white/10 bg-white/[0.02]"
              style={{ boxShadow: `0 30px 80px -40px ${discovery.accent}55` }}
            >
              {/* NASA public-domain photo, self-hosted and pre-sized to 1200x900. */}
              <img
                src={discovery.imageUrl}
                alt={t(`discoveries.item.${discovery.id}.title`)}
                width={1200}
                height={900}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.2s] ease-premium group-hover/discovery:scale-[1.04]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0) 35%, rgba(0,0,0,0.85) 100%)' }}
              />
              <figcaption className="absolute top-3 right-3 eyebrow !text-[10px] px-2 py-1 rounded-md bg-black/55 backdrop-blur-sm text-white/70">
                {discovery.credit}
              </figcaption>
              <dl className="absolute bottom-3 left-3 right-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                {discovery.stats.map((stat, si) => (
                  <div key={stat.label} className="px-3 py-2 rounded-lg bg-black/55 backdrop-blur-md border border-white/10">
                    <dd className="text-sm font-semibold text-white tabular-nums leading-tight">{stat.value}</dd>
                    <dt className="eyebrow !text-[10px] mt-1 leading-tight">{t(`discoveries.item.${discovery.id}.stat.${si}`)}</dt>
                  </div>
                ))}
              </dl>
            </figure>
          </div>
        </motion.div>

        <motion.div
          className={`space-y-5 ${isLeft ? 'md:order-2' : 'md:order-1'}`}
          variants={staggerContainer}
          initial="hidden"
          animate={isVisible ? 'visible' : 'hidden'}
        >
          <motion.span className="eyebrow inline-block" style={{ color: discovery.accent }} variants={fadeInUp}>
            {t(`discoveries.item.${discovery.id}.date`)}
          </motion.span>
          <motion.h3 className="font-heading text-2xl md:text-3xl lg:text-4xl font-semibold text-white text-balance" variants={fadeInUp}>
            {t(`discoveries.item.${discovery.id}.title`)}
          </motion.h3>
          <motion.p className="text-base leading-relaxed font-body text-white/75 max-w-[55ch]" variants={fadeInUp}>
            {t(`discoveries.item.${discovery.id}.description`)}
          </motion.p>
          <motion.div className="p-4 rounded-xl bg-white/5 border border-white/10" variants={fadeInUp}>
            <motion.p className="eyebrow mb-1.5">{t('discoveries.significance')}</motion.p>
            <p className="text-sm font-body text-white/90">{t(`discoveries.item.${discovery.id}.significance`)}</p>
          </motion.div>
          <motion.p className="text-sm font-body text-white/55" variants={fadeInUp}>
            {t(`discoveries.item.${discovery.id}.keyFigure`)}
          </motion.p>
        </motion.div>
      </div>
    </motion.div>
  )
}

export default function Discoveries() {
  const { t } = useLanguage()
  const ref = useRef<HTMLDivElement>(null)
  const timelineRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: timelineRef, offset: ['start end', 'end start'] })
  const lineH = useTransform(scrollYProgress, [0, 0.5, 1], ['0%', '100%', '100%'])

  return (
    <motion.section id="discoveries" className="relative py-16 md:py-20 overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <SectionHeader index="04" title={t('discoveries.title')} subtitle={t('discoveries.subtitle')} tag={t('discoveries.tag')} />

        <div ref={timelineRef} className="relative">
          <div className="absolute left-0 md:left-1/2 top-0 bottom-0 w-px -translate-x-1/2">
            <div className="w-full h-full" style={{ background: 'linear-gradient(to bottom, transparent, rgba(255,255,255,0.08), transparent)' }} />
            <motion.div
              className="absolute top-0 left-0 w-full"
              style={{ height: lineH, background: 'linear-gradient(to bottom, rgba(255,255,255,0.4), rgba(255,255,255,0.15))' }}
            />
          </div>

          {discoveries.map((d, i) => (
            <div key={d.id} className="relative">
              <motion.div
                className="absolute left-0 md:left-1/2 top-12 -translate-x-1/2 w-3 h-3 rounded-full z-10"
                style={{
                  background: d.accent,
                  boxShadow: `0 0 0 4px #000, 0 0 20px ${d.accent}`,
                }}
                initial={{ scale: 0 }}
                whileInView={{ scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15, duration: 0.5 }}
              >
                <motion.div
                  className="absolute inset-0 rounded-full"
                  style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.2), transparent)' }}
                  animate={{ scale: [1, 2.5, 1] }}
                  transition={{ duration: 3, repeat: Infinity }}
                />
              </motion.div>
              <DiscoveryItem discovery={d} index={i} t={t} />
            </div>
          ))}
        </div>
      </div>
    </motion.section>
  )
}
