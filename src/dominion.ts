import type { Game } from './game'
import type { Point } from './physics'
import { dist } from './physics'
import { cos, sin, clamp, tau, type P } from './geo'
import { amber, jade, surf } from './spellArt'

// Every eruption is explicitly seeded by a cast. The direction, centre,
// element and ceiling at the time of input survive camera and hero changes.
type Shoot = Point & { age: number; leaf: boolean; reach: number; final: boolean; yaw: number }
export class Dominion {
  private shoots: Shoot[] = []
  constructor(private g: Game) {}
  reset() {
    this.shoots.length = 0
  }
  recoil(from: Point, leaf: boolean, towel: boolean) {
    const g = this.g
    const radius = leaf ? 2.54 : 1.75
    g.reign.art.shock(from, radius, towel ? surf : leaf ? jade : amber)
    for (const n of g.guests) {
      if (n.mode !== 'free' || g.ragdolls.active.size >= 15) continue
      const d = dist(n, from)
      if (d > radius || !g.town.sight(from, n, 0.46)) continue
      const k = ((leaf ? -1 : 1) * (1 - (d / radius) * 0.68) * 4.42) / Math.max(0.15, d)
      g.ragdolls.knock(n, (n.x - from.x) * k, leaf ? 2.56 : 4.29, (n.z - from.z) * k)
      if (leaf) g.reign.art.bolt([from.x, 0.28, from.z], [n.x, 0.41, n.z], jade)
    }
  }
  bloom(from: Point, r: number, leaf: boolean, final = false) {
    const g = this.g
    const count = final ? 12 : 6
    const ro = final ? g.yaw : g.yaw + Math.PI * 0.17
    for (let i = 0; i < count; i++) {
      const a = ro + (tau * i) / count
      const extension = final ? 2.04 : 1.02
      const d = r + extension * (i % 2 ? 0.54 : 1)
      const x = from.x + d * sin(a),
        z = from.z + d * cos(a)
      if (!g.town.clear(x, z, 0.13) || !g.town.sight(from, { x, z }, 0.67)) continue
      const delay = (final ? 0.55 : 0.04) + 0.073 * (i % (count / 2))
      this.shoots.push({ x, z, age: -delay, final, leaf, reach: final ? 2.41 : 1.82, yaw: a })
    }
  }
  tick(dt: number) {
    const g = this.g
    for (let i = this.shoots.length - 1; i >= 0; i--) {
      const m = this.shoots[i]
      const prev = m.age
      m.age += dt
      if (m.age > 1.17) {
        this.shoots.splice(i, 1)
        continue
      }
      if (prev >= 0 || m.age < 0) continue
      g.demolition.hit(m, m.reach, 1.52)
      g.reign.art.flare([m.x, 0.22, m.z], m.leaf ? jade : amber, 0.5)
      for (const n of g.guests) {
        if ((n.mode !== 'free' && n.mode !== 'ragdoll') || dist(m, n) > m.reach || !g.town.sight(m, n, 0.55))
          continue
        if (m.leaf && !m.final) {
          if (n.mode === 'free' && g.ragdolls.active.size < 16)
            g.ragdolls.knock(n, -sin(m.yaw) * 4.9, 4.32, -cos(m.yaw) * 4.9)
        } else {
          const k = m.leaf ? -6 : 7
          g.splat(
            n,
            n.x,
            n.z,
            sin(m.yaw) * k,
            cos(m.yaw) * k,
            16,
            n.lift + 0.28,
            [0, 1, 0],
            m.leaf ? jade : amber,
          )
          if (m.final) g.havoc.moonHit()
          else {
            g.points += 110
            g.reign.spellKills++
            g.havoc.record('spell')
          }
        }
      }
    }
  }
  draw() {
    const g = this.g
    for (const m of this.shoots) {
      const t = m.age
      if (t < -0.34) continue
      const k = clamp(1.17 - t),
        r = m.reach * 0.92
      const color = m.leaf ? jade : amber
      g.fx.quad(
        m.x,
        0.029,
        m.z,
        [r, 0, 0],
        [0, 0, r],
        color,
        t < 0 ? 0.36 : clamp(k * 1.65),
        24,
        Math.max(0, t),
        m.yaw,
      )
      if (t < 0) continue
      const extent = clamp(t * 7) * clamp((1.12 - t) * 2.21)
      const height = (m.final ? 3.15 : 1.88) * extent
      const c = cos(g.yaw),
        s = sin(g.yaw)
      for (let j = 0; j < (g.world.detail === 1 ? 2 : 4); j++) {
        let last: P = [m.x, 0.025, m.z]
        const a = m.yaw + j * 2.39
        const base = (j ? 0.137 : 0.28) * k
        for (let l = 1; l <= 7; l++) {
          const u = l / 7,
            twist = a + u * (m.leaf ? 2.34 : 1.41) + t
          const d = (j ? 0.85 : 0.19) * sin(u * 2.68)
          const next: P = [m.x + d * sin(twist), 0.027 + u * height * (j ? 0.63 : 0.99), m.z + d * cos(twist)]
          const w = base * (1 - u * 0.96)
          g.fx.strip(
            last,
            next,
            [c * (w + 0.026), 0, -s * (w + 0.026)],
            [c * w, 0, -s * w],
            (l - 1) / 7,
            u,
            color,
            0.98 * k,
            m.leaf ? 26 : 22,
            t,
          )
          last = next
        }
        g.fx.quad(...last, [c * 0.45, 0, -s * 0.45], [0, 0.49, 0], color, 0.41 * extent, 5, t)
      }
    }
  }
}
