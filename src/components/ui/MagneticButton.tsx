import { motion, useMotionValue, useSpring } from 'framer-motion'
import { useRef, ReactNode } from 'react'
import { scrollToTarget } from '@/hooks/useLenis'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'

interface MagneticButtonProps {
  children: ReactNode
  onClick?: () => void
  className?: string
  href?: string
  size?: 'sm' | 'md' | 'lg'
  style?: React.CSSProperties
  ariaLabel?: string
}

const sizeMap = {
  sm: 'px-4 py-2 text-[11px]',
  md: 'px-6 py-3 text-[10px]',
  lg: 'px-10 py-4 text-xs',
}

export default function MagneticButton({
  children, onClick, className = '', href, size = 'md', style, ariaLabel,
}: MagneticButtonProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const reducedMotion = usePrefersReducedMotion()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 150, damping: 15 })
  const sy = useSpring(y, { stiffness: 150, damping: 15 })

  const handleMouse = (e: React.MouseEvent) => {
    if (reducedMotion || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    x.set((e.clientX - rect.left - rect.width / 2) * 0.25)
    y.set((e.clientY - rect.top - rect.height / 2) * 0.25)
  }

  const content = (
    <motion.span
      ref={ref}
      onMouseMove={handleMouse}
      onMouseLeave={() => { x.set(0); y.set(0) }}
      style={{ x: sx, y: sy, ...style }}
      className={`relative inline-flex items-center gap-2 rounded font-heading font-medium tracking-[0.2em] uppercase cursor-pointer overflow-hidden light-sweep ${sizeMap[size]} ${className}`}
      whileHover={reducedMotion ? undefined : { scale: 1.03 }}
      whileTap={reducedMotion ? undefined : { scale: 0.97 }}
    >
      <span className="relative z-10 flex items-center gap-2">{children}</span>
    </motion.span>
  )

  if (href) {
    return (
      <a
        href={href}
        aria-label={ariaLabel}
        className="inline-block rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/70"
        onClick={(e) => {
          // Lenis re-asserts its own scroll position on the next frame, so a
          // native hash jump lands nowhere. Drive its scrollTo instead.
          if (href.startsWith('#')) {
            e.preventDefault()
            scrollToTarget(href)
            if (typeof history !== 'undefined') history.replaceState(null, '', href)
          }
          onClick?.()
        }}
      >
        {content}
      </a>
    )
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className="rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/70"
    >
      {content}
    </button>
  )
}
