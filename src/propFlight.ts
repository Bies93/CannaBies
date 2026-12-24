import type { Game } from './game'
import type { LooseBody } from './gameplayProps'
import { clamp, cos, sin, type P } from './geo'
import { dist } from './physics'

const gravity = 13.6
export function launchSpin(power: number) {
  return 7 + power * 9
}
export function extent(b: LooseBody, lean = b.lean) {
  return b.round ? b.r : Math.hypot(b.spec.h * cos(lean), b.r * sin(lean))
}
type Flight = { x: number; y: number; z: number; vx: number; vy: number; vz: number }

// The preview and the physical body use the same drag integral. A longer frame
// can be split at a collision without changing the rest of the free flight.
export function fly(b: Flight, drag: number, dt: number) {
  const keep = Math.exp(-drag * dt),
    travel = (1 - keep) / drag
  b.x += b.vx * travel
  b.z += b.vz * travel
  b.y += b.vy * dt - gravity * dt * dt * 0.5
  b.vx *= keep
  b.vz *= keep
  b.vy -= gravity * dt
}
export function shot(g: Game, b: LooseBody, power: number): Flight {
  const { x, y, z } = b,
    p = g.player,
    cam = g.camera,
    eye = cam.position
  const speed = b.spec.speed * (1 + power * 1.04)
  const s = sin(cam.rotation.y),
    c = cos(cam.rotation.y),
    pitch = cam.rotation.x
  const dx = s * cos(pitch),
    dy = -sin(pitch),
    dz = c * cos(pitch)
  const reach = dist(eye, p) + 5 + power * 9
  // Converge the offset throwing arm with the reticle. Give low, quick throws
  // enough loft to reach somebody a few paces ahead.
  let vx = eye.x + dx * reach - x,
    vy = eye.y + dy * reach - y,
    vz = eye.z + dz * reach - z
  const scale = speed / Math.hypot(vx, vy, vz)
  const result = {
    x,
    y,
    z,
    vx: vx * scale + p.vx,
    vy: vy * scale + p.vy + cos(pitch) * 1.46,
    vz: vz * scale + p.vz,
  }
  let best = Infinity
  for (const n of g.guests) {
    if (n.mode !== 'free') continue
    const h = n.lift + 0.72 * n.size
    const ax = n.x - eye.x,
      ay = h - eye.y,
      az = n.z - eye.z
    const forward = ax * dx + ay * dy + az * dz
    if (forward < 0.1 || (n.x - p.x) * s + (n.z - p.z) * c < 0.31) continue
    const miss = Math.hypot(ax - forward * dx, ay - forward * dy, az - forward * dz)
    if (miss > 0.24 + forward * 0.074) continue
    const range = Math.hypot(n.x - x, h - y, n.z - z)
    const rank = miss / forward + range * 0.0025
    if (
      range < b.r ||
      rank >= best ||
      range > speed * 0.79 ||
      !g.town.sight(b, n, y, h) ||
      !g.town.sight(eye, n, eye.y, h)
    )
      continue
    // Short lead only at the instant of release. Once airborne every miss,
    // deflection and ricochet is resolved by the same world contacts.
    let time = Math.max(0.035, range / speed)
    let factor = 1
    for (let i = 0; i < 4; i++) {
      const travel = -Math.expm1(-b.spec.drag * time) / b.spec.drag
      const lead = Math.min(time, 0.29)
      vx = (n.x - x + n.vx * lead) / travel - p.vx
      vz = (n.z - z + n.vz * lead) / travel - p.vz
      vy = (h - y) / time + gravity * time * 0.5 - p.vy
      factor = Math.hypot(vx, vy, vz) / speed
      time *= factor
    }
    if (Math.abs(factor - 1) > 0.09) continue
    best = rank
    result.vx = p.vx + vx / factor
    result.vy = p.vy + vy / factor
    result.vz = p.vz + vz / factor
  }
  return result
}
export function preview(g: Game, b: LooseBody, power: number) {
  const path = shot(g, b, power),
    cam = g.camera,
    yaw = cam.rotation.y
  const c = cos(yaw),
    s = sin(yaw)
  const color: P = [1, 0.73 + 0.24 * power, 0.39]
  const dt = 1 / 120
  let lean = -0.18
  let half = extent(b, lean)
  for (let i = 1; i <= 280; i++) {
    const last = path.y - half
    lean += launchSpin(power) * dt
    half = extent(b, lean)
    fly(path, b.spec.drag, dt)
    const { x, y, z } = path
    const floor = g.town.support(path, b.r * 0.73, last + 0.028, true)
    const ground = y <= floor + half
    const wall = !g.town.clear(x, z, b.r, y - half) || y + half >= g.town.ceiling(path, b.r, y - half)
    if (ground || wall) {
      const size = 0.21 + b.r * 0.41
      g.fx.quad(
        x,
        ground ? floor + 0.035 : y,
        z,
        [size * c, 0, -size * s],
        ground ? [size * s, 0, size * c] : [0, size, 0],
        color,
        0.89,
        8,
        1,
      )
      break
    }
    // End the dots at the first likely contact instead of painting a
    // misleading landing point behind the person in the crosshair.
    if (i % 2 === 0 && y < 2.1) {
      const lead = Math.min(i * dt, 0.29)
      for (const n of g.guests) {
        if (n.mode !== 'free') continue
        const reach = b.r + 0.175 * n.size
        const dx = n.x + n.vx * lead - x,
          dz = n.z + n.vz * lead - z
        if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue
        const dy = clamp(y, n.lift + 0.14 * n.size, n.lift + 1.06 * n.size) - y
        if (dx * dx + dy * dy + dz * dz > reach * reach) continue
        const size = 0.133 + 0.024 * sin(g.clock * 8)
        g.fx.quad(x, y, z, [size * c, 0, -size * s], [0, size, 0], [1, 0.85, 0.39], 0.91, 8, 1)
        return
      }
    }
    if (i % 5) continue
    const r = clamp(dist(cam.position, path) * 0.005, 0.023, 0.083) * (1 + 0.19 * sin(14 * g.clock - i * 0.25))
    g.fx.quad(x, y, z, [r * c, 0, -r * s], [0, r, 0], color, 0.91, 14)
  }
}
