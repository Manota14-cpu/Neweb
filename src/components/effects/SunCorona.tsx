import { motion } from 'framer-motion'
import { useMemo } from 'react'
import { useMouseParallax } from '@/hooks/useMouseParallax'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { mulberry32, quantize } from '@/lib/prng'

export default function SunCorona() {
  const reducedMotion = usePrefersReducedMotion()
  const ref = useMouseParallax<HTMLDivElement>({
    strengthX: -8,
    prefix: 'translate(-50%, -50%) ',
    enabled: !reducedMotion,
  })

  // Deterministic flare timing: Math.random() during render desynced SSR markup.
  const flares = useMemo(() => {
    const rand = mulberry32(0xf1a2e)
    return Array.from({ length: 12 }, (_, i) => ({
      angle: quantize((i / 12) * 360, 3),
      len: quantize(38 + rand() * 20, 3),
      duration: quantize(2 + rand(), 3),
      delay: quantize(i * 0.3, 3),
    }))
  }, [])

  return (
    <motion.div
      ref={ref}
      className="absolute"
      style={{
        width: '80vmin',
        height: '80vmin',
        left: '50%',
        top: '50%',
      }}
    >
      <motion.div
        className="absolute inset-0 rounded-full"
        style={{
          background: 'radial-gradient(circle at 50% 50%, rgba(255,200,100,0.15) 0%, rgba(255,150,50,0.08) 30%, rgba(255,100,30,0.03) 60%, transparent 80%)',
          filter: 'blur(30px)',
        }}
        animate={{ scale: [1, 1.05, 1] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
      />

      <motion.div
        className="absolute inset-[5%] rounded-full"
        style={{
          background: 'radial-gradient(circle at 50% 50%, #FFD700 0%, #FF8C00 40%, #FF4500 70%, transparent 85%)',
          filter: 'blur(40px)',
          opacity: 0.4,
        }}
        animate={{ scale: [1, 1.08, 1], opacity: [0.3, 0.5, 0.3] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      />

      <motion.div
        className="absolute inset-[15%] rounded-full"
        style={{
          background: 'radial-gradient(circle at 50% 50%, rgba(255,215,0,0.6), rgba(255,140,0,0.3) 50%, transparent 70%)',
          filter: 'blur(20px)',
        }}
        animate={{ scale: [1, 1.12, 1] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
      />

      <motion.div
        className="absolute inset-[25%] rounded-full"
        style={{
          background: 'radial-gradient(circle at 50% 50%, rgba(255,255,200,0.9), rgba(255,200,100,0.5) 30%, rgba(255,150,50,0.2) 60%, transparent)',
          filter: 'blur(8px)',
          boxShadow: '0 0 100px rgba(255,200,100,0.2), 0 0 200px rgba(255,150,50,0.1)',
        }}
      />

      <motion.div
        className="absolute inset-[35%] rounded-full"
        style={{
          background: 'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.95), rgba(255,255,200,0.5) 50%, transparent)',
          filter: 'blur(4px)',
        }}
      />

      {flares.map((flare, i) => (
        <motion.div
          key={i}
          className="absolute"
          style={{
            width: 2,
            height: `${flare.len}%`,
            left: '50%',
            top: `${50 - flare.len / 2}%`,
            transformOrigin: 'center center',
            rotate: `${flare.angle}deg`,
            background: 'linear-gradient(to top, rgba(255,200,100,0.15), transparent)',
            filter: 'blur(1px)',
          }}
          animate={reducedMotion ? undefined : { opacity: [0.1, 0.3, 0.1], scaleY: [1, 1.3, 1] }}
          transition={{
            duration: flare.duration,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: flare.delay,
          }}
        />
      ))}
    </motion.div>
  )
}
