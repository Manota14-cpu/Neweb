import { useEffect, useRef, type RefObject } from 'react'
import { getSharedMouse } from '@/hooks/useMousePosition'

interface Subscriber {
  el: HTMLElement
  strengthX: number
  strengthY: number
  prefix: string
}

/**
 * One rAF loop drives every mouse-parallax element on the page.
 * Previously each planet/orbit/corona started its own loop, which meant
 * 10+ concurrent rAF callbacks all writing `style.transform` every frame.
 */
const subscribers = new Set<Subscriber>()
let rafId: number | null = null
let lastX = Number.NaN
let lastY = Number.NaN

function frame() {
  const m = getSharedMouse()
  // Only touch the DOM when the pointer actually moved.
  if (m.normalizedX !== lastX || m.normalizedY !== lastY) {
    lastX = m.normalizedX
    lastY = m.normalizedY
    subscribers.forEach((s) => {
      s.el.style.transform = `${s.prefix}translate3d(${(m.normalizedX * s.strengthX).toFixed(2)}px, ${(m.normalizedY * s.strengthY).toFixed(2)}px, 0)`
    })
  }
  rafId = requestAnimationFrame(frame)
}

function subscribe(sub: Subscriber) {
  subscribers.add(sub)
  if (rafId === null) {
    lastX = Number.NaN
    rafId = requestAnimationFrame(frame)
  }
  return () => {
    subscribers.delete(sub)
    if (subscribers.size === 0 && rafId !== null) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
  }
}

interface Options {
  /** Horizontal travel in px at full pointer deflection. */
  strengthX?: number
  /** Vertical travel in px at full pointer deflection. Defaults to strengthX. */
  strengthY?: number
  /** Static transform kept in front of the parallax offset, e.g. `translate(-50%, -50%) `. */
  prefix?: string
  /** Set false to leave the element untouched (reduced motion, touch devices). */
  enabled?: boolean
}

/**
 * Applies a pointer-driven offset to a dedicated wrapper element.
 *
 * Always attach the returned ref to an element that Framer Motion does NOT
 * animate — both write to `style.transform`, and the last writer each frame wins.
 */
export function useMouseParallax<T extends HTMLElement = HTMLDivElement>({
  strengthX = 4,
  strengthY,
  prefix = '',
  enabled = true,
}: Options = {}): RefObject<T> {
  const ref = useRef<T>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!enabled) {
      el.style.transform = prefix
      return
    }
    return subscribe({
      el,
      strengthX,
      strengthY: strengthY ?? strengthX,
      prefix,
    })
  }, [strengthX, strengthY, prefix, enabled])

  return ref
}
