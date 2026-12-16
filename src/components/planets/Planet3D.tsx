import { useRef, useMemo, useState, useEffect, Suspense } from 'react'
import { Canvas, useFrame, useThree, invalidate } from '@react-three/fiber'
import { OrbitControls, Sphere, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { planetConfigs, type PlanetSVGConfig } from './PlanetSVG'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'

const TEXTURE_BASE = '/textures/'
const RING_TEXTURE = `${TEXTURE_BASE}saturn_ring_alpha.png`

const texturePaths: Record<string, string> = {
  mercury: 'mercury.jpg',
  venus: 'venus_surface.jpg',
  earth: 'earth.jpg',
  mars: 'mars.jpg',
  jupiter: 'jupiter.jpg',
  saturn: 'saturn.jpg',
  uranus: 'uranus.jpg',
  neptune: 'neptune.jpg',
}

/** Axial tilt in degrees. Drives both the visible lean and the ring plane. */
const axialTilt: Record<string, number> = {
  mercury: 0.03, venus: 177.4, earth: 23.44, mars: 25.19,
  jupiter: 3.13, saturn: 26.73, uranus: 97.77, neptune: 28.32,
}

/** Sidereal rotation period in Earth days; negative means retrograde. */
const rotationPeriodDays: Record<string, number> = {
  mercury: 58.6, venus: -243, earth: 1, mars: 1.03,
  jupiter: 0.41, saturn: 0.44, uranus: -0.72, neptune: 0.67,
}

const FALLBACK_ID = 'earth'

function resolvePlanetId(planetId: string): string {
  return texturePaths[planetId] && planetConfigs[planetId] ? planetId : FALLBACK_ID
}

/* -------------------------------------------------------------------------- */
/* Procedural cloud layer                                                      */
/* -------------------------------------------------------------------------- */

function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t)
}

/** Bilinear value noise. Wraps on X so the texture tiles around the sphere. */
function valueNoise(x: number, y: number, period: number): number {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = smoothstep(x - xi)
  const yf = smoothstep(y - yi)
  const wrap = (v: number) => ((v % period) + period) % period
  const x0 = wrap(xi)
  const x1 = wrap(xi + 1)
  const a = hash2(x0, yi)
  const b = hash2(x1, yi)
  const c = hash2(x0, yi + 1)
  const d = hash2(x1, yi + 1)
  return (a + (b - a) * xf) * (1 - yf) + (c + (d - c) * xf) * yf
}

function fbm(x: number, y: number, period: number, octaves = 4): number {
  let value = 0
  let amplitude = 0.5
  let total = 0
  let freq = 1
  for (let i = 0; i < octaves; i++) {
    value += amplitude * valueNoise(x * freq, y * freq, period * freq)
    total += amplitude
    amplitude *= 0.5
    freq *= 2
  }
  return value / total
}

const CLOUD_W = 512
const CLOUD_H = 256
const CLOUD_PERIOD = 8

function generateCloudTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = CLOUD_W
  canvas.height = CLOUD_H
  const ctx = canvas.getContext('2d')!
  const imageData = ctx.createImageData(CLOUD_W, CLOUD_H)
  const data = imageData.data

  for (let y = 0; y < CLOUD_H; y++) {
    const v = y / CLOUD_H
    // Fade detail toward the poles so the cylindrical projection does not streak.
    const latitude = Math.cos((v - 0.5) * Math.PI)
    for (let x = 0; x < CLOUD_W; x++) {
      const u = x / CLOUD_W
      const n = fbm(u * CLOUD_PERIOD, v * (CLOUD_PERIOD / 2) + 0.5, CLOUD_PERIOD)
      // Bias into wispy bands rather than uniform fog.
      const coverage = Math.max(0, (n - 0.42) / 0.58) * (0.35 + latitude * 0.65)
      const alpha = Math.min(255, coverage * 320)
      const idx = (y * CLOUD_W + x) * 4
      data[idx] = 255
      data[idx + 1] = 255
      data[idx + 2] = 255
      data[idx + 3] = alpha
    }
  }

  ctx.putImageData(imageData, 0, 0)
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.colorSpace = THREE.SRGBColorSpace
  texture.needsUpdate = true
  return texture
}

/* -------------------------------------------------------------------------- */
/* Rings                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * RingGeometry ships square-mapped UVs, which smears a radial ring strip.
 * Remap so `u` runs from the inner edge to the outer edge.
 */
function makeRingGeometry(inner: number, outer: number, segments = 160): THREE.RingGeometry {
  const geometry = new THREE.RingGeometry(inner, outer, segments, 1)
  const pos = geometry.attributes.position
  const uv = geometry.attributes.uv
  const v = new THREE.Vector3()
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const radius = v.length()
    uv.setXY(i, (radius - inner) / (outer - inner), 0.5)
  }
  uv.needsUpdate = true
  return geometry
}

