import type { Game } from './game'
import type { Field } from './reign'
import { Geo, type P, type Mesh, shader, tau, sin, cos, clamp, tone } from './geo'

// A pointed, folded plate. Thin bevels catch the orange rim on the lit side.
function blade(g: Geo, a: P, b: P, w: number, tilt: number, c: string, trim: string, spine: number = 0.055) {
  const k: P = [w * cos(tilt), -w * sin(tilt), 0]
  const mid: P = [a[0] * 0.63 + b[0] * 0.37, a[1] * 0.63 + b[1] * 0.37, a[2] * 0.63 + b[2] * 0.37]
  const peak: P = [mid[0], mid[1], mid[2] + spine]
  for (const s of [-1, 1]) {
    const p: P = [mid[0] + s * k[0], mid[1] + s * k[1], mid[2]]
    g.face(tone(c, s === 1 ? 1.13 : 0.77), [a, p, peak])
    g.face(tone(c, s === 1 ? 1 : 0.86), [p, b, peak])
    g.face(tone(c, 0.59), [p, a, b])
    g.rod(trim, p, b, Math.min(0.019, w * 0.139), 0.0025, 5)
  }
  g.rod(trim, peak, b, w * 0.081, 0.001, 5)
}
const gold = 'daa053',
  light = 'ffe3a3',
  obsidian = '2a2330',
  soot = '17131f'
