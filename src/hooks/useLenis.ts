'use client'

import {
  useEffect, useRef, useState, createContext, useContext, createElement, useMemo, useCallback,
  type ReactNode,
} from 'react'
import { useRouter } from 'next/router'
import { useMotionValue, type MotionValue } from 'framer-motion'

interface LenisLike {
  raf: (time: number) => void
  destroy: () => void
  on: (event: 'scroll', cb: (e: { scroll: number; progress: number }) => void) => void
  scrollTo: (target: number | string | HTMLElement, options?: Record<string, unknown>) => void
  scroll: number
}

interface SmoothScrollCtxType {
  lenis: LenisLike | null
  /** Live motion values. The old shape returned a number frozen at 0. */
  scrollY: MotionValue<number>
  progress: MotionValue<number>
  scrollToSection: (target: string | HTMLElement, offset?: number) => void
}

/** Module-level handle so non-React helpers can reach the active instance. */
let activeLenis: LenisLike | null = null

export function getLenis(): LenisLike | null {
  return activeLenis
}

/**
 * Scrolls to an element, routing through Lenis when it is running so the
 * smooth-scroll loop does not immediately snap the page back.
 */
export function scrollToTarget(target: string | HTMLElement, offset = -72) {
  const el = typeof target === 'string' ? document.querySelector(target) : target
  if (!(el instanceof HTMLElement)) return

  if (activeLenis) {
    activeLenis.scrollTo(el, { offset, duration: 1.1 })
    return
  }
  const top = el.getBoundingClientRect().top + window.scrollY + offset
  window.scrollTo({
    top,
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
  })
}

const noop = () => {}

const SmoothScrollCtx = createContext<SmoothScrollCtxType | null>(null)

export function LenisProvider({ children }: { children: ReactNode }) {
  const [lenis, setLenis] = useState<LenisLike | null>(null)
  const lenisRef = useRef<LenisLike | null>(null)
  const scrollY = useMotionValue(0)
  const progress = useMotionValue(0)

  useEffect(() => {
    let destroyed = false
    let rafId = 0

    // Native momentum scrolling already feels right on touch devices, and
    // hijacking it there breaks pull-to-refresh and address-bar collapse.
    const isTouch = window.matchMedia('(pointer: coarse)').matches
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (isTouch || reducedMotion) return

    const init = async () => {
      try {
        const Lenis = (await import('lenis')).default
        const gsap = (await import('gsap')).default
        const { ScrollTrigger } = await import('gsap/ScrollTrigger')
        gsap.registerPlugin(ScrollTrigger)

        if (destroyed) return

        const instance = new Lenis({
          duration: 1.2,
          easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          orientation: 'vertical',
          gestureOrientation: 'vertical',
          smoothWheel: true,
          wheelMultiplier: 1,
        }) as unknown as LenisLike

        lenisRef.current = instance
        activeLenis = instance
        setLenis(instance)

        const raf = (time: number) => {
          if (destroyed) return
          instance.raf(time)
          rafId = requestAnimationFrame(raf)
        }
        rafId = requestAnimationFrame(raf)

        const onScroll = (e: { scroll: number; progress: number }) => {
          if (destroyed) return
          scrollY.set(e.scroll)
          progress.set(e.progress)
          ScrollTrigger.update()
        }
        instance.on('scroll', onScroll)

        ScrollTrigger.refresh()
      } catch {
        // Lenis is optional; the page falls back to native scrolling.
      }
    }

    init()

    return () => {
      destroyed = true
      if (rafId) cancelAnimationFrame(rafId)
      lenisRef.current?.destroy()
      lenisRef.current = null
      activeLenis = null
    }
  }, [scrollY, progress])

  // Lenis keeps its own scroll position and re-asserts it every frame, so after
  // a route change it would drag the new page back to the old page's offset.
  const router = useRouter()
  useEffect(() => {
    const reset = () => {
      activeLenis?.scrollTo(0, { immediate: true })
      window.scrollTo(0, 0)
    }
    router.events.on('routeChangeComplete', reset)
    return () => router.events.off('routeChangeComplete', reset)
  }, [router.events])

  const scrollToSection = useCallback((target: string | HTMLElement, offset = -72) => {
    scrollToTarget(target, offset)
  }, [])

  const ctx = useMemo(
    () => ({ lenis, scrollY, progress, scrollToSection }),
    [lenis, scrollY, progress, scrollToSection],
  )

  return createElement(SmoothScrollCtx.Provider, { value: ctx }, children)
}

export function useLenis(): SmoothScrollCtxType {
  const ctx = useContext(SmoothScrollCtx)
  const fallbackScrollY = useMotionValue(0)
  const fallbackProgress = useMotionValue(0)
  return ctx ?? {
    lenis: null,
    scrollY: fallbackScrollY,
    progress: fallbackProgress,
    scrollToSection: noop,
  }
}
