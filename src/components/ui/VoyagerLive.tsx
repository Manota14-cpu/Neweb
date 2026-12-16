import { useEffect, useRef } from 'react'
import { useLanguage } from '@/contexts/LanguageContext'

/**
 * Approximate live distance of Voyager 1 from Earth.
 *
 * Anchor: NASA marked Voyager 1 passing one light-day from Earth in mid
 * November 2026 (25,902,068,371 km). From there it recedes at roughly
 * 16.9 km/s. Earth's own orbit makes the true figure wobble by a few km/s
 * over the year, so the number is shown as an estimate (≈).
 */
const ANCHOR_MS = Date.UTC(2026, 10, 18)
const ANCHOR_KM = 25_902_068_371
const KM_PER_S = 16.9

function distanceNow(now = Date.now()): number {
  return ANCHOR_KM + ((now - ANCHOR_MS) / 1000) * KM_PER_S
}

export default function VoyagerLive({ className = '' }: { className?: string }) {
  const { t } = useLanguage()
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const tick = () => {
      if (ref.current) ref.current.textContent = Math.round(distanceNow()).toLocaleString('en-US')
    }
    tick()
    // ~17 km per second: a 100 ms tick makes the last digits visibly run.
    const id = setInterval(tick, 100)
    return () => clearInterval(id)
  }, [])

  return (
    <div className={`rounded-2xl border border-white/10 bg-black/50 backdrop-blur-md px-4 py-3 ${className}`}>
      <p className="eyebrow !text-[10px] flex items-center gap-2">
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60 motion-safe:animate-ping" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
        </span>
        {t('hero.live.label')}
      </p>
      <p className="mt-1.5 font-mono text-base md:text-lg text-white tabular-nums">
        ≈ <span ref={ref} suppressHydrationWarning>{Math.round(ANCHOR_KM).toLocaleString('en-US')}</span> km
      </p>
      <p className="text-[11px] text-white/45 mt-0.5">{t('hero.live.note')}</p>
    </div>
  )
}
