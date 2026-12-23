import { type Kit, type Model } from './cityModel'
import { add, sub, mul, unit, cross, cos, sin, pi, tau, type P, tone } from './geo'

// The mouth of the angled bowl is also the endpoint for the capture animation.
export const glassRadius = 1.228
const tilted: P = [0.794, 2.351, 1.574],
  upright: P = [0, 2.351, 1.378]
export const bowlLip: P = [...tilted]
// Axis of the one shared bowl. Both the metalwork and the contents follow
// the downstem when switching between the two versions of the plaza.
const start = (urban: boolean): P => (urban ? [0, 0.204, 2.036] : [-0.342, 0.887, 2.87])
export let bowlAxis = unit(sub(tilted, start(false)))
export function alignBowl(urban: boolean) {
  const position = urban ? upright : tilted
  for (let k = 0; k < 3; k++) bowlLip[k] = position[k]
  bowlAxis = unit(sub(position, start(urban)))
}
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

function stem({ g, mid }: Kit, urban: boolean) {
  const end = start(urban),
    b = urban ? upright : tilted
  const axis = unit(sub(b, end)),
    tangent = unit(cross([0, 1, 0], axis)),
    lateral = unit(cross(axis, tangent))
  const along = (t: number) => add(end, mul(sub(b, end), t))
  // Smoked borosilicate downstem, perforated diffuser and detachable brass rim.
  if (urban) {
    const elbow = along(0.654)
    g.paint(4, () => g.rod('274643', [0, 0.869, 3.456], elbow, 0.126, 0.131, 32))
    g.paint(9, () => g.ball('4b4c39', ...elbow, 0.148, 0.142, 0.144, 20, 12))
  }
  g.paint(4, () =>
    g.rod(urban ? '315352' : '364d39', urban ? along(0.647) : end, along(0.887), 0.119, 0.133, 36),
  )
  g.paint(9, () => {
    g.rod(bronze, along(0.668), along(0.729), 0.183, 0.167, 32)
    g.rod(iron, along(0.72), along(0.743), 0.176, 0.176, 32)
    g.rod('b99660', along(0.751), along(0.821), 0.153, 0.152, 32)
    g.rod(iron, along(0.808), along(0.84), 0.185, 0.184, 32)
  })
  if (!urban)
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
    band(0.895, 0.25, 0.956, 0.413, urban ? '293e3b' : '5c4d39')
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
export function pedestal(kit: Kit, urban: boolean) {
  if (urban) ceramic(kit)
  else foot(kit)
  stem(kit, urban)
}
// Small sections of faience with real seams, worn limestone and brass studs.
function ceramic({ g, mid, hi }: Kit) {
  g.paint(20, () =>
    g.lathe(
      '847b71',
      0,
      0,
      3,
      [
        [0.01, 0.012],
        [1.832, 0.012],
        [1.858, 0.049],
        [1.854, 0.089],
        [1.824, 0.14],
        [1.741, 0.161],
        [1.717, 0.522],
        [1.761, 0.552],
        [1.764, 0.59],
        [1.671, 0.634],
        [0.125, 0.64],
      ],
      80,
    ),
  )
  g.paint(9, () =>
    g.lathe(
      '96815d',
      0,
      0,
      3,
      [
        [1.718, 0.509],
        [1.766, 0.532],
        [1.777, 0.558],
        [1.748, 0.565],
      ],
      88,
    ),
  )
  // Trace the two horizontal profiles inward for upward-facing normals.
  // Glazed radial tiles share the alignment of the ceramic skirt.
  g.paint(23, () =>
    g.lathe(
      '397775',
      0,
      0,
      3,
      [
        [1.735, 0.595],
        [1.731, 0.607],
        [1.57, 0.642],
        [1.309, 0.671],
        [0.91, 0.68],
        [0.433, 0.643],
      ],
      128,
    ),
  )
  g.paint(20, () =>
    g.lathe(
      'd8cbb1',
      0,
      0,
      3,
      [
        [1.325, 0.66],
        [1.307, 0.675],
        [1.258, 0.683],
        [1.132, 0.671],
      ],
      128,
    ),
  )
  const p = (a: number, y: number, r: number): P => [r * sin(a), y, 3 + r * cos(a)]
  const count = 64
  for (let i = 0; i < count; i++) {
    const angle = (i * tau) / count,
      w = tau / (count * 2) - 0.002
    const rad = 1.754 + 0.003 * sin(i * 9.575)
    const color = tone(i % 3 ? '406968' : '416868', 0.826 + 0.22 * sin(i * 314.35) ** 2)
    const n: P = [sin(angle), 0, cos(angle)]
    g.paint(1, () => {
      g.face(
        color,
        [
          p(angle - w, 0.157, rad),
          p(angle + w, 0.157, rad),
          p(angle + w, 0.515, rad),
          p(angle - w, 0.515, rad),
        ],
        n,
      )
      g.face(
        tone(color, 1.23),
        [
          p(angle - w, 0.515, rad),
          p(angle + w, 0.515, rad),
          p(angle + w, 0.527, rad - 0.018),
          p(angle - w, 0.527, rad - 0.018),
        ],
        unit(add(n, [0, 1, 0])),
      )
    })
    if (i % 8 === 0) {
      // An eight-petal motif repeats around the collar in ivory enamel.
      const point = (u: number, v: number) => p(angle + u / 1.76, 0.342 + v, 1.766)
      for (let j = 0; j < 8; j++) {
        const a = (tau * j) / 8
        const flower = (u: number, v: number) => point(u * cos(a) + v * sin(a), v * cos(a) - u * sin(a))
        const col = j % 2 ? 'aebab0' : 'ddd3bf'
        const tip = j % 2 ? 0.13 : 0.158
        mid.face(
          col,
          [
            flower(0, 0.026),
            flower(0.026, 0.093),
            flower(0.015, 0.133),
            flower(0, tip),
            flower(-0.019, 0.126),
            flower(-0.021, 0.096),
          ],
          n,
        )
        hi.face(
          '7fada4',
          [flower(0, 0.029), flower(0.011, 0.09), flower(0, 0.114), flower(-0.008, 0.08)].map((q) =>
            add(q, mul(n, 0.003)),
          ),
          n,
        )
      }
      mid.ball('d3a959', ...point(0, 0), 0.033, 0.033, 0.033, 9, 6)
    } else if (i % 4 === 0) {
      mid.ball('baad87', ...p(angle, 0.334, 1.753), 0.031, 0.057, 0.032, 7, 5)
    }
    if (i % 9 === 1)
      mid.paint(20, () =>
        mid.face(
          '8d8576',
          [
            p(angle - w, 0.158, rad + 0.006),
            p(angle - w * 0.12, 0.157, rad + 0.006),
            p(angle - w * 0.8, 0.212, rad + 0.006),
            p(angle - w, 0.25, rad + 0.006),
          ],
          n,
        ),
      )
  }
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
