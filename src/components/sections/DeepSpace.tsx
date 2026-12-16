import { motion, useScroll, useTransform } from 'framer-motion'
import { useRef, useState, useEffect, useMemo, useCallback } from 'react'
import { fadeInUp, staggerContainer, easeOutExpo } from '@/animations/variants'
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { useLanguage } from '@/contexts/LanguageContext'
import MagneticButton from '@/components/ui/MagneticButton'
import { mulberry32, quantize } from '@/lib/prng'

const STAR_COUNT = 80

/**
 * Deterministic star field. `Math.random()` in the render body produced
 * different coordinates on the server and the client (a hydration error) and
 * reshuffled every star on any re-render, such as a language change.
 */
function buildStars() {
  const rand = mulberry32(0x5eed)
  return Array.from({ length: STAR_COUNT }, () => {
    const a = rand()
    const b = rand()
    const c = rand()
    return {
      x: quantize(a * 100, 3),
      y: quantize(b * 100, 3),
      size: quantize(c * 1.2 + 0.3, 3),
      delay: quantize(a * 5, 3),
      duration: quantize(b * 4 + 2, 3),
    }
  })
}

export default function DeepSpace() {
  const { t } = useLanguage()
  const ref = useRef<HTMLDivElement>(null)
  const { ref: contentRef, isVisible } = useIntersectionObserver({ threshold: 0.2 })
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const opacity = useTransform(scrollYProgress, [0, 0.3, 0.8, 1], [0, 1, 1, 0.3])
  const scale = useTransform(scrollYProgress, [0, 0.3], [0.9, 1])
  const reducedMotion = usePrefersReducedMotion()
  const [audioOn, setAudioOn] = useState(false)

  const audioRef = useRef<{ ctx: AudioContext; gain: GainNode } | null>(null)

  // Built lazily on the first click: browsers block an AudioContext created
  // without a user gesture, and the previous code rebuilt the whole graph on
  // every toggle.
  const toggleAudio = useCallback(() => {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return

    if (!audioRef.current) {
      const ctx = new AC()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = 55
      gain.gain.value = 0
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      audioRef.current = { ctx, gain }
    }

    const { ctx, gain } = audioRef.current
    const next = !audioOn
    if (ctx.state === 'suspended') void ctx.resume()
    gain.gain.cancelScheduledValues(ctx.currentTime)
    gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime)
    gain.gain.linearRampToValueAtTime(next ? 0.03 : 0, ctx.currentTime + (next ? 1 : 0.5))
    setAudioOn(next)
  }, [audioOn])

  useEffect(() => () => {
    audioRef.current?.ctx.close().catch(() => {})
    audioRef.current = null
  }, [])

  const stars = useMemo(buildStars, [])


  return (
    <motion.section
      ref={ref}
      id="deep-space"
      className="relative min-h-screen flex items-start pt-[18vh] justify-center overflow-hidden"
      style={{ opacity, scale }}
    >
      {/* The Milky Way over Earth's limb, photographed from the ISS
          (NASA, iss044e045215). It sits low so the headline keeps the dark sky. */}
      <div className="absolute inset-x-0 bottom-0 h-[78%] pointer-events-none" aria-hidden="true">
        <img
          src="/images/deep-space.webp"
          alt=""
          width={1600}
          height={687}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-[50%_35%]"
        />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, #000 0%, rgba(0,0,0,0.55) 35%, rgba(0,0,0,0.15) 70%, rgba(0,0,0,0.7) 100%)' }} />
      </div>
      <p className="eyebrow !text-[10px] !text-white/40 absolute bottom-4 right-4 z-10">NASA · ISS Expedition 44</p>

      {stars.map((star, i) => (
        <motion.div
          key={i} className="absolute rounded-full pointer-events-none"
          style={{
            left: `${star.x}%`, top: `${star.y}%`,
            width: star.size, height: star.size,
            background: '#C7D7FF',
            boxShadow: `0 0 ${star.size * 3}px rgba(199,215,255,0.15)`,
          }}
          animate={reducedMotion ? { opacity: 0.3 } : { opacity: [0, 0.4, 0] }}
          transition={{ duration: star.duration, repeat: Infinity, delay: star.delay, ease: 'easeInOut' }}
        />
      ))}

      <motion.div
        ref={contentRef}
        className="relative z-10 text-center px-6 max-w-3xl mx-auto"
        variants={staggerContainer}
        initial="hidden"
        animate={isVisible ? 'visible' : 'hidden'}
      >
        <motion.div variants={fadeInUp} className="mb-6">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full" style={{ background: 'rgba(199,215,255,0.02)', border: '1px solid rgba(199,215,255,0.04)' }}>
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400/60 animate-pulse" />
            <span className="text-[11px] tracking-[0.18em] uppercase font-body text-white">
              {t('deepspace.title')}
            </span>
          </div>
        </motion.div>

        <motion.h2 className="font-heading text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-bold leading-[1.05] mb-8" variants={fadeInUp}>
          <span className="text-white">{t('deepspace.space')}</span>
          <br />
          <span className="text-white">{t('deepspace.neverEnds')}</span>
        </motion.h2>

        <motion.p className="text-base md:text-lg max-w-lg mx-auto mb-12 font-body leading-relaxed text-white/80" variants={fadeInUp}>
          {t('deepspace.subtitle')}
        </motion.p>

        <motion.div className="flex flex-col sm:flex-row items-center justify-center gap-4" variants={fadeInUp}>
          <MagneticButton
            className="text-white"
            style={{
              background: 'rgba(0,0,0,0.5)',
              border: '1px solid rgba(255,255,255,0.2)',
            }}
            href="#hero"
          >
            <span className="flex items-center gap-2 text-white">
              {t('deepspace.rebegin')}
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M8 3v10M3 8l5-5 5 5" stroke="white" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </MagneticButton>

          <button
            onClick={toggleAudio}
            aria-pressed={audioOn}
            className="px-6 py-4 rounded-full font-mono text-[11px] tracking-[0.08em] uppercase transition-all duration-300 backdrop-blur-md"
            style={{
              background: audioOn ? 'rgba(77,163,255,0.08)' : 'rgba(255,255,255,0.02)',
              border: `1px solid ${audioOn ? 'rgba(77,163,255,0.15)' : 'rgba(199,215,255,0.04)'}`,
              color: audioOn ? 'white' : 'white',
            }}
          >
            <span className="flex items-center gap-2">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                {audioOn ? (
                  <><path d="M2 4h2l3-3v10L4 8H2V4z" fill="currentColor"/><path d="M8 4a2.5 2.5 0 010 4M10 3a5 5 0 010 6" stroke="currentColor" strokeWidth="1" strokeLinecap="round"/></>
                ) : (
                  <><path d="M2 4h2l3-3v10L4 8H2V4z" fill="currentColor"/><path d="M8 4l3 4M11 4l-3 4" stroke="currentColor" strokeWidth="1" strokeLinecap="round"/></>
                )}
              </svg>
              {audioOn ? t('deepspace.audio.on') : t('deepspace.audio.off')}
            </span>
          </button>
        </motion.div>
      </motion.div>
    </motion.section>
  )
}
