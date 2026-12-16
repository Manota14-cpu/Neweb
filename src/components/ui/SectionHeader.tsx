import { motion } from 'framer-motion'
import { fadeInUp, staggerContainer } from '@/animations/variants'

interface SectionHeaderProps {
  title: string
  subtitle?: string
  tag?: string
  /** Two-digit chapter number shown before the tag, e.g. "02". */
  index?: string
  align?: 'left' | 'center'
}

/**
 * Editorial section header: a mono eyebrow ("02 — Planets"), a balanced
 * display title and a muted lede.
 *
 * The copy is rendered visible on the server and only nudged in once on
 * first view (`once: true`). It used to toggle back to hidden whenever it left
 * the viewport, so scrolling up past a section blanked its heading.
 */
export default function SectionHeader({ title, subtitle, tag, index, align = 'center' }: SectionHeaderProps) {
  const centered = align === 'center'

  return (
    <motion.header
      className={`mb-10 md:mb-14 ${centered ? 'text-center' : 'text-left'}`}
      variants={staggerContainer}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.2 }}
    >
      {tag && (
        <motion.p
          variants={fadeInUp}
          className={`eyebrow flex items-center gap-3 mb-4 ${centered ? 'justify-center' : ''}`}
        >
          {index && <span className="text-white/90">{index}</span>}
          {index && <span aria-hidden="true" className="h-px w-8 bg-white/25" />}
          <span>{tag}</span>
        </motion.p>
      )}

      <motion.h2
        className="font-heading text-[clamp(2.5rem,6vw,4.75rem)] font-semibold leading-[1] tracking-tight text-balance"
        variants={fadeInUp}
      >
        <span className="text-gradient">{title}</span>
      </motion.h2>

      {subtitle && (
        <motion.p
          className={`mt-5 text-base md:text-lg max-w-[52ch] font-body leading-relaxed text-white/65 text-pretty ${centered ? 'mx-auto' : ''}`}
          variants={fadeInUp}
        >
          {subtitle}
        </motion.p>
      )}
    </motion.header>
  )
}
