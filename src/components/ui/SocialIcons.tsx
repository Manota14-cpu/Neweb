import { motion } from 'framer-motion'
import { useState } from 'react'
import { CREATOR } from '@/lib/site'

interface SocialIcon {
  id: string
  label: string
  href: string
  color: string
  hoverBg: string
  renderIcon: (fill: string) => JSX.Element
}

const icons: SocialIcon[] = [
  {
    id: 'web',
    label: 'Website',
    href: CREATOR.url,
    color: '#2563EB',
    hoverBg: 'linear-gradient(135deg, #2563EB, #06B6D4)',
    renderIcon: (fill) => (
      <svg viewBox="0 0 24 24" fill="none" stroke={fill} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" width="18" height="18">
        <circle cx="12" cy="12" r="10" />
        <path d="M2 12h20" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
    ),
  },
  {
    id: 'instagram',
    label: 'Instagram',
    href: CREATOR.instagram,
    color: '#DD2A7B',
    hoverBg: 'linear-gradient(135deg, #F58529, #DD2A7B, #8134AF, #515BD4)',
    renderIcon: (fill) => (
      <svg viewBox="0 0 24 24" fill="none" stroke={fill} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" width="18" height="18">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
      </svg>
    ),
  },
]

const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.12 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20, filter: 'blur(8px)' },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
  },
}

export default function SocialIcons({ horizontal = false }: { horizontal?: boolean }) {
  const [hovered, setHovered] = useState<string | null>(null)
  const [tooltip, setTooltip] = useState<string | null>(null)

  return (
    <motion.div
      className={horizontal ? 'flex items-center gap-3' : 'flex flex-col items-center gap-3'}
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {icons.map((item) => {
        const isHovered = hovered === item.id
        return (
          <motion.div key={item.id} variants={itemVariants} className="relative flex items-center justify-center">
            <a
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={item.label}
              className="relative z-10 flex items-center justify-center w-11 h-11 rounded-full outline-none transition-all duration-500"
              style={{
                background: isHovered
                  ? item.hoverBg
                  : 'rgba(199,215,255,0.03)',
                border: isHovered
                  ? '1px solid transparent'
                  : '1px solid rgba(199,215,255,0.08)',
                boxShadow: isHovered
                  ? `0 0 24px ${item.color}44, inset 0 1px 0 ${item.color}33`
                  : '0 0 0 transparent',
                transform: isHovered ? 'scale(1.12)' : 'scale(1)',
              }}
              onMouseEnter={() => { setHovered(item.id); setTooltip(item.id) }}
              onMouseLeave={() => { setHovered(null); setTooltip(null) }}
              onFocus={() => setHovered(item.id)}
              onBlur={() => setHovered(null)}
              onKeyDown={(e) => { if (e.key === 'Escape') { (e.currentTarget as HTMLAnchorElement).blur(); setHovered(null); setTooltip(null) } }}
            >
              <span className="relative z-10 flex items-center justify-center" style={{ transition: 'filter 0.4s', filter: isHovered ? 'brightness(1.2)' : 'brightness(0.7)' }}>
                {item.renderIcon(isHovered ? '#FFFFFF' : 'rgba(199,215,255,0.5)')}
              </span>
            </a>

            {tooltip === item.id && !horizontal && (
              <motion.span
                className="absolute left-[calc(100%+12px)] whitespace-nowrap text-[10px] font-body tracking-wider uppercase px-3 py-1.5 rounded-lg pointer-events-none z-20"
                style={{
                  background: 'rgba(5,5,5,0.8)',
                  backdropFilter: 'blur(12px)',
                  WebkitBackdropFilter: 'blur(12px)',
                  border: '1px solid rgba(199,215,255,0.08)',
                  color: item.color,
                }}
                initial={{ opacity: 0, x: -6, filter: 'blur(4px)' }}
                animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, x: -6, filter: 'blur(4px)' }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              >
                {item.label}
              </motion.span>
            )}

            {tooltip === item.id && horizontal && (
              <motion.span
                className="absolute -top-[calc(100%+8px)] left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-body tracking-wider uppercase px-3 py-1.5 rounded-lg pointer-events-none z-20"
                style={{
                  background: 'rgba(5,5,5,0.8)',
                  backdropFilter: 'blur(12px)',
                  WebkitBackdropFilter: 'blur(12px)',
                  border: '1px solid rgba(199,215,255,0.08)',
                  color: item.color,
                }}
                initial={{ opacity: 0, y: 4, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: 4, filter: 'blur(4px)' }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              >
                {item.label}
              </motion.span>
            )}
          </motion.div>
        )
      })}
    </motion.div>
  )
}