function PlanetRings({ inner, outer, opacity }: { inner: number; outer: number; opacity: number }) {
  const ringTexture = useTexture(RING_TEXTURE)
  const geometry = useMemo(() => makeRingGeometry(inner, outer), [inner, outer])

  useEffect(() => {
    ringTexture.colorSpace = THREE.SRGBColorSpace
    ringTexture.wrapS = THREE.ClampToEdgeWrapping
    ringTexture.wrapT = THREE.ClampToEdgeWrapping
  }, [ringTexture])

  useEffect(() => () => geometry.dispose(), [geometry])

  // The parent group already carries the axial tilt; -90 degrees on X drops the
  // ring into the equatorial plane instead of leaving it facing the camera.
  return (
    <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]}>
      <meshBasicMaterial
        map={ringTexture}
        alphaMap={ringTexture}
        transparent
        opacity={opacity}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  )
}

/* -------------------------------------------------------------------------- */
/* Planet                                                                      */
/* -------------------------------------------------------------------------- */

interface MeshProps {
  planetId: string
  config: PlanetSVGConfig
  animate: boolean
  quality: 'low' | 'high'
}

function PlanetMesh({ planetId, config, animate, quality }: MeshProps) {
  const meshRef = useRef<THREE.Mesh>(null)
  const cloudsRef = useRef<THREE.Mesh>(null)
  const hazeRef = useRef<THREE.Mesh>(null)

  const mapTexture = useTexture(TEXTURE_BASE + texturePaths[planetId])
  const hasClouds = planetId === 'earth'
  const cloudTexture = useMemo(() => (hasClouds ? generateCloudTexture() : null), [hasClouds])

  useEffect(() => () => { cloudTexture?.dispose() }, [cloudTexture])

  useEffect(() => {
    mapTexture.colorSpace = THREE.SRGBColorSpace
    mapTexture.anisotropy = 4
    mapTexture.needsUpdate = true
  }, [mapTexture])

  const atmosphereColor = useMemo(
    () => new THREE.Color(config.atmosphereColor),
    [config.atmosphereColor],
  )

  const radTilt = (axialTilt[planetId] ?? 0) * (Math.PI / 180)
  const segments = quality === 'high' ? 64 : 32
  // One Earth day of spin lasts ~6s of wall clock, so slow worlds still read as moving.
  const angularSpeed = (Math.PI * 2) / (6 * (rotationPeriodDays[planetId] ?? 1))

  useFrame((_, delta) => {
    if (!animate) return
    const step = Math.min(delta, 0.1)
    if (meshRef.current) meshRef.current.rotation.y += step * angularSpeed
    if (cloudsRef.current) cloudsRef.current.rotation.y += step * angularSpeed * 1.15
    if (hazeRef.current) hazeRef.current.rotation.y += step * angularSpeed * 0.5
  })

  return (
    <group rotation={[0, 0, radTilt]}>
      <Sphere ref={meshRef} args={[1, segments, segments]}>
        <meshStandardMaterial map={mapTexture} roughness={0.85} metalness={0.02} />
      </Sphere>

      {cloudTexture && (
        <Sphere ref={cloudsRef} args={[1.012, segments, segments]}>
          <meshStandardMaterial
            map={cloudTexture}
            alphaMap={cloudTexture}
            transparent
            opacity={0.55}
            roughness={1}
            depthWrite={false}
          />
        </Sphere>
      )}

      {config.atmosphereWidth > 0 && (
        <Sphere ref={hazeRef} args={[1.06, 32, 32]}>
          <meshBasicMaterial
            color={atmosphereColor}
            transparent
            opacity={0.1 + config.atmosphereWidth * 0.5}
            side={THREE.BackSide}
            depthWrite={false}
          />
        </Sphere>
      )}

      {planetId === 'saturn' && <PlanetRings inner={1.24} outer={2.32} opacity={0.95} />}
      {planetId === 'uranus' && <PlanetRings inner={1.55} outer={2.0} opacity={0.32} />}
    </group>
  )
}

/**
 * `setFrameloop` updates R3F state but never restarts the global rAF loop, so a
 * canvas paused with `never` would stay black when it scrolls back into view.
 */
function FrameloopController({ active }: { active: boolean }) {
  const setFrameloop = useThree((s) => s.setFrameloop)
  useEffect(() => {
    setFrameloop(active ? 'always' : 'never')
    if (active) invalidate()
  }, [active, setFrameloop])
  return null
}