const halo = (g: Geo, r: number, y: number, d: number, c: string, count = 40) => {
  const pts: P[] = []
  for (let i = 0; i <= count; i++) pts.push([r * sin((tau * i) / count), y, r * cos((tau * i) / count)])
  g.path(c, pts, d, 6)
}
function diadem() {
  const g = new Geo()
  g.bone = 60
  halo(g, 0.36, 0.038, 0.023, gold)
  halo(g, 0.39, 0.128, 0.018, light)
  for (let i = 0; i < 12; i++) {
    const high = !(i % 3)
    const h = high ? 0.496 : i % 2 ? 0.286 : 0.361
    g.at(0, 0, 0, (i * tau) / 12, () => {
      g.bone = 60
      blade(g, [0, -0.038, 0.344], [0, h, 0.482], high ? 0.123 : 0.084, 0, obsidian, gold, 0.061)
      g.bone = 63
      g.rod(light, [0, 0.081, 0.403], [0, h - 0.038, 0.489], 0.013, 0.003, 6)
      g.ball(light, 0, 0.104, 0.423, 0.031, 0.047, 0.03, 9, 6)
      if (high) g.ball(gold, 0, h + 0.053, 0.483, 0.024, 0.039, 0.024)
    })
  }
  return g
}
function wing(s: number) {
  const g = new Geo()
  for (let i = 0; i < 8; i++) {
    const t = i / 7,
      x = s * (0.17 + 0.28 * t),
      y = 0.32 - t * 0.54
    const a: P = [x, y, 0.04]
    const b: P = [s * (1.12 - 0.273 * t + 0.107 * cos(t * Math.PI)), 1.28 - 2.034 * t, -0.26 - 0.26 * t]
    g.bone = 60
    blade(g, a, b, 0.149 - 0.034 * t, s * (0.42 + 1.93 * t), i % 2 ? obsidian : soot, gold, 0.064)
    const u: P = [x * 0.42 + b[0] * 0.58, y * 0.42 + b[1] * 0.58, b[2] * 0.53]
    g.bone = 63
    g.rod(light, u, b, 0.017, 0.003, 6)
    g.bone = 60
    g.rod(gold, [x * 0.7, y, 0], u, 0.044, 0.019, 7)
    if (i % 2 === 0) {
      const offset: P = [s * (0.12 + Math.abs(b[0])), b[1] - 0.02, b[2] - 0.044]
      blade(g, u, offset, 0.067, s * (0.55 + 1.83 * t), gold, light)
    }
  }
  g.bone = 60
  g.ball(soot, s * 0.302, 0.18, 0.01, 0.231, 0.279, 0.191, 13, 9)
  blade(g, [s * 0.21, -0.19, -0.12], [s * 0.669, 0.847, -0.33], 0.201, s * 0.439, obsidian, gold, -0.086)
  g.bone = 63
  g.ball(light, s * 0.333, 0.197, -0.245, 0.071, 0.104, 0.056)
  return g
}
// Curving growths with paired barbs and a recessed, luminous central vein.
function canopy(s: number) {
  const g = new Geo()
  for (let i = 0; i < 6; i++) {
    const k = i / 5,
      angle = 1.12 - 2.02 * k
    const extent = 1.41 - 0.52 * k
    const at = (t: number, u: number): P => {
      const width = 0.16 * Math.pow(Math.sin(Math.PI * t), 0.78) * (1 + 0.12 * cos(t * tau * 7))
      return [
        s * (0.071 + extent * t * cos(angle) - u * width * sin(angle)),
        0.14 + extent * t * sin(angle) + 0.244 * sin(t * 3.14) + u * width * cos(angle),
        -0.09 - t * t * 0.36 + 0.052 * Math.abs(u) + 0.043 * sin(6 * t + k),
      ]
    }
    for (let j = 1; j <= 16; j++) {
      const a = (j - 1) / 16,
        b = j / 16
      g.bone = 64
      for (const side of [-1, 1]) {
        const c = side < 0 ? '354735' : '22392c'
        g.face(c, [at(a, 0), at(a, side), at(b, side)])
        g.face(c, [at(a, 0), at(b, side), at(b, 0)])
        g.bone = 65
        if (j % 2 === 0) g.rod('bba04e', at(a, 0), at(b, side), 0.008, 0.001, 4)
        g.bone = 64
      }
      g.bone = 63
      g.rod('51b34e', at(a, 0), at(b, 0), 0.023 - 0.019 * a, 0.023 - 0.019 * b, 6)
    }
    g.bone = 60
    g.rod('74452e', [0, 0, 0], at(0.49, 0), 0.062, 0.019, 7)
  }
  return g
}
function eclipse(leaf: boolean) {
  const g = new Geo()
  // A broken backplate rotates behind the silhouette, leaving the centre open.
  for (let i = 0; i < 18; i++)
    g.at(0, 0, 0, 0, () => {
      const at = (t: number, r: number, z = 0): P => [
        r * cos(((i + t) * tau) / 18),
        r * sin(((i + t) * tau) / 18),
        z,
      ]
      const tip = leaf ? 1.31 + 0.146 * sin(i * 8.6) : i % 3 === 0 ? 1.4 : 1.215
      g.bone = 60
      g.rod(gold, at(0.06, 1.036), at(0.91, 1.036), 0.023, 0.023, 7)
      g.face(leaf ? '304b31' : '4d3236', [at(0.08, 1.062), at(0.42, tip, -0.044), at(0.81, 1.062)])
      g.bone = 63
      g.rod(light, at(0.12, 1.012), at(0.82, 1.012), 0.013, 0.013, 6)
      g.rod(light, at(0.46, 1.08, -0.013), at(0.42, tip, -0.047), 0.019, 0.001, 5)
      g.ball(light, ...at(0.96, 1.036), 0.029, 0.029, 0.029, 7, 5)
    })
  return g
}
function thornRing() {
  const g = new Geo()
  for (let i = 0; i < 24; i++) {
    g.at(0, 0, 0, (i * tau) / 24, () => {
      const h = 0.98 + 0.32 * cos(i * 9.41)
      const p: P[] = []
      for (let j = 0; j <= 9; j++) {
        const t = j / 9
        const tip: P = [0.083 * sin(t * 4.15), h * t, 1 + 0.054 * sin(t * 5) - 0.167 * t * t]
        p.push(tip)
        if (!j) continue
        g.bone = 64
        g.rod(j % 2 ? '445327' : '364829', p[j - 1], tip, 0.027 * (1.13 - t), 0.027 * (1.03 - t), 7)
        if (j > 2 && j < 8) {
          const side = j % 2 ? 1 : -1
          g.bone = 65
          const root: P = [tip[0] + side * 0.023, tip[1] + 0.034, tip[2] - 0.014]
          g.rod('929f38', tip, root, 0.014, 0.009, 8)
          g.rod('c1b86d', root, [tip[0] + side * 0.04, tip[1] + 0.105, tip[2] - 0.035], 0.009, 0.0003, 8)
        }
      }
      g.bone = 65
      g.rod('bba453', p[8], p[9], 0.012, 0, 8)
    })
  }
  return g
}
export class Regalia {
  crown: Mesh
  wings: Mesh[]
  leaves: Mesh[]
  suns: Mesh[]
  spikes: Mesh
  constructor(private g: Game) {
    const s = g.scene,
      m = shader(s, 'Schwarzes Gold', 'PROP')
    this.crown = diadem().mesh(s, 'Glutkrone', m)
    this.wings = [-1, 1].map((side) => wing(side).mesh(s, 'Schwingen der Ernte', m))
    this.leaves = [-1, 1].map((sgn) => canopy(sgn).mesh(s, 'Fächer der Ernte', m))
    this.suns = [false, true].map((leaf) => eclipse(leaf).mesh(s, 'Siegel der Flut', m))
    this.spikes = thornRing().mesh(s, 'Rosenkranz', m)
    this.reset()
  }
  reset() {
    this.crown.setEnabled(false)
    ;[...this.wings, ...this.leaves, ...this.suns].forEach((m) => m.setEnabled(false))
    this.spikes.setEnabled(false)
  }
  thorns(f?: Field) {
    const m = this.spikes
    m.setEnabled(!!f?.leaf)
    if (!f?.leaf) return
    const extension = Math.max(0.001, clamp(f.age * 4.3))
    const t = clamp((f.age - f.delay + 0.24) * 4.12)
    const ring = f.radius * (1 - 0.937 * t ** 3)
    m.position.set(f.x, -0.075, f.z)
    m.scaling.set(ring, extension * (1.37 + t * 1.25) * clamp((f.delay + 0.57 - f.age) * 2.6), ring)
    m.rotation.y = f.age * 0.183
    if (f.age - f.delay > 0.54) m.setEnabled(false)
  }
  draw(power: number, menu: boolean) {
    const g = this.g,
      h = g.at.mesh,
      t = g.clock
    const visible = !menu && !!h.layerMask && !g.smoke && !g.finished
    const lift = g.towel ? 2.45 : g.leaf ? 2.54 : 2.29
    this.crown.setEnabled(visible && power >= 0.49)
    if (this.crown.isEnabled()) {
      this.crown.position.copyFrom(h.position)
      const press = Math.max(0, g.combat.pose.w)
      this.crown.position.y += lift + 0.045 * sin(t * 2.7) - press * 0.21
      this.crown.position.x += 0.32 * press * sin(g.yaw)
      this.crown.position.z += 0.32 * press * cos(g.yaw)
      this.crown.rotation.y = t * 0.483
      this.crown.scaling.setAll(g.leaf ? 0.83 : 1)
    }
    const unfurl = clamp((power - 0.49) * 2)
    const full = visible && power > 0.95 && g.cam.thirdStep < 3 && g.boom > 0.71
    for (const [i, sun] of this.suns.entries()) {
      sun.setEnabled(full && i === +g.leaf)
      if (!sun.isEnabled()) continue
      sun.position.set(
        h.position.x - 0.187 * sin(g.yaw),
        h.position.y + 1.47 + 0.053 * sin(t * 3.24),
        h.position.z - 0.187 * cos(g.yaw),
      )
      sun.rotation.set(0, g.yaw, t * (i ? -0.33 : 0.27))
      sun.scaling.setAll((i ? 1.03 : 0.93) + g.reign.castPose * 0.14)
    }
    for (let i = 0; i < 2; i++) {
      const m = (g.leaf ? this.leaves : this.wings)[i],
        s = 2 * i - 1
      const unused = (g.leaf ? this.wings : this.leaves)[i]
      unused.setEnabled(false)
      m.setEnabled(visible && power > 0.59 && g.cam.thirdStep < 3 && g.boom > 0.67)
      const reach =
        (1 + 0.19 * g.reign.castPose + 0.17 * g.combat.kick) *
        (0.45 + 0.49 * unfurl) *
        (0.97 + 0.039 * sin(t * 2.16)) *
        (g.leaf ? 0.88 : 1)
      const x = s * (g.leaf ? 0.63 : 0.291),
        z = -0.116
      m.position.set(
        h.position.x + x * cos(g.yaw) + z * sin(g.yaw),
        h.position.y + (g.leaf ? 1.19 : 1.41),
        h.position.z + z * cos(g.yaw) - x * sin(g.yaw),
      )
      m.rotation.set(
        -0.087,
        g.yaw -
          0.56 * g.combat.pose.x +
          s * (0.25 + 0.21 * sin(t * 2.37) + g.run * 0.28 - 0.37 * g.reign.castPose),
        s * (0.046 * sin(t * 3.71) - g.run * 0.16),
      )
      m.scaling.setAll(reach)
    }
  }
}
