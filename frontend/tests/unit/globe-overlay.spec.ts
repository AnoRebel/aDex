// tests/unit/globe-overlay.spec.ts

import { describe, expect, it } from 'vitest'
import { arcPoints, isHidden, satellitePosition, toVec, type Vec } from '~/utils/globeOverlay'

const length = (v: Vec) => Math.hypot(v.x, v.y, v.z)

describe('globe overlay', () => {
  it('places the pole and the equator', () => {
    expect(toVec(90, 0).z).toBeCloseTo(1)
    expect(toVec(0, 90)).toMatchObject({ x: expect.closeTo(0), y: expect.closeTo(1), z: expect.closeTo(0) })
  })

  it('draws an arc that starts and ends on the ground and rises between', () => {
    const a = toVec(-6.8, 39.3)
    const b = toVec(39.5, -97.5)
    const arc = arcPoints(a, b)
    expect(arc[0]!.x).toBeCloseTo(a.x)
    expect(arc.at(-1)!.z).toBeCloseTo(b.z)
    expect(length(arc[12]!)).toBeGreaterThan(1.1)
    expect(arcPoints(a, a)).toEqual([])
  })

  it('keeps satellites on a circle within their tilt', () => {
    for (let s = 0; s < 80; s++) {
      const p = satellitePosition(0, s)
      expect(length(p)).toBeCloseTo(1.12)
      expect(Math.abs(p.z)).toBeLessThanOrEqual(1.12 * Math.sin(52 * Math.PI / 180) + 1e-9)
    }
  })

  it('hides only what the globe covers', () => {
    expect(isHidden({ right: 0, up: 0, depth: -1 })).toBe(true)
    expect(isHidden({ right: 0, up: 0, depth: 1 })).toBe(false)
    expect(isHidden({ right: 1.1, up: 0, depth: -0.3 })).toBe(false)
  })
})
