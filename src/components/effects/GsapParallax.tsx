'use client'

import { useRef, useEffect, type ReactNode } from 'react'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'

interface GsapParallaxProps {
  children: ReactNode
  speed?: number
  direction?: 'up' | 'down' | 'left' | 'right'
  className?: string
}

export default function GsapParallax({
  children, speed = 0.3, direction = 'up', className,
}: GsapParallaxProps) {
  const ref = useRef<HTMLDivElement>(null)
  const reducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    const el = ref.current
    if (!el || reducedMotion) return

    let killed = false
    let ctx: { revert: () => void } | null = null

    Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(
      ([{ default: gsap }, { ScrollTrigger }]) => {
        if (killed) return
        gsap.registerPlugin(ScrollTrigger)

        const offset = speed * 200
        const yFrom = direction === 'up' ? offset : direction === 'down' ? -offset : 0
        const xFrom = direction === 'left' ? offset : direction === 'right' ? -offset : 0

        // gsap.context reverts the tween and its scrub trigger together; the
        // previous async cleanup could resolve after unmount and leak the trigger.
        ctx = gsap.context(() => {
          gsap.fromTo(
            el,
            { y: yFrom, x: xFrom },
            {
              y: 0,
              x: 0,
              ease: 'none',
              scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 1 },
            },
          )
        }, el)
      },
    )

    return () => {
      killed = true
      ctx?.revert()
    }
  }, [speed, direction, reducedMotion])

  // Clip on the outer node, animate the inner one — a transform on the element
  // that carries `overflow: clip` still overflows its own parent.
  return (
    <div className={className} style={{ overflowX: 'clip' }}>
      <div ref={ref}>{children}</div>
    </div>
  )
}
