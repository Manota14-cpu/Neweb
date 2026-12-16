'use client'

import { useRef, useEffect, type ReactNode } from 'react'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'

interface GsapRevealProps {
  children: ReactNode
  className?: string
  direction?: 'up' | 'left'
  delay?: number
  distance?: number
}

export default function GsapReveal({
  children, className, direction = 'up', delay = 0, distance = 60,
}: GsapRevealProps) {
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

        // gsap.context tears down the tween AND its ScrollTrigger. Killing the
        // tween alone left orphaned triggers behind on every remount.
        // A section already on screen (a reload mid-page, a deep link) has
        // nothing to reveal: hiding it first only produced a blank flash.
        const rect = el.getBoundingClientRect()
        if (rect.top < window.innerHeight * 0.88) return

        ctx = gsap.context(() => {
          gsap.fromTo(
            el,
            {
              opacity: 0,
              y: direction === 'up' ? distance : 0,
              x: direction === 'left' ? distance : 0,
            },
            {
              opacity: 1,
              y: 0,
              x: 0,
              duration: 1.2,
              delay,
              ease: 'power3.out',
              // Play once. `reverse` faded whole sections back to invisible every
              // time the reader scrolled up past them.
              scrollTrigger: { trigger: el, start: 'top 88%', once: true },
            },
          )
        }, el)
      },
    )

    return () => {
      killed = true
      ctx?.revert()
    }
  }, [direction, delay, distance, reducedMotion])

  // The `x` start offset shifts a full-width block sideways, which widened the
  // document by `distance` px until the tween ran. The clip has to live on an
  // outer element — putting it on the animated node clips its children, not it.
  // `overflow: clip` (unlike `hidden`) does not create a scroll container, so
  // sticky descendants keep working.
  return (
    <div className={className} style={{ overflowX: 'clip' }}>
      <div ref={ref}>{children}</div>
    </div>
  )
}
