interface SharedMouse {
  x: number
  y: number
  normalizedX: number
  normalizedY: number
}

const shared = { x: 0, y: 0, nx: 0, ny: 0 }
let ticking = false

if (typeof window !== 'undefined') {
  window.addEventListener(
    'mousemove',
    (e) => {
      shared.x = e.clientX
      shared.y = e.clientY
      if (!ticking) {
        ticking = true
        requestAnimationFrame(() => {
          shared.nx = (shared.x / window.innerWidth) * 2 - 1
          shared.ny = (shared.y / window.innerHeight) * 2 - 1
          ticking = false
        })
      }
    },
    { passive: true },
  )
}

/**
 * Reads the latest pointer position without triggering a React render.
 *
 * The previous `useMousePosition()` hook called `setState` inside a
 * requestAnimationFrame loop, re-rendering its owner 60 times a second. Consume
 * this from an animation loop (see `useMouseParallax`) instead.
 */
export function getSharedMouse(): SharedMouse {
  return { x: shared.x, y: shared.y, normalizedX: shared.nx, normalizedY: shared.ny }
}
