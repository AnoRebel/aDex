// utils/realSatellites.ts
//
// Where real satellites are, for the globe overlay. Import it on demand: most
// people never load the orbit library.

import { degreesLat, degreesLong, eciToEcf, eciToGeodetic, gstime, json2satrec, propagate, type OMMJsonObject, type SatRec } from 'satellite.js'
import type { PlacedSatellite } from './globeOverlay'

const EARTH_KM = 6378.137
/** Higher satellites are drawn at this distance, to stay inside the panel. */
const MAX_RADIUS = 1.2

export interface Satellite { id: number; name: string; orbit: SatRec }

/** Kilometres, km/s, degrees and minutes. */
export interface SatelliteDetails {
  id: number; name: string; altitude: number; speed: number
  latitude: number; longitude: number; period: number; inclination: number
}

export function readOrbits(json: string): Satellite[] {
  return (JSON.parse(json) as OMMJsonObject[]).map(o => ({
    id: Number(o.NORAD_CAT_ID), name: o.OBJECT_NAME, orbit: json2satrec(o),
  }))
}

/** Positions in globe radii. Leaves out any whose orbit no longer computes. */
export function placeSatellites(satellites: Satellite[], date: Date): PlacedSatellite[] {
  const sidereal = gstime(date)
  return satellites.flatMap(({ id, orbit }) => {
    const state = propagate(orbit, date)
    if (!state) return []
    const p = eciToEcf(state.position, sidereal)
    const distance = Math.hypot(p.x, p.y, p.z)
    if (!Number.isFinite(distance) || distance < EARTH_KM) return []
    const scale = Math.min(distance / EARTH_KM, MAX_RADIUS) / distance
    return [{ id, x: p.x * scale, y: p.y * scale, z: p.z * scale }]
  })
}

export function describeSatellite({ id, name, orbit }: Satellite, date: Date): SatelliteDetails | null {
  const state = propagate(orbit, date)
  if (!state) return null
  const { latitude, longitude, height } = eciToGeodetic(state.position, gstime(date))
  const v = state.velocity
  return {
    id, name,
    altitude: height,
    speed: Math.hypot(v.x, v.y, v.z),
    latitude: degreesLat(latitude),
    longitude: degreesLong(longitude),
    period: 2 * Math.PI / orbit.no,
    inclination: orbit.inclo * 180 / Math.PI,
  }
}
