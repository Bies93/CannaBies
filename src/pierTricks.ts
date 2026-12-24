import type { Game } from './game'
import { arena, beacon, pump } from './layout'
import { dist, type Point } from './physics'
import { clamp, cos, sin, tau, type P } from './geo'

const pink: P = [1, 0.12, 0.44],
  cyan: P = [0.1, 0.84, 1],
  amber: P = [1, 0.62, 0.09]
const colours = [pink, cyan, amber]
const pads = [arena, beacon, pump]
export type Rebound = { from: P; speed: P; catchable: boolean }

// All three attractions reuse the existing particle batch and physics pool.
// The harbour is quiet until the player lands a throw or stamps on the plate.
export class PierTricks {
  private pressure = 0
  private spring = 0
  private disco = 0
  private pulse = 0
  constructor(private g: Game) {}
  reset() {
    this.pressure = this.spring = this.disco = this.pulse = 0
  }
  private confetti(at: Point, y: number, colour?: P) {
    const g = this.g
    for (let i = 0; i < 12 * g.world.detail; i++) {
      const a = i * 2.4,
        r = 1 + Math.random() * 4.6
      g.fx.spawn(
        colour ? 2 : 3,
        at.x,
        y,
        at.z,
        sin(a) * r,
        3 + Math.random() * 4.8,
        cos(a) * r,
        colour ? 0.078 : 0.14,
        colour ?? colours[i % 3],
        1 + Math.random() * 0.79,
      )
    }
  }
  trampoline(at: Point) {
    if (this.spring > 0 || dist(at, arena) > 2.65) return false
    this.spring = 2.2
    const g = this.g
    g.reign.art.shock(arena, 6.6, pink)
    this.confetti(arena, 0.24)
    g.sound.play('ball', 0.79, 0.56)
    g.sound.play('jump', 0.7, 1.33)
    g.say('Gästetrampolin! Jetzt aus der Luft fangen.', 1.9, true)
    for (const n of g.guests) {
      if (
        (n.mode !== 'free' && n.mode !== 'ragdoll') ||
        dist(n, arena) > 6.6 ||
        n.lift > 1.3 ||
        g.ragdolls.active.size >= 16
      )
        continue
      const x = n.x - arena.x,
        z = n.z - arena.z
      g.ragdolls.knock(n, -x * 0.68, n.mode === 'free' ? 12.4 : 5.7, -z * 0.68)
    }
    for (const b of g.props.bodies)
      if (g.props.loose(b) && dist(arena, b) < 6.6 && b.y < 1.6) {
        b.vy = 8 + Math.random() * 3
        b.vx = (arena.x - b.x) * 0.84
        b.vz = (arena.z - b.z) * 0.84
        b.kicked = 2
      }
    return true
  }
  // Returns an exit for the same projectile. Hits on the lighthouse still
  // resolve normally (including broken bottles and the guest impact).
  throwAt(at: Point, y: number): Rebound | undefined {
    const g = this.g
    if (y < 0.92 && this.trampoline(at))
      return {
        from: [at.x, 1.18, at.z],
        speed: [(arena.x - at.x) * 1.5, 10.43, (arena.z - at.z) * 1.5],
        catchable: true,
      }
    if (!this.pressure && dist(at, pump) < 2.78) {
      this.pressure = 2.4
      g.throws.impacts.contacts.add('spray', [at.x, y, at.z], g.yaw)
      g.sound.play('bubble', 0.77, 1.6)
      g.sound.play('wave', 0.85, 0.68)
      g.reign.art.shock(pump, 3.8, cyan)
      g.crowd.incident(pump, 0.91)
      g.say('Rohrpost! Rücksendung per Luftfracht.', 2, true)
      this.confetti(pump, 9.44, cyan)
      // Eject toward the inland quay so the return flight clears the roof.
      return { from: [pump.x, 9.95, pump.z], speed: [-3.2, 4.62, -9.6], catchable: false }
    }
    if (!this.disco && dist(at, beacon) < 2.7) {
      this.disco = 7
      g.reign.art.shock(beacon, 8.4, amber)
      g.sound.play('combo', 0.8, 1.15)
      this.confetti(beacon, 5.6)
      g.say('Panik auf dem Dancefloor!', 2, true)
    }
  }
  dance(n: Point) {
    if (!this.disco) return 0
    const d = dist(n, beacon)
    return clamp((11 - d) * 0.58) * clamp(this.disco * 2.8) * clamp((7 - this.disco) * 3)
  }
  draw(dt: number) {
    const g = this.g,
      t = g.clock
    this.pressure = Math.max(0, this.pressure - dt)
    this.spring = Math.max(0, this.spring - dt)
    this.disco = Math.max(0, this.disco - dt)
    this.pulse -= dt
    const emit = this.pulse <= 0
    if (emit) this.pulse = 0.075
    for (let j = 0; j < pads.length; j++) {
      const p = pads[j]
      if (dist(p, g.player) > 17) continue
      const active = j === 0 ? this.spring : j === 1 ? this.disco : this.pressure
      const r = j === 0 ? 2.54 : j === 1 ? 2.17 : 2.27
      if (!active && !g.holding && j !== 0) continue
      const tint = colours[j],
        parts = g.world.detail === 1 ? 12 : 24
      for (let i = 0; i < parts; i++) {
        const a = t * (active ? 2 : 0.48) + (tau * i) / parts,
          x = sin(a),
          z = cos(a),
          width = (r * 2.71) / parts
        g.fx.quad(
          p.x + x * r,
          0.045,
          p.z + z * r,
          [z * width, 0, -x * width],
          [x * 0.068, 0, z * 0.068],
          tint,
          active ? 0.97 : 0.55,
          4,
        )
      }
    }
    if (this.pressure && emit) {
      const k = clamp(this.pressure)
      for (let i = 0; i < 4; i++) {
        const a = t * 16 + i * 1.57
        g.fx.spawn(1, pump.x, 8.92, pump.z, 2.4 * sin(a), 3.7 * k, 2.4 * cos(a), 0.38, cyan, 1.37, 0.73 * k)
        g.fx.spawn(2, pump.x, 9.1, pump.z, 3.9 * sin(a), 6 * k, 3.9 * cos(a), 0.066, cyan, 1.44, k)
        g.fx.spawn(5, pump.x + sin(a) * 2.12, 0.9, pump.z + cos(a) * 2.12, 0, 9, 0, 0.54, cyan, 1, k)
      }
    }
    if (this.spring && emit) {
      const a = t * 15
      for (let i = 0; i < 3; i++) {
        const u = a + (i * tau) / 3
        g.fx.spawn(5, arena.x + sin(u) * 2.53, 0.08, arena.z + cos(u) * 2.53, 0, 6.4, 0, 0.36, pink, 0.65)
      }
    }
    if (this.disco) {
      const fade = clamp(this.disco * 2)
      for (let i = 0; i < 6; i++) {
        const a = (i * tau) / 6 + t * 2.24,
          x = sin(a),
          z = cos(a)
        const r = 6.9 + 2.6 * cos(a * 3 + t * 4),
          tint = colours[i % 3]
        const end: P = [beacon.x + x * r, 0.042, beacon.z + z * r]
        g.fx.strip(
          [beacon.x, 10.5, beacon.z],
          end,
          [z * 0.12, 0, -x * 0.12],
          [z * 1.57, 0, -x * 1.57],
          0,
          1,
          tint,
          0.25 * fade,
          4,
          0,
        )
        g.fx.quad(...end, [1.75, 0, 0], [0, 0, 1.75], tint, 0.77 * fade, 5)
      }
    }
  }
}
