import { useState, useEffect, useRef } from 'react'

/**
 * Reports which of the given section ids is most visible.
 *
 * Callers usually pass an inline array (`links.map(l => l.id)`), which is a new
 * identity on every render. Keying the effect on the joined string keeps the
 * observers alive instead of tearing them down and rebuilding them each time
 * the active section changes.
 */
export function useActiveSection(sectionIds: string[]): string {
  const [active, setActive] = useState(sectionIds[0] ?? '')
  const idsRef = useRef(sectionIds)
  idsRef.current = sectionIds
  const key = sectionIds.join('|')

  useEffect(() => {
    const ids = idsRef.current
    const visibility = new Map<string, number>()
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          visibility.set(entry.target.id, entry.intersectionRatio)
        })
        let maxRatio = 0
        let maxId = ''
        visibility.forEach((ratio, id) => {
          if (ratio > maxRatio) {
            maxRatio = ratio
            maxId = id
          }
        })
        if (maxId) setActive(maxId)
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] },
    )

    ids.forEach((id) => {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    })

    return () => observer.disconnect()
  }, [key])

  return active
}
