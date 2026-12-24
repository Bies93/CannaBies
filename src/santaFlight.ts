import type { Game } from './game'
import { clamp, cos, sin, type P } from './geo'
import { bounds } from './layout'
import { gravity } from './gameplayMotion'

// Reverse beyond the skyline. Render, throw prediction and the physics
// substeps all sample this clock, including during combat slow motion.
export function sleighAt(t: number) {
  const lap = (t + 4) / 22,
    pass = Math.floor(lap),
    dir = pass % 2 ? -1 : 1
  const x = dir * ((lap - pass) * 90 - 45)
  const horizon = clamp((Math.abs(x) - 32) / 13) ** 2
  return {
    pass,
    dir,
    scale: 1 - horizon,
    x,
    y: 2.92 + 0.265 * sin(0.72 * t) + 1.15 * horizon,
    z: bounds.z1 + 9.4 + 0.57 * sin(0.43 * t) + 32 * horizon,
  }
}
export const frost: P = [0.24, 0.95, 1]

// Exact displacement under Jolt's fixed-step damping and gravity. The
// preview, the hand-off after the wind-up and the in-flight assist agree.
export function course(x: number, y: number, z: number, arrival: number, remaining: number) {
  const a = sleighAt(arrival)
  const dt = 1 / 120,
    q = 1 - 0.07 * dt
  const time = Math.max(dt, Math.round(remaining / dt) * dt)
  const travel = (q * dt * (1 - q ** Math.round(time / dt))) / (1 - q)
  const fall = (gravity * q * dt * (time - travel)) / (1 - q)
  return { x, y, z, vx: (a.x - x) / travel, vy: (a.y + 1 - y + fall) / travel, vz: (a.z - z) / travel }
}

export function intercept(g: Game, charge: number, x: number, y: number, z: number, tracking: boolean) {
  // A short deliberate hold is enough, even from the far side of the square.
  if (charge < 0.095) return
  const now = sleighAt(g.clock)
  if (Math.abs(now.x) > 31 || !g.world.christmas.flight.available(now.pass) || g.ragdolls.guiding) return
  const { position: p, rotation: r } = g.camera
  const ax = now.x - p.x,
    ay = now.y + 1 - p.y,
    az = now.z - p.z
  const d = Math.hypot(ax, ay, az)
  const dot = ((ax * sin(r.y) + az * cos(r.y)) * cos(r.x) - ay * sin(r.x)) / d
  // Hysteresis covers hand tremor and the time it takes to let go, but
  // does not follow a deliberate turn away from the sleigh.
  const cone = 0.064 + Math.min(0.122, 1.57 / d) + (tracking ? 0.046 : 0)
  if (dot < cos(cone)) return
  const range = Math.hypot(x - now.x, y - now.y - 1, z - now.z)
  const time = Math.round(clamp(0.5 + 0.032 * range, 0.76, 2.43) * 120) / 120
  const arrival = g.clock + time
  const a = sleighAt(arrival)
  // Leave time for the release animation before the target recedes.
  if (a.pass !== now.pass || Math.abs(a.x) > 30.85) return
  return { time, shot: course(x, y, z, arrival, time), dot }
}

export function marker(g: Game, x: number, y: number, z: number) {
  const a = sleighAt(g.clock)
  const r = 1.97 + 0.105 * sin(g.clock * 8)
  const { x: p, y: h } = g.camera.rotation
  const X: P = [cos(h) * r, 0, -sin(h) * r],
    Y: P = [sin(h) * sin(p) * r, cos(p) * r, cos(h) * sin(p) * r]
  g.fx.quad(a.x, a.y + 1, a.z, X, Y, frost, 0.98, 8, 1)
  // A smaller gold star shows how far ahead the guest will arrive.
  g.fx.quad(x, y, z, [cos(h) * 0.59, 0, -sin(h) * 0.59], [0, 0.59, 0], [1, 0.77, 0.24], 1, 38)
}
