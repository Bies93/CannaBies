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

export function intercept(g: Game, charge: number, x: number, y: number, z: number, committed: boolean) {
  if (charge < 0.36) return
  const now = sleighAt(g.clock)
  if (Math.abs(now.x) > 31 || !g.world.christmas.flight.available(now.pass)) return
  const { position: p, rotation: r } = g.camera
  const ax = now.x - p.x,
    ay = now.y + 1 - p.y,
    az = now.z - p.z
  const d = Math.hypot(ax, ay, az)
  const dot = ((ax * sin(r.y) + az * cos(r.y)) * cos(r.x) - ay * sin(r.x)) / d
  // Keep the lock through the short wrist animation after button-up.
  if (!committed && dot < cos(0.041 + Math.min(0.127, 1.28 / d))) return

  // Only a charged, on-target throw gets extra reach. Solve for a moving
  // target with Jolt's discrete gravity and drag, then leave the body free.
  const dt = 1 / 120,
    q = 1 - 0.07 * dt
  const range = Math.hypot(x - now.x, y - now.y - 1, z - now.z)
  const start = Math.round(clamp(0.43 + 0.032 * range, 0.66, 2.38) / dt)
  for (let i = start; i <= 315; i += 3) {
    const time = i * dt,
      a = sleighAt(g.clock + time)
    if (now.pass !== a.pass || Math.abs(a.x) > 30.7) return
    const travel = (q * dt * (1 - q ** i)) / (1 - q)
    const fall = (gravity * q * dt * (time - travel)) / (1 - q)
    const vx = (a.x - x) / travel,
      vy = (a.y + 1 - y + fall) / travel,
      vz = (a.z - z) / travel
    if (Math.hypot(vx, vy, vz) <= 14 + 25 * charge) return { time, shot: { x, y, z, vx, vy, vz } }
  }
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
