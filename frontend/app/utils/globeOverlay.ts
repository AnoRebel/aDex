// utils/globeOverlay.ts
//
// Satellites and connection traces, drawn over either globe. The two globes turn
// differently, so each passes a `view` function; everything here works on unit
// vectors with +z at the north pole. No DOM, so the globe worker can use it.

export interface Vec { x: number; y: number; z: number }
/** Position as seen by the viewer, in globe radii: right, up, and towards them. */
export interface ViewPoint { right: number; up: number; depth: number }

export interface Trace { latitude: number; longitude: number; count: number }

export interface Overlay {
  /** The user's own position, or null while it is unknown. */
  home: Vec | null
  traces: Trace[]
  satellites: boolean
  accent: string
  satelliteColour: string
}

const DEG = Math.PI / 180

export function toVec(lat: number, lon: number): Vec {
  const c = Math.cos(lat * DEG)
  return { x: c * Math.cos(lon * DEG), y: c * Math.sin(lon * DEG), z: Math.sin(lat * DEG) }
}

/** Points along the great circle from a to b, raised in the middle. Empty when
 *  the two are the same place. */
export function arcPoints(a: Vec, b: Vec, steps = 24): Vec[] {
  const angle = Math.acos(Math.min(1, Math.max(-1, a.x * b.x + a.y * b.y + a.z * b.z)))
  const s = Math.sin(angle)
  if (s < 1e-3) return []
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps
    const p = Math.sin((1 - t) * angle) / s
    const q = Math.sin(t * angle) / s
    const lift = 1 + 0.12 * angle * Math.sin(t * Math.PI)
    return { x: (a.x * p + b.x * q) * lift, y: (a.y * p + b.y * q) * lift, z: (a.z * p + b.z * q) * lift }
  })
}

/** Decorative circular orbits: tilt, where it crosses the equator, start, all in
 *  degrees; seconds per turn; distance from the centre in globe radii. */
const ORBITS = [
  { tilt: 52, node: 0, start: 0, period: 40, radius: 1.12 },
  { tilt: 52, node: 120, start: 80, period: 40, radius: 1.12 },
  { tilt: 98, node: 40, start: 200, period: 55, radius: 1.16 },
  { tilt: 98, node: 160, start: 310, period: 55, radius: 1.16 },
  { tilt: 63, node: 250, start: 150, period: 75, radius: 1.2 },
  { tilt: 28, node: 300, start: 30, period: 65, radius: 1.18 },
] as const

export function satellitePosition(index: number, seconds: number): Vec {
  const o = ORBITS[index]!
  const u = o.start * DEG + (seconds / o.period) * 2 * Math.PI
  const n = o.node * DEG
  const i = o.tilt * DEG
  return {
    x: o.radius * (Math.cos(n) * Math.cos(u) - Math.sin(n) * Math.sin(u) * Math.cos(i)),
    y: o.radius * (Math.sin(n) * Math.cos(u) + Math.cos(n) * Math.sin(u) * Math.cos(i)),
    z: o.radius * Math.sin(u) * Math.sin(i),
  }
}

/** Something past the edge of the disc shows even on the far side. */
export function isHidden(p: ViewPoint): boolean {
  return p.depth < 0 && p.right * p.right + p.up * p.up < 1
}

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

export function drawOverlay(
  ctx: Ctx,
  view: (v: Vec) => ViewPoint,
  cx: number, cy: number, radius: number,
  overlay: Overlay,
  seconds: number,
) {
  const line = (points: Vec[]) => {
    ctx.beginPath()
    let pen = false
    for (const point of points) {
      const p = view(point)
      if (isHidden(p)) { pen = false; continue }
      const x = cx + p.right * radius
      const y = cy - p.up * radius
      if (pen) ctx.lineTo(x, y)
      else { ctx.moveTo(x, y); pen = true }
    }
    ctx.stroke()
  }
  const dot = (point: Vec, size: number) => {
    const p = view(point)
    if (isHidden(p)) return
    ctx.beginPath()
    ctx.arc(cx + p.right * radius, cy - p.up * radius, size, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.save()
  ctx.strokeStyle = ctx.fillStyle = overlay.accent
  for (const trace of overlay.traces) {
    const there = toVec(trace.latitude, trace.longitude)
    ctx.globalAlpha = 0.95
    dot(there, 1.6)
    const arc = overlay.home ? arcPoints(overlay.home, there) : []
    if (!arc.length) continue
    ctx.globalAlpha = 0.55
    ctx.lineWidth = Math.min(2, 0.8 + Math.log2(trace.count) * 0.25)
    line(arc)
    // A pulse travelling outwards shows which end is which.
    ctx.globalAlpha = 1
    dot(arc[Math.floor((seconds / 2.5 % 1) * arc.length)]!, 1.4)
  }

  if (overlay.satellites) {
    ctx.strokeStyle = ctx.fillStyle = overlay.satelliteColour
    ctx.lineWidth = 0.8
    ORBITS.forEach((orbit, i) => {
      ctx.globalAlpha = 0.35
      line(Array.from({ length: 9 }, (_, k) => satellitePosition(i, seconds - (k / 8) * orbit.period * 0.09)))
      ctx.globalAlpha = 1
      dot(satellitePosition(i, seconds), 1.8)
    })
  }
  ctx.restore()
}
