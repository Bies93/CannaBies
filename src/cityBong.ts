import { type Kit, type Model } from './cityModel'
import { add, sub, mul, unit, cross, cos, sin, pi, tau, type P, tone } from './geo'

// The mouth of the angled bowl is also the endpoint for the capture animation.
export const glassRadius = 1.228
export const bowlLip: P = [0.794, 2.351, 1.574]
const stemFoot: P = [-0.342, 0.887, 2.87]
export const bowlAxis = unit(sub(bowlLip, stemFoot))
const bronze = '966e44',
  iron = '39312a'
function foot({ g, mid, hi }: Kit) {
  g.paint(18, () =>
    g.lathe(
      '72513a',
      0,
      0,
      3,
      [
        [0.01, 0.013],
        [1.81, 0.013],
        [1.864, 0.045],
        [1.863, 0.084],
        [1.84, 0.121],
        [1.746, 0.147],
        [1.731, 0.186],
        [1.713, 0.481],
        [1.73, 0.529],
        [1.775, 0.56],
        [1.764, 0.59],
        [1.729, 0.625],
        [1.653, 0.638],
        [0.125, 0.638],
      ],
      80,
    ),
  )
  g.paint(9, () => {
    g.lathe(
      bronze,
      0,
      0,
      3,
      [
        [1.734, 0.118],
        [1.811, 0.146],
        [1.807, 0.17],
        [1.746, 0.18],
        [1.734, 0.195],
      ],
      80,
    )
    g.lathe(
      '82603a',
      0,
      0,
      3,
      [
        [1.719, 0.461],
        [1.739, 0.49],
        [1.737, 0.513],
        [1.721, 0.535],
      ],
      80,
    )
    g.lathe(
      'a77d42',
      0,
      0,
      3,
      [
        [1.64, 0.637],
        [1.628, 0.646],
        [1.076, 0.646],
        [1.05, 0.637],
      ],
      80,
    )
    g.lathe(
      '58402b',
      0,
      0,
      3,
      [
        [0.411, 0.646],
        [1.153, 0.647],
        [1.134, 0.682],
        [0.982, 0.721],
        [0.75, 0.735],
      ],
      64,
    )
  })
  // A double carved wave in relief, edged with dotted brass pins.
  const p = (a: number, y: number, r: number): P => [r * sin(a), y, 3 + r * cos(a)]
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24
    for (const sign of [-1, 1]) {
      let last = p(a, 0.321, 1.738)
      for (let k = 1; k <= 8; k++) {
        const u = k / 8,
          b = a + (tau * u) / 24
        const y = 0.321 + sign * 0.118 * sin(pi * u)
        const tip = p(b, y, 1.737 - 0.018 * u)
        mid.rod(sign < 0 ? '452e1e' : 'a37349', last, tip, 0.021, 0.022, 6, false)
        hi.rod('d2a261', add(last, [0, 0.019, 0]), add(tip, [0, 0.018, 0]), 0.005, 0.006, 4, false)
        last = tip
      }
    }
    for (let j = 0; j < 4; j++) {
      const u = a + (tau * j) / 96
      hi.ball('bc914f', ...p(u, 0.575, 1.77), 0.022, 0.023, 0.022, 6, 4)
    }
    const u = a + tau / 48
    const c = p(u, 0.321, 1.764)
    const top = p(u, 0.388, 1.735),
      base = p(u, 0.249, 1.74)
    const l = p(u - 0.065, 0.321, 1.742),
      r = p(u + 0.065, 0.321, 1.742)
    mid.face('9e7246', [top, l, c])
    mid.face('775031', [top, c, r])
    mid.face('543621', [l, base, c])
    mid.face('61412b', [base, r, c])
    hi.ball('c09251', ...c, 0.019, 0.019, 0.019, 6, 4)
  }
}
function stamp(g: Model, angle: number) {
  // The print follows the glass all the way around its cylindrical wall.
  const radius = 0.517
  const p = (u: number, v: number, extra = 0): P => {
    const a = angle + u / radius,
      r = radius + extra
    return [r * sin(a), 3.216 + v, 3 - r * cos(a)]
  }
  const orient = (u: number): P => [sin(angle + u / radius), 0, -cos(angle + u / radius)]
  const origin = p(0, -0.139)
  g.rod('37471a', origin, p(0, 0.162), 0.012, 0.013, 6)
  for (let i = -3; i <= 3; i++) {
    const rotation = 0.483 * i,
      height = (1 - Math.abs(i) * 0.171) * 0.888
    const width = 0.101 - 0.015 * Math.abs(i)
    const leaf = (x: number, y: number, offset = 0) =>
      p(
        sin(rotation) * height * y + x * cos(rotation),
        0.089 + cos(rotation) * height * y - x * sin(rotation),
        offset,
      )
    for (let j = 0; j < 19; j++) {
      const v = j / 19,
        w = (j + 1) / 19
      const widthAt = (t: number, k: number) => width * Math.pow(sin(pi * t), 0.78) * (k % 2 ? 1 : 0.73)
      for (const s of [-1, 1]) {
        const a = leaf(s * widthAt(v, j), v),
          b = leaf(s * widthAt(w, j + 1), w)
        g.face(
          tone(i % 2 ? '495815' : '374c16', (s < 0 ? 0.93 : 1.027) + v * 0.117),
          [a, b, leaf(0, w, 0.003), leaf(0, v, 0.003)],
          orient(sin(rotation) * height * v),
        )
      }
      g.rod(
        '627031',
        leaf(0, v, 0.004),
        leaf(0, w, 0.004),
        0.006 * (1 - v) + 0.002,
        0.006 * (1 - w) + 0.002,
        4,
        false,
      )
    }
  }
}

