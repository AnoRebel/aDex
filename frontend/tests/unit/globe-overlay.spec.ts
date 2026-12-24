// tests/unit/globe-overlay.spec.ts

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { arcPoints, GlobeCamera, isHidden, pickItem, satellitePosition, toVec, type Vec } from '~/utils/globeOverlay'
import { describeSatellite, readOrbits, placeSatellites } from '~/utils/realSatellites'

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

describe('real satellites', () => {
  it('places the space station by its published orbit', () => {
    const json = readFileSync(resolve(import.meta.dirname, '../fixtures/iss-orbit.json'), 'utf8')
    const [orbits, epoch] = [readOrbits(json), new Date(`${JSON.parse(json)[0].EPOCH.slice(0, 23)}Z`)]
    let highest = 0
    for (let minute = 0; minute < 93; minute++) {
      const [p] = placeSatellites(orbits, new Date(epoch.getTime() + minute * 60_000))
      const radius = Math.hypot(p!.x, p!.y, p!.z)
      expect(radius).toBeGreaterThan(1.06) // about 420 km up
      expect(radius).toBeLessThan(1.07)
      highest = Math.max(highest, Math.asin(p!.z / radius) * 180 / Math.PI)
    }
    expect(highest).toBeGreaterThan(51)
    expect(highest).toBeLessThan(52)
  })

  it('describes the space station', () => {
    const json = readFileSync(resolve(import.meta.dirname, '../fixtures/iss-orbit.json'), 'utf8')
    const d = describeSatellite(readOrbits(json)[0]!, new Date(`${JSON.parse(json)[0].EPOCH.slice(0, 23)}Z`))!
    expect(d.name).toContain('ISS')
    expect(d.altitude).toBeGreaterThan(400)
    expect(d.altitude).toBeLessThan(450)
    expect(d.speed).toBeCloseTo(7.66, 1)
    expect(d.period).toBeCloseTo(93, 0)
    expect(d.inclination).toBeCloseTo(51.6, 1)
  })
})

describe('globe camera', () => {
  const overlay = {
    home: toVec(-6.8, 39.3), traces: [{ country: 'US', latitude: 39.5, longitude: -97.5, count: 1, addresses: [] }],
    satellites: [{ id: 25544, x: 0, y: 1.1, z: 0 }], accent: '', satelliteColour: '',
  }
  it('turns to face a place, where a click then picks it', () => {
    const camera = new GlobeCamera(-0.26, 0.1)
    camera.face(overlay.home)
    expect(camera.view(overlay.home).depth).toBeCloseTo(1)
    expect(pickItem(overlay, camera.view, 3, -3, 200)).toBe('home')
    expect(pickItem(overlay, camera.view, 80, 80, 200)).toBeNull()
    camera.face(overlay.satellites[0]!)
    expect(pickItem(overlay, camera.view, 0, 0, 200)).toBe('satellite:25544')
    camera.face(toVec(-39.5, 82.5)) // the far side from the United States
    expect(pickItem(overlay, camera.view, 0, 0, 200)).toBeNull()
  })
  it('spins until held, and follows a drag', () => {
    const camera = new GlobeCamera(0, 0.1)
    camera.advance(100)
    expect(camera.lon).toBeCloseTo(0.01)
    const front = toVec(0, camera.lon * 180 / Math.PI)
    camera.drag(20, 10, 200)
    const moved = camera.view(front)
    expect(moved.right).toBeGreaterThan(0)
    expect(moved.up).toBeLessThan(0)
    const held = camera.lon
    camera.advance(100)
    expect(camera.lon).toBe(held)
  })
})
