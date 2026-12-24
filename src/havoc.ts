import type { Game } from './game'
import type { Guest } from './gameplayCrowd'
import { clamp, sin, cos, type P } from './geo'

const maxRage = 4
const crimson: P = [1, 0.065, 0.045]
export class Havoc {
  rage = 0
  private victim?: Guest
  private squeezeTime = 0
  private blast = { x: 0, z: 0, y: 0, t: 2, hits: 0, radius: 6.1 }
  constructor(private g: Game) {}
  get moonAge() {
    return this.blast.t
  }
  get crushing() {
    return !!this.victim
  }
  get squeeze() {
    const t = clamp(this.squeezeTime / 0.39)
    return 0.49 * clamp(t * 2.9) + 0.51 * clamp((t - 0.58) * 2.39) ** 2
  }
  refill() {
    this.rage = maxRage
  }
  reset() {
    this.victim = undefined
    this.squeezeTime = 0
    this.blast.t = 2
    this.rage = 0
  }
  charge(count = 1) {
    this.rage = Math.min(maxRage, this.rage + count)
  }
  crush() {
    const g = this.g
    if (!g.carried || g.smoke || g.throws.aiming || this.crushing) return
    this.victim = g.carried
    this.squeezeTime = 0.001
    g.sound.play('latch', 0.82, 0.72)
  }
  private burst(n: Guest, hand: P) {
    const g = this.g,
      [x, y, z] = hand
    this.victim = undefined
    this.squeezeTime = 0
    g.releaseGuest(n)
    g.splat(n, x, z, sin(g.yaw) * 5, cos(g.yaw) * 5, 17, y, [0, 1, 0])
    g.combat.squeeze()
    g.throws.impacts.contacts.add('crush', [x, y, z], g.yaw)
    g.combat.impact(0.94, 0.74)
    this.charge()
    let h = 0
    for (const other of g.guests) {
      if (other.mode !== 'free' && other.mode !== 'ragdoll') continue
      const dx = other.x - x,
        dz = other.z - z,
        d = Math.hypot(dx, dz)
      if (d > 3.7 || !g.town.sight({ x, z }, other, y, 0.48)) continue
      const k = (9 - 1.6 * d) / Math.max(0.15, d)
      g.ragdolls.knock(other, dx * k, 3.8, dz * k)
      h++
    }
    g.say('Blutfaust' + (h ? ' · ' + h + ' umgeworfen' : ''), 1.15)
    g.sound.play('impact', 0.75, 0.47)
  }
  cast() {
    const g = this.g
    if (g.smoke || this.crushing || g.throws.aiming || this.blast.t < 1.2) return
    if (this.rage < maxRage) return g.say('Blutmond · Noch ' + (maxRage - this.rage) + ' Treffer', 0.85, true)
    this.rage = 0
    this.blast = { x: g.player.x, z: g.player.z, y: g.player.y, t: 0, hits: 0, radius: g.reign.moonRadius }
    g.reign.art.eclipse()
    if (g.reign.tier === 4) g.reign.dominion.bloom(this.blast, this.blast.radius, g.leaf, true)

    g.sound.cue('eclipse')
    g.sound.play('vortex', 0.93, 0.66)
  }
  moonHit() {
    if (!this.blast.hits) this.g.combat.impact(0.94)
    this.blast.hits++
  }
  private moon(dt: number) {
    const s = this.blast,
      g = this.g
    const last = s.t
    s.t += dt
    const r = s.radius * clamp((s.t - 0.17) / 0.62),
      fade = clamp((1.22 - s.t) * 2.65)
    if (last < 0.17 && s.t >= 0.17 && s.y < 0.05)
      g.throws.impacts.rubble.emit(s.x, s.z, s.radius, crimson, 1.21)
    const angle = s.t * 1.52
    if (last < 0.79) {
      if (r > 0) g.demolition.hit(s, r, 3, s)
      for (const n of g.guests) {
        if (n.mode !== 'free' && n.mode !== 'ragdoll') continue
        const d = Math.hypot(n.x - s.x, n.z - s.z)
        if (
          d > r ||
          d < s.radius * clamp((last - 0.17) / 0.62) ||
          !g.town.sight(s, n, s.y + 0.75, n.lift + 0.53)
        )
          continue
        const k = 4 / Math.max(0.1, d)
        g.splat(n, n.x, n.z, (n.x - s.x) * k, (n.z - s.z) * k, 16, n.lift + 0.44)
        this.moonHit()
      }
    }
    if (last < 0.79 && s.t >= 0.79) g.sound.play('wave', 1, 0.84)
    // Wait until the last outer eruption before reporting the total.
    if (last < 1.01 && s.t >= 1.01) {
      g.say(s.hits ? 'Blutmond · ' + s.hits + ' Treffer' : 'Blutmond · Kein Treffer', 1.22)
    }
    const w = 0.36 + r,
      a = cos(angle) * w,
      b = sin(angle) * w
    g.fx.quad(s.x, s.y + 0.044, s.z, [a, 0, b], [-b, 0, a], crimson, fade, 13, s.t)
    if (r > 0) g.fx.quad(s.x, s.y + 0.11, s.z, [r * 1.2, 0, 0], [0, 0, r * 1.2], [1, 0.31, 0.06], fade, 8, r)
    g.reign.art.moon(s.x, s.y, s.z, r, s.t, fade)
  }
  update(dt: number, hand: P) {
    const g = this.g
    if (g.smoke) return
    if (this.victim) {
      const n = this.victim
      if (!g.grip.inTransit) this.squeezeTime += dt
      const k = this.squeeze ** 2 * 0.7
      const p = n.mesh.position
      p.set(p.x + (hand[0] - p.x) * k, p.y + (hand[1] - p.y) * k, p.z + (hand[2] - p.z) * k)
      n.mesh.scaling.setAll(n.size * (1 - k))
      g.fx.quad(...hand, [0.44 * cos(g.yaw), 0, -0.44 * sin(g.yaw)], [0, 0.44, 0], crimson, this.squeeze, 5)
      if (this.squeeze > 0.42 && this.squeeze < 0.97) {
        const a = this.squeezeTime * 69
        g.fx.spawn(
          11,
          hand[0],
          hand[1] - 0.068,
          hand[2],
          sin(a) * 0.82,
          -1.7,
          cos(a) * 0.82,
          0.033,
          [0.56, 0.014, 0.026],
          0.26,
        )
      }
      if (this.squeeze >= 1) this.burst(n, hand)
    }
    if (this.blast.t < 1.22) this.moon(dt)
  }
  ui() {
    const ready = this.rage >= maxRage
    const label = (id: string, v: string) => {
      const el = document.getElementById(id)!
      if (el.textContent !== v) el.textContent = v
    }
    label('moonCharge', ready ? 'Bereit' : this.rage + '/' + maxRage)
    document.getElementById('moon')!.classList.toggle('charged', ready)
  }
}