function stem({ g, mid }: Kit) {
  const end = stemFoot,
    b = bowlLip
  const axis = unit(sub(b, end)),
    tangent = unit(cross([0, 1, 0], axis)),
    lateral = unit(cross(axis, tangent))
  const along = (t: number) => add(end, mul(sub(b, end), t))
  // Smoked borosilicate downstem, perforated diffuser and detachable brass rim.
  g.paint(4, () => g.rod('364d39', end, along(0.887), 0.119, 0.133, 36))
  g.paint(9, () => {
    g.rod(bronze, along(0.668), along(0.729), 0.183, 0.167, 32)
    g.rod(iron, along(0.72), along(0.743), 0.176, 0.176, 32)
    g.rod('b99660', along(0.751), along(0.821), 0.153, 0.152, 32)
    g.rod(iron, along(0.808), along(0.84), 0.185, 0.184, 32)
  })
  for (let i = 0; i < 3; i++)
    mid.rod('384037', along(0.026 + i * 0.049), along(0.039 + i * 0.049), 0.125, 0.126, 18)
  function band(t: number, r: number, u: number, R: number, col: string, inside = false) {
    const axisSlope = mul(axis, (r - R) / (Math.abs(u - t) * 2.277 + 0.001))
    for (let i = 0; i < 42; i++) {
      const start = g.pos.length / 3
      for (const a of [(i * tau) / 42, ((i + 1) * tau) / 42]) {
        const n = add(mul(tangent, cos(a)), mul(lateral, sin(a)))
        const normal = unit(add(mul(n, inside ? -1 : 1), axisSlope))
        g.v(add(along(t), mul(n, r)), normal, col)
        g.v(add(along(u), mul(n, R)), normal, col)
      }
      g.idx.push(start, start + 2, start + 1, start + 1, start + 2, start + 3)
    }
  }
  g.paint(9, () => {
    band(0.838, 0.165, 0.871, 0.154, '695444')
    band(0.871, 0.154, 0.895, 0.25, '53483d')
    band(0.895, 0.25, 0.956, 0.413, '5c4d39')
    band(0.956, 0.413, 0.964, 0.436, 'bf9a5c')
    band(0.964, 0.436, 0.996, 0.477, '3e352a')
    band(0.996, 0.477, 1.012, 0.476, 'a88142')
    band(1.012, 0.476, 1.022, 0.457, 'dfb877')
    band(1.022, 0.457, 1.022, 0.416, 'ac854d')
    band(0.875, 0.11, 1.022, 0.416, '241e18', true)
    g.rod('291b12', along(0.877), along(0.891), 0.117, 0.143, 32)
  })
  mid.paint(9, () => {
    for (let i = 0; i < 24; i++) {
      const a = (tau * i) / 24
      const n = add(mul(tangent, cos(a)), mul(lateral, sin(a)))
      mid.rod(
        'c6a575',
        add(along(0.754), mul(n, 0.153)),
        add(along(0.803), mul(n, 0.154)),
        0.006,
        0.006,
        4,
        false,
      )
    }
  })
}
export function pedestal(kit: Kit) {
  foot(kit)
  stem(kit)
}

export function landmark(kit: Kit, glass: Model) {
  const { g, town, shade } = kit
  town.circle(0, 3, 1.787, 4.76, 'bong')
  shade.disk(0, 3, 0.168, 1.864)
  shade.disk(0, 3, 1.53, 1.17, '#919191')
  shade.base(0, 3, 0.864, 0.869, 4.72, '#b4b4b4')
  // Film thickness and highlights change at the lip, stem joint and heel.
  glass.lathe(
    'bfd6bc',
    0,
    0,
    3,
    [
      [0.764, 0.66],
      [0.801, 0.679],
      [0.835, 0.719],
      [0.938, 0.81],
      [1.037, 0.927],
      [1.104, 1.037],
      [1.179, 1.215],
      [1.217, 1.386],
      [glassRadius, 1.545],
      [1.219, 1.674],
      [1.194, 1.799],
      [1.155, 1.915],
      [1.084, 2.058],
      [0.989, 2.188],
      [0.907, 2.28],
      [0.813, 2.36],
      [0.727, 2.416],
      [0.645, 2.469],
      [0.574, 2.519],
      [0.539, 2.56],
      [0.516, 2.603],
      [0.51, 2.64],
      [0.51, 2.794],
      [0.51, 4.634],
      [0.519, 4.723],
    ],
    88,
  )
  glass.paint(1, () => {
    glass.lathe(
      '848f69',
      0,
      0,
      3,
      [
        [0.496, 4.612],
        [0.539, 4.626],
        [0.583, 4.654],
        [0.611, 4.693],
        [0.618, 4.736],
        [0.611, 4.771],
        [0.588, 4.807],
        [0.553, 4.828],
        [0.495, 4.831],
        [0.456, 4.826],
        [0.418, 4.781],
        [0.418, 4.72],
        [0.459, 4.644],
      ],
      84,
    )
    glass.lathe(
      '709367',
      0,
      0,
      3,
      [
        [0.492, 2.622],
        [0.535, 2.637],
        [0.541, 2.668],
        [0.534, 2.698],
        [0.512, 2.717],
      ],
      72,
    )
    glass.lathe(
      '798159',
      0,
      0,
      3,
      [
        [0.787, 0.68],
        [0.842, 0.711],
        [0.874, 0.746],
        [0.879, 0.775],
        [0.864, 0.798],
      ],
      78,
    )
  })
  g.paint(4, () =>
    g.lathe(
      '405039',
      0,
      0,
      3,
      [
        [0.408, 4.799],
        [0.406, 4.733],
        [0.42, 4.6],
        [0.457, 4.56],
      ],
      56,
    ),
  )
  stamp(g, 0)
  stamp(g, pi)
}