function Starfield({ count, animate }: { count: number; animate: boolean }) {
  const starsRef = useRef<THREE.Points>(null)
  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      const r = 50 + Math.random() * 100
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      positions[i * 3 + 2] = r * Math.cos(phi)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return g
  }, [count])

  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame((_, delta) => {
    if (animate && starsRef.current) starsRef.current.rotation.y += delta * 0.002
  })

  return (
    <points ref={starsRef} geometry={geometry}>
      <pointsMaterial size={0.12} color="#FFFFFF" transparent opacity={0.5} sizeAttenuation />
    </points>
  )
}

/** Camera framing per planet: ringed worlds sit farther back so the rings fit. */
function cameraFor(id: string): [number, number, number] {
  if (id === 'saturn') return [0, 2.4, 10.6]
  if (id === 'uranus') return [0, 1.9, 9.2]
  return [0, 0.35, 5.2]
}

/**
 * The Canvas `camera` prop is only read on mount, so a model that switches
 * planet in place (the spotlight) kept Earth's framing for Saturn and cropped
 * its rings. Re-frame whenever the planet changes.
 */
function CameraRig({ id }: { id: string }) {
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    camera.position.set(...cameraFor(id))
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
    invalidate()
  }, [camera, id])
  return null
}

/* -------------------------------------------------------------------------- */
/* Public component                                                            */
/* -------------------------------------------------------------------------- */

interface Planet3DProps {
  planetId: string
  /** Rendered box in px. The canvas fills its parent and never exceeds this. */
  size?: number
  className?: string
}

export default function Planet3D({ planetId, size = 240, className }: Planet3DProps) {
  const id = resolvePlanetId(planetId)
  const config = planetConfigs[id]
  const wrapperRef = useRef<HTMLDivElement>(null)
  const reducedMotion = usePrefersReducedMotion()
  const [intersecting, setIntersecting] = useState(true)
  const [pageVisible, setPageVisible] = useState(true)
  const [quality, setQuality] = useState<'low' | 'high'>('high')

  // Do not burn frames on a canvas nobody is looking at. Intersection and page
  // visibility are tracked separately so either one coming back resumes render.
  useEffect(() => {
    const el = wrapperRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => setIntersecting(entry.isIntersecting),
      { rootMargin: '120px' },
    )
    observer.observe(el)

    const onVisibility = () => setPageVisible(!document.hidden)
    onVisibility()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  useEffect(() => {
    const cores = navigator.hardwareConcurrency ?? 4
    const coarse = window.matchMedia?.('(pointer: coarse)').matches
    setQuality(cores <= 4 || coarse ? 'low' : 'high')
  }, [])

  const inView = intersecting && pageVisible
  const animate = !reducedMotion

  return (
    <div
      ref={wrapperRef}
      className={className}
      style={{ width: '100%', height: '100%', minHeight: size, maxHeight: size, overflow: 'hidden' }}
    >
      <Canvas
        // Ringed worlds need camera elevation or the rings read as a single
        // line, and enough distance that the outer ring edge (2.32 radii for
        // Saturn, 2.0 for Uranus) fits the square canvas instead of being cut.
        camera={{ position: cameraFor(id), fov: 25 }}
        dpr={[1, quality === 'high' ? 2 : 1.5]}
        // react-use-measure's scroll tracking races with the smooth-scroll loop
        // and could report a 0x0 box at mount, leaving the canvas unconfigured.
        resize={{ scroll: false, debounce: { scroll: 0, resize: 0 } }}
        frameloop={inView ? 'always' : 'never'}
        gl={{ antialias: quality === 'high', alpha: true, powerPreference: 'high-performance' }}
        style={{ background: 'transparent' }}
        aria-label={`Interactive 3D model of ${config.id}`}
      >
        <ambientLight intensity={0.35} />
        <directionalLight position={[6, 3, 5]} intensity={2.1} />
        <directionalLight position={[-5, -2, -4]} intensity={0.35} color="#4488FF" />
        {/* Suspense lives INSIDE Canvas: suspending outside tears down and
            rebuilds the WebGL context every time a texture loads. */}
        <FrameloopController active={inView} />
        <CameraRig id={id} />
        <Suspense fallback={null}>
          <Starfield count={quality === 'high' ? 1200 : 500} animate={animate} />
          <PlanetMesh planetId={id} config={config} animate={animate} quality={quality} />
        </Suspense>
        <OrbitControls
          enableZoom={false}
          enablePan={false}
          rotateSpeed={0.4}
          enableDamping
          dampingFactor={0.08}
          minPolarAngle={Math.PI / 6}
          maxPolarAngle={Math.PI / 1.5}
        />
      </Canvas>
    </div>
  )
}
