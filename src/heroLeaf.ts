import { type P, pi, tau, sin, cos, tone, clamp } from './geo'
import { HeroModel, material as M, joint as B, sample } from './heroModel'

type Frond = [x: number, y: number, width: number, teeth: number, depth: number, tilt: number]
const fronds: Frond[] = [
  [-0.572, 0.949, 0.079, 6, 0.13, 0.166],
  [-1.029, 1.589, 0.13, 10, 0.092, 0.172],
  [-0.778, 2.287, 0.16, 11, 0.039, 0.096],
  [0.034, 2.696, 0.214, 11, -0.037, -0.023],
  [0.984, 2.151, 0.163, 11, 0.041, -0.131],
  [0.997, 1.366, 0.13, 10, 0.084, -0.151],
  [0.578, 0.938, 0.075, 6, 0.128, -0.104],
]

// Each pair of half blades has its own margin and vein phase. Moving out
// from the midrib also advances toward the tip. This carries the vein all
// the way to its serration while keeping the leaf a continuous solid.
function frond(g: HeroModel, spec: Frond, index: number) {
  const [x, y, w, teeth, depth, tilt] = spec
  const side = Math.sign(x),
    k = Math.abs(index - 3)
  const base: P = [index === 3 ? 0 : side * 0.012, 0.916, -0.113 + depth * 0.244]
  const angle = Math.atan2(x - base[0], y - base[1]),
    length = Math.hypot(x - base[0], y - base[1])
  const ax = sin(angle),
    ay = cos(angle)
  const along = (t: number) => Math.max(0, sin(pi * t))
  const width = (t: number) =>
    (0.002 + along(t) ** (0.867 + 0.177 * clamp((t - 0.674) * 3.29))) * (1.093 - 0.151 * t)
  // Six samples grow into each tooth. The next one folds inward and back
  // under the peak, keeping a pointed, hooked silhouette even at a distance.
  const wave = (t: number) => (Math.round(t * teeth * 7) % 7) / 7
  const point = (s: number, t: number, u: number, f: number, extra = 0): P => {
    const a = along(t),
      q = wave(t)
    const lobe = 0.847 + 0.22 * q ** 0.48
    const web = width(t)
    const breadth = s * w * web * u * (1 + (lobe - 1) * u ** 0.95) * (1 + 0.021 * sin(t * 21 + s * k))
    const bend = [0, 0.031, 0.088, 0.153][k] * a ** 0.791 * (1.17 - 0.52 * t)
    const offset = -side * bend + 0.014 * sin(5 * t + index) * a
    const hook = ((0.482 - 0.016 * k) * u ** 3.6 * q * a ** 0.634) / teeth
    const sweep = t + 0.122 * a * u * (1.11 - 0.11 * u) + hook + (s < 0 ? 0.012 : -0.005) * a * u
    const h = length * sweep - 0.007 * u * u * a * sin(9 * t + index)
    const p = breadth + offset
    const groove = 0.5 - 0.5 * cos(tau * (q - 6 / 7) + 0.143 * sin(u * 8.21))
    const camber = (0.166 * sin(u * 2.839) - 0.118 * u * u + 0.128 * groove * sin(2.71 * u)) * web * w
    const z = base[2] + t * (depth * 0.443 - 0.061) + a * (0.022 * cos(index) + 0.016 * sin(t * 6 + index))
    const thickness = 0.0038 + 0.004 * web * (1 - u) + extra
    return [
      base[0] + p * ay + h * ax,
      base[1] + h * ay - p * ax,
      z + tilt * breadth + camber + f * thickness + 0.01 * a * sin(t * 12.33 + index * 2) * u,
    ]
  }
  g.bone = (Math.sign(index - 3) || 1) * B.blade
  const n = teeth * 7,
    steps = 9
  for (const s of [-1, 1]) {
    for (const f of [-1, 1]) {
      const light = f < 0 ? '3e4b1d' : '495a2c'
      const c = (v: number, t: number) => {
        const q = wave(t)
        const height = clamp(t * 2.8)
        const occlusion = 0.61 + 0.37 * height - 0.094 * k * (1 - height)
        const rib = 0.923 + 0.229 * cos(tau * (q - 0.841)) + 0.072 * sin(9 * q + 3.45 * v)
        const edge = 1 + 0.205 * v ** 8 - 0.142 * Math.max(0, 1 - v * 6)
        const dusk = 1 - 0.164 * k * (1 - t) * v
        return tone(light, occlusion * rib * edge * dusk * (s < 0 ? 0.96 : 1.04))
      }
      g.surface(M.blade, () =>
        g.grid(
          steps,
          n,
          (v, t) => point(s, t, v, f),
          c,
          s * f,
          false,
          (v, t) => [0.5 + s * v * 0.5, (t * teeth) / 11],
        ),
      )
      // A tertiary reticulum in the material is supplemented by true relief
      // on these long secondary veins, including their taper at the edge.
      for (let j = 0; j < teeth; j++) {
        const t = (j + 6 / 7) / teeth
        const reach = width(t)
        if (reach < 0.17) continue
        const radius = (0.0092 - 0.00116 * k) * reach
        const line = (u: number) => point(s, t, u * 0.996, f, 0.00068 * reach)
        g.surface(M.vein, () =>
          g.line(
            f < 0 ? 'a69f46' : '81903e',
            line,
            (u) => Math.max(0.00071, radius * (1.135 - u)),
            f < 0 ? 7 : 4,
            f < 0 ? 4 : 3,
          ),
        )
      }
    }
    // Close the margin and lift its thin golden rim on silhouette.
    g.surface(M.vein, () => {
      g.grid(
        1,
        n,
        (u, t) => point(s, t, 1, u * 2 - 1),
        (_, t) => tone('abb061', 0.78 + 0.22 * t),
        -s,
      )
      g.grid(
        1,
        n,
        (u, t) => point(s, t, 0.962 + 0.038 * u, -1, 0.00067),
        (_, t) => tone('dad490', 0.731 + 0.239 * along(t)),
        -s,
      )
    })
  }
  for (const f of [-1, 1]) {
    g.surface(M.vein, () => {
      const shaft = sample(27, (t) => point(1, t, 0, f, 0.0051))
      const start = g.col.length
      g.tube(
        f < 0 ? 'bdaf40' : '98a044',
        shaft,
        shaft.map((_, j) => 0.0021 + (0.0193 - 0.0026 * k) * (1 - j / 27) ** 0.78),
        8,
      )
      for (let j = start; j < g.col.length; j += 4) {
        const t = (j - start) / (g.col.length - start)
        const gain = (0.51 + 0.531 * clamp(t * 3.65)) * (1 - 0.094 * k)
        g.col[j] *= gain
        g.col[j + 1] *= gain + 0.059
        g.col[j + 2] *= gain + 0.033
      }
    })
  }
}

export function leafBody(g: HeroModel) {
  g.bone = B.spine
  g.surface(M.bark, () => {
    g.form(
      '3e451d',
      [
        [0.822, 0.097, 0.083],
        [0.893, 0.127, 0.113],
        [0.953, 0.123, 0.121, 0.046],
        [1.11, 0.1, 0.103, 0.057],
        [1.303, 0.082, 0.083, 0.061],
        [1.438, 0.067, 0.067, 0.058],
        [1.494, 0.011, 0.036, 0.076],
      ],
      22,
    )
    for (let j = 0; j < 9; j++) {
      const a = (j * tau) / 9
      g.line(
        j % 2 ? '495320' : '606229',
        (t) => [(0.117 - 0.075 * t) * sin(a), 0.945 + 0.527 * t, (0.089 - 0.04 * t) * cos(a) + 0.045],
        (t) => 0.019 - 0.017 * t,
        10,
      )
    }
  })
  for (let i = 0; i < fronds.length; i++) frond(g, fronds[i], i)
  g.bone = B.spine
}
