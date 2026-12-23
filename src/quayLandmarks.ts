import { type Kit, type Model, local, pair, chrome, stucco, glow, enamel, fabric } from './cityModel'
import { iron, brass, ebony, oxide, rust, roughStone, teak, ash, brick, beam, rope } from './cityCraft'
import { arena, beacon, pump, braziers } from './layout'
import { type P, sin, cos, tau, pi, tone } from './geo'
import { type QuaySigns } from './quaySigns'

const basalt = '392e36',
  charcoal = '251e29',
  bronze = 'b1733b',
  rim = 'd9a760',
  fire = 'ff923f'
// Tapered block pylons with four castellated fins and a hammered brazier.
function spire(kit: Kit, x: number, z: number, h: number, flame: boolean) {
  const { g, mid, hi, town, shade } = kit
  town.circle(x, z, 0.789, h + 0.28)
  shade.disk(x, z, 0, 0.81)
  shade.pole([x, 0, z], [x, h, z], 0.421)
  local(kit, x, 0, z, 0, () => {
    g.paint(roughStone, () => {
      g.cyl(charcoal, 0, 0.158, 0, 0.873, 0.31, 0.772, 8)
      g.cyl('60443d', 0, 0.406, 0, 0.734, 0.22, 0.71, 8)
      for (let j = 0; j < 7; j++) {
        const step = (h - 0.67) / 7
        g.cyl(
          j % 2 ? basalt : '41333a',
          0,
          0.514 + step * (j + 0.5),
          0,
          0.613 - 0.031 * j,
          step - 0.008,
          0.58 - 0.031 * j,
          8,
        )
      }
      g.cyl(charcoal, 0, h - 0.097, 0, 0.432, 0.25, 0.631, 8)
    })
    for (let i = 0; i < 8; i++) {
      const a = (i * pi) / 4
      g.at(0, 0, 0, a, () => {
        g.paint(iron, () => g.rod('54413c', [0, 0.27, 0.68], [0, h - 0.067, 0.426], 0.073, 0.046, 5))
        if (i % 2 === 0)
          g.paint(enamel, () => g.rod(bronze, [0, h - 0.671, 0.486], [0, h + 0.668, 0.682], 0.153, 0.014, 5))
      })
      mid.at(0, 0, 0, a, () => {
        mid.paint(enamel, () => mid.rod(rim, [0, 0.78, 0.645], [0, h - 0.348, 0.458], 0.016, 0.031, 5))
        for (let j = 0; j < 4; j++) mid.ball(brass, 0, 0.38 + j * 0.046, 0.757, 0.031, 0.023, 0.042, 6, 4)
      })
    }
    for (const [y, r] of [
      [0.63, 0.661],
      [h * 0.54, 0.556],
      [h - 0.51, 0.479],
      [h, 0.631],
    ]) {
      g.paint(enamel, () => g.cyl(bronze, 0, y, 0, r, 0.067, r, 8))
      hi.hoop(rim, 0, y + 0.034, 0, r, 0.013, 8)
    }
    if (flame) {
      g.paint(iron, () =>
        g.lathe(
          '723c24',
          0,
          h,
          0,
          [
            [0.54, 0],
            [0.64, 0.12],
            [0.67, 0.16],
            [0.576, 0.16],
            [0.49, 0.104],
          ],
          16,
        ),
      )
      g.paint(glow, () => g.cyl(fire, 0, h + 0.109, 0, 0.49, 0.038, 0.51, 14))
    } else {
      g.paint(iron, () => g.cyl('694235', 0, h + 0.67, 0, 0.471, 1.37, 0.014, 8))
    }
  })
}
function crest(g: Model, x: number, y: number, z: number, scale: number) {
  g.at(x, y, z, 0, () => {
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.47,
        l = scale * (1 - 0.172 * Math.abs(i)),
        c = sin(a) * l,
        h = cos(a) * l
      const root: P = [0, -scale * 0.34, 0],
        tip: P = [c, h - scale * 0.34, -0.026]
      const vein: P = [c * 0.51, h * 0.51 - scale * 0.34, -0.12]
      for (const s of pair) {
        const edge: P = [vein[0] + s * cos(a) * l * 0.145, vein[1] - s * sin(a) * l * 0.145, -0.028]
        g.face(s < 0 ? 'a16c2b' : 'ffe39a', [root, edge, vein], [0, 0.12, -1])
        g.face(s < 0 ? 'c89346' : 'ffd77d', [tip, edge, vein], [0, -0.17, -1])
      }
    }
  })
}
export function tribunal(kit: Kit, labels: QuaySigns) {
  const { g, mid, hi, town } = kit
  const rear = arena.z - 8.99
  for (const [x, h, z] of braziers) spire(kit, x, z, h, true)
  for (const s of pair) spire(kit, s * 4.04, rear, 5.08, false)
  // An open arch, no invisible wall across the approach to the market.
  town.roof(0, rear, 7.44, 1.03, 4.27)
  local(kit, 0, 0, rear, pi, () => {
    const pt = (a: number, r: number, z: number): P => [r * cos(a), 4.37 + r * sin(a), z]
    for (let i = 0; i < 24; i++) {
      const a = (i * pi) / 24 + 0.002,
        b = ((i + 1) * pi) / 24 - 0.002
      const front = (d: number) => [pt(a, 3.63, d), pt(a, 4.4, d), pt(b, 4.4, d), pt(b, 3.63, d)]
      g.paint(roughStone, () => g.extrude(i % 3 ? '43333a' : '583f3b', front(-0.47), 0.94))
      const q = (a + b) * 0.5
      mid.paint(enamel, () => mid.rod(bronze, pt(q, 3.67, -0.49), pt(q, 4.38, -0.49), 0.116, 0.069, 5))
      mid.paint(glow, () => mid.ball(fire, ...pt(q, 4.09, -0.572), 0.066, 0.066, 0.047, 6, 5))
      if (i % 2 === 0)
        g.paint(iron, () =>
          g.rod('422c27', pt(q, 4.21, 0), pt(q, 4.83 + 0.41 * sin(3 * q) ** 2, 0), 0.19, 0.002, 6),
        )
    }
    for (const r of [3.58, 3.73, 4.389]) {
      const curve = Array.from({ length: 41 }, (_, i) => pt((i * pi) / 40, r, -0.495))
      g.paint(enamel, () => g.path(rim, curve, 0.05, 6))
    }
    // Suspended solar disc with punched brass rays and a seven-blade emblem.
    g.paint(enamel, () => g.plumb(basalt, 0, 6.34, -0.184, 1.26, 0.267, 1.216, 40))
    g.paint(glow, () => g.hoop(fire, 0, 6.34, -0.333, 1.14, 0.033, 48, true))
    mid.paint(enamel, () => mid.hoop(rim, 0, 6.34, -0.345, 1.244, 0.066, 48, true))
    for (let i = 0; i < 24; i++) {
      const a = (i * pi) / 12
      const star = (r: number): P => [r * cos(a), 6.34 + r * sin(a), -0.212]
      mid.rod(brass, star(1.237), star(i % 2 ? 1.418 : 1.605), 0.072, 0.004, 5)
    }
    g.paint(enamel, () => crest(g, 0, 6.21, -0.371, 1.22))
    labels.sign(kit, 0, 0, 4.69, -0.61, 3.55, 0.91)
    for (const s of pair) {
      // Strips are attached at their top corners. Only the free ends ripple.
      const x = s * 2.636
      g.rod(oxide, [x - 0.71, 6.946, -0.29], [x + 0.71, 6.946, -0.29], 0.053, 0.053, 7)
      for (let j = 0; j < 7; j++) {
        const a = j / 7,
          b = (j + 1) / 7
        const stripe = (u: number, t: number): P => [
          x + (u - 0.5) * 1.12,
          6.89 - t * (3.52 - 0.36 * Math.abs(2 * u - 1)),
          -0.256 + 0.076 * sin(u * 13 + t),
        ]
        for (let k = 0; k < 8; k++) {
          const top = k / 8,
            bot = (k + 1) / 8
          g.paint(fabric, () =>
            g.face(
              j === 0 || j === 6 || k === 1 || k === 7 ? '9c6935' : j % 2 ? '872124' : '732021',
              [stripe(a, top), stripe(b, top), stripe(b, bot), stripe(a, bot)],
              [0, 0, -1],
              [a, top, b, top, b, bot, a, bot],
            ),
          )
        }
      }
      const chain: P[] = []
      for (let i = 0; i <= 24; i++) {
        const t = i / 24
        const link: P = [s * (4.04 + t * 3.73), 4.81 - 1.42 * t - 0.842 * sin(pi * t), -3.69 * t]
        chain.push(link)
        if (i % 2 === 1) hi.hoop('8e6640', ...link, 0.095, 0.023, 7, true)
      }
      mid.path(ebony, chain, 0.033, 5)
    }
  })
}
export function lighthouse(kit: Kit, labels: QuaySigns) {
  const { g, mid, hi, town, shade } = kit,
    { x, z } = beacon
  town.circle(x, z, 1.84, 12.12)
  shade.disk(x, z, 0, 1.84)
  shade.pole([x, 0, z], [x, 10.8, z], 1.29)
  local(kit, x, 0, z, -0.19, () => {
    g.paint(roughStone, () =>
      g.lathe(
        '71655e',
        0,
        0,
        0,
        [
          [1.91, 0.001],
          [1.91, 0.24],
          [1.74, 0.395],
          [1.71, 0.56],
        ],
        32,
      ),
    )
    for (let i = 0; i < 5; i++) {
      const y = 0.54 + 1.65 * i,
        r = 1.706 - i * 0.136
      g.paint(i % 2 ? brick : stucco, () =>
        g.lathe(
          i % 2 ? 'af3926' : 'e4d8b8',
          0,
          y,
          0,
          [
            [r, 0.0],
            [r - 0.136, 1.65],
          ],
          36,
        ),
      )
      g.paint(iron, () => g.hoop(i % 2 ? '773529' : '9a8974', 0, y, 0, r, 0.022, 30))
      if (i > 0)
        for (let k = 0; k < 3; k++) {
          local(kit, 0, y + 0.73, 0, (tau * (k + 0.3 * (i % 2))) / 3, () => {
            g.plumb('253136', 0, 0, -r + 0.059, 0.242, 0.088, 0.235, 18)
            mid.paint(enamel, () => mid.hoop(brass, 0, 0, -r + 0.004, 0.226, 0.047, 22, true))
            mid.box(ebony, 0, 0, -r, 0.422, 0.034, 0.039)
            mid.box(ebony, 0, 0, -r, 0.036, 0.41, 0.035)
            hi.paint(glow, () => hi.ball('f8ad5a', 0.109, 0.106, -r + 0.007, 0.052, 0.059, 0.014, 7, 5))
          })
        }
    }
    g.paint(iron, () => {
      g.lathe(
        '453b35',
        0,
        8.75,
        0,
        [
          [1, 0.01],
          [1.49, 0.18],
          [1.501, 0.31],
          [1.34, 0.34],
          [1.34, 0.416],
          [0.91, 0.43],
        ],
        32,
      )
      g.cyl('334047', 0, 9.43, 0, 0.87, 0.61, 0.89, 32)
      g.cyl('37292c', 0, 10.974, 0, 1.101, 0.2, 1.119, 28)
      g.cyl('863322', 0, 11.331, 0, 1.079, 0.54, 0.212, 24)
      g.cyl(brass, 0, 11.958, 0, 0.094, 0.81, 0.053, 10)
      g.ball(brass, 0, 12.42, 0, 0.156, 0.186, 0.157)
      g.arch(ebony, 0, 0.22, -1.699, 1.13, 2.18, 0.37)
    })
    g.paint(enamel, () => g.arch('405754', 0, 0.24, -1.719, 0.957, 2.061, 0.12))
    labels.sign(kit, 1, 0, 2.848, -1.641, 2.138, 0.719)
    mid.plumb(brass, 0.303, 1.198, -1.74, 0.05, 0.106, 0.056, 8)
    for (let i = 0; i < 18; i++)
      local(kit, 0, 0, 0, (tau * i) / 18, () => {
        mid.rod(ebony, [0, 9.122, 1.396], [0, 10.025, 1.396], 0.022, 0.025, 5)
        if (i % 2 === 0) g.box(ebony, 0, 10.264, 0.835, 0.068, 1.28, 0.074)
        if (i % 3 === 0) mid.rod(ironDark, [0, 7.992, 1.065], [0, 8.992, 1.47], 0.044, 0.049, 6)
      })
    for (const y of [9.58, 10.02]) mid.hoop(ebony, 0, y, 0, 1.397, 0.027, 30)
    g.paint(glow, () => g.cyl('f3c27b', 0, 10.305, 0, 0.817, 1.16, 0.817, 24))
    for (let k = 0; k < 6; k++) hi.hoop(brass, 0, 9.785 + k * 0.204, 0, 0.831, 0.02, 27)
  })
}
const ironDark = '372d2b'
export function pumpingStation(kit: Kit, labels: QuaySigns) {
  const { g, mid, hi, town, shade } = kit,
    { x, z } = pump
  town.circle(x, z, 1.943, 8.81)
  shade.disk(x, z, 0, 1.956)
  shade.pole([x, 0, z], [x, 8.5, z], 1.51)
  local(kit, x, 0, z, -0.72, () => {
    g.paint(roughStone, () => g.cyl('685956', 0, 0.293, 0, 1.98, 0.59, 1.933, 20))
    g.paint(iron, () => {
      g.cyl('325655', 0, 2.64, 0, 1.45, 4.21, 1.45, 24)
      for (const y of [0.689, 1.31, 3.31, 4.55]) g.cyl(oxide, 0, y, 0, 1.58, 0.116, 1.58, 24)
    })
    for (let i = 0; i < 14; i++)
      local(kit, 0, 0, 0, (tau * i) / 14, () => {
        const pipe = i % 2 ? '82402a' : '7d6a4e'
        g.paint(iron, () => g.cyl(pipe, 0, 2.61, 1.661, 0.141, 4.08, 0.141, 10))
        for (const y of [1, 3.27, 4.47]) mid.cyl(brass, 0, y, 1.661, 0.178, 0.113, 0.178, 10)
        g.paint(glow, () => g.box('6dd9ce', 0.317, 2.45, 1.408, 0.076, 2.17, 0.071))
      })
    g.paint(iron, () => {
      g.cyl(rust, 0, 5.58, 0, 1.83, 1.96, 1.83, 32)
      for (const y of [4.67, 6.45, 5.37]) g.cyl(ebony, 0, y, 0, 1.891, 0.081, 1.891, 32)
      g.cyl('a27544', 0, 6.956, 0, 1.97, 0.966, 0.52, 24)
      g.cyl(ebony, 0, 7.673, 0, 0.58, 0.54, 0.48, 18)
      g.cyl('7e5d47', 0, 7.971, 0, 0.727, 0.129, 0.726, 18)
      g.cyl(ebony, 0, 8.44, 0, 0.354, 0.916, 0.423, 18)
    })
    for (let i = 0; i < 32; i++) {
      const a = (i * tau) / 32
      mid.rod(
        '684433',
        [1.84 * sin(a), 4.67, 1.84 * cos(a)],
        [1.84 * sin(a), 6.45, 1.84 * cos(a)],
        0.027,
        0.023,
        6,
      )
      hi.ball(brass, 1.88 * sin(a), 5.41, 1.88 * cos(a), 0.045, 0.05, 0.048, 6, 4)
      mid.rod(rim, [1.95 * sin(a), 6.51, 1.95 * cos(a)], [0.49 * sin(a), 7.475, 0.49 * cos(a)], 0.024, 0.016, 5)
    }
    for (const y of [4.79, 4.964, 6.34])
      g.paint(enamel, () => g.cyl('7dbfbb', 0, y, 0, 1.849, 0.032, 1.849, 32))
    labels.sign(kit, 2, 0, 5.694, -1.907, 3.112, 1.031)
    g.paint(chrome, () => g.plumb('8d805a', 0, 2.154, -1.689, 0.732, 0.321, 0.708, 32))
    g.paint(enamel, () => g.plumb('273439', 0, 2.154, -1.856, 0.603, 0.072, 0.617, 28))
    mid.paint(enamel, () => mid.hoop('bb3826', 0, 2.154, -1.961, 0.427, 0.052, 26, true))
    for (let j = 0; j < 8; j++) {
      const a = (j * tau) / 8
      mid.rod('b74324', [0, 2.154, -1.953], [0.44 * sin(a), 2.154 + 0.44 * cos(a), -1.953], 0.041, 0.033, 7)
    }
    g.plumb(brass, 0, 2.154, -1.951, 0.11, 0.182, 0.13, 14)
  })
}
// Light industrial props double as platforms. No approximation in the
// horizontal plane — each crate and each stack has its own support height.
export function cargo(kit: Kit, x: number, z: number, n: number) {
  const { g, mid, hi, town, shade } = kit
  town.rect(x, z, 1.37, 1.37, 1.114 * n, 'crate')
  shade.base(x, z, 1.37, 1.37, 1.114 * n)
  for (let i = 0; i < n; i++)
    local(kit, x, i * 1.114, z, ((i % 2) * pi) / 2, () => {
      g.paint(iron, () => g.box(ebony, 0, 0.555, 0, 1.269, 1.06, 1.27))
      for (let k = 0; k < 4; k++)
        local(kit, 0, 0, 0, (k * pi) / 2, () => {
          g.paint(8, () => {
            for (let j = -3; j <= 3; j++)
              g.box(tone(teak, 0.85 + 0.25 * cos(j * 71 + i)), j * 0.183, 0.561, -0.637, 0.18, 1.011, 0.036)
            for (const y of [0.068, 1.042]) g.box(ash, 0, y, -0.643, 1.37, 0.136, 0.083)
            beam(g, ash, [-0.581, 0.136, -0.667], [0.581, 0.981, -0.667], 0.132, 0.037)
          })
          for (const j of pair) {
            mid.paint(iron, () => mid.box(oxide, 0.56 * j, 0.558, -0.681, 0.057, 1.108, 0.028))
            for (const y of [0.081, 1.038]) hi.plumb(brass, 0.56 * j, y, -0.699, 0.018, 0.021, 0.015, 5)
          }
        })
      for (let k = -3; k <= 3; k++) g.box(teak, k * 0.181, 1.076, 0, 0.176, 0.045, 1.21)
      if (i === n - 1 && n === 1) rope(mid, 0.03, 1.142, 0, 0.286, 2, 0.022)
    })
}
