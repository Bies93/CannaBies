import type { Game } from './game'
import { clamp, sin, cos, type P } from './geo'

export type ContactKind = 'blade' | 'fire' | 'crush' | 'spray' | 'sweep'
type Contact = { kind: ContactKind; at: P; angle: number; age: number; life: number; tilt: number }
const cream: P = [1, 0.94, 0.67],
  ice: P = [0.66, 0.94, 1],
  brass: P = [1, 0.49, 0.08],
  crimson: P = [0.99, 0.052, 0.109]

// Short accents share the existing particle/decal batch. A crowd hit
// cannot spawn a new mesh, material or light for every victim.
export class ContactArt {
  private entries: Contact[] = []
  constructor(private g: Game) {}
  reset() {
    this.entries.length = 0
  }
  add(kind: ContactKind, at: P, angle: number, tilt = 1) {
    const g = this.g
    const [x, y, z] = at
    if ((x - g.player.x) ** 2 + (z - g.player.z) ** 2 > 27 ** 2) return
    if (this.entries.length >= 22) this.entries.shift()
    const life = kind === 'fire' ? 1.42 : kind === 'spray' ? 0.48 : kind === 'crush' ? 0.26 : 0.225
    this.entries.push({ kind, at, angle, age: 0, life, tilt })
    if (kind === 'fire') {
      if (g.town.clear(x, z, 0.13)) g.throws.impacts.scorch(x, z, angle)
      g.fx.smoke(x, y + 0.13, z, 0.44)
    }
  }
  draw(dt: number) {
    const g = this.g,
      yaw = g.camera.rotation.y
    const c = cos(yaw),
      s = sin(yaw)
    for (let i = this.entries.length - 1; i >= 0; i--) {
      const e = this.entries[i]
      e.age += dt
      const t = e.age / e.life
      if (t >= 1) {
        this.entries.splice(i, 1)
        continue
      }
      const { kind, angle, tilt } = e,
        [x, y, z] = e.at
      const a = sin(angle),
        b = cos(angle),
        fade = 1 - t
      if (kind === 'blade' || kind === 'sweep') {
        const h = kind === 'blade' ? 0.53 * tilt : 0.16 * tilt
        const reach = (0.22 + 1.23 * Math.sqrt(t)) * (kind === 'sweep' ? 0.79 : 1)
        const r = 0.044 * fade + 0.008
        const X: P = [reach * a, h * reach, reach * b]
        // A second facet crosses the first so edge-on cuts still read.
        for (let side = 0; side < 2; side++) {
          const Y: P = side ? [b * r, 0, -a * r] : [0, r * 1.52, 0]
          g.fx.quad(x, y, z, X, Y, kind === 'blade' ? [0.83, 1, 0.48] : cream, fade, 4)
        }
        const u = (t * 2 - 1) * reach,
          w = 0.34 * fade
        g.fx.quad(x + a * u, y + h * u, z + b * u, [c * w, 0, -s * w], [0, w, 0], cream, fade, 5)
      } else if (kind === 'fire') {
        const glow = fade * fade
        if (y < 1.6 && g.town.clear(x, z, 0.1)) {
          const size = 0.68 + 0.24 * t
          g.fx.quad(x, 0.022, z, [size, 0, 0], [0, 0, size], brass, 0.94 * glow, 39, t, x + z)
        }
        for (let j = 0; j < (g.world.detail === 1 ? 4 : 9); j++) {
          const f = (t * 1.5 + j * 0.618) % 1,
            theta = j * 2.4 + x + f * 2.1
          const r = 0.45 - 0.26 * f,
            w = 0.034 * (1 - f * 0.61)
          g.fx.quad(
            x + r * sin(theta),
            y - 0.33 + f * 2.1,
            z + r * cos(theta),
            [c * w, 0, -s * w],
            [0, w * 1.92, 0],
            j % 3 ? brass : cream,
            fade,
            2,
          )
        }
      } else if (kind === 'spray') {
        const jets = g.world.detail === 1 ? 5 : 12
        for (let j = 0; j < jets; j++) {
          const v = 0.42 + 0.55 * (1 + sin(j * 3.7)),
            phi = angle + j * 2.4
          const w = 0.074 * fade * (1 + 0.33 * sin(j * 4))
          const h = y + t * ((y < 0 ? 2.77 : 1.12) + 0.55 * cos(phi * 7)) - (y < 0 ? 2.55 : 1.16) * t * t
          g.fx.quad(
            x + v * t * sin(phi),
            Math.max(y < 0 ? -0.158 : 0.028, h),
            z + v * t * cos(phi),
            [c * w, 0, -s * w],
            [0, w * 1.51, 0],
            ice,
            fade,
            37,
            t,
            j,
          )
        }
      } else {
        const r = 0.054 + 0.54 * t
        g.fx.quad(x, y, z, [c * r, 0, -s * r], [0, r, 0], crimson, fade * 0.81, 8, 2)
        const f = 0.23 * clamp(1 - 3 * t)
        if (f) g.fx.quad(x, y, z, [f * c, 0, -f * s], [0, f, 0], cream, 0.71, 5)
      }
    }
  }
}
