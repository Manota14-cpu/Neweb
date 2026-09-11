/**
 * Deterministic pseudo-random numbers for values that are rendered on both the
 * server and the client (star positions, flare timings, and so on).
 *
 * `Math.random()` obviously desyncs, but so does a `Math.sin`-based hash: the
 * spec does not require sin to be bit-identical across engines, and Node and
 * V8-in-the-browser really do differ in the last few digits — enough for React
 * to flag a hydration mismatch on an inline `style` string.
 *
 * mulberry32 uses only integer operations (`Math.imul`, shifts, `>>>`), which
 * are exactly specified, so every engine produces the same sequence.
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Rounds to `decimals` places so serialized style strings stay short and stable. */
export function quantize(value: number, decimals = 4): number {
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}
