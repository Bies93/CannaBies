import { type P, pi, tau, sin, cos, tone, rng, unit } from './geo'
import { type Kit, type Model, timber, pair, enamel, glow, fabric, plant } from './cityModel'
import { upright, iron, oak, teak, shell, brass, oxide, ebony, sisal, plankWall } from './cityCraft'
import { plankBox, bottles } from './cityDisplay'

// A continuous canvas between the ridge and eaves. Neighbouring stripes share
// a seam position. Only the free edge and its bound hem move in the breeze.
function canvasRoof(g: Model, stripe: string) {
  const width = 0.237
  g.paint(fabric, () => {
    for (const side of pair) {
      for (let i = -5; i <= 5; i++) {
        const tint = i % 2 ? stripe : 'f3ddb7'
        const start = g.pos.length / 3
        for (let j = 0; j <= 4; j++) {
          const u = j / 4,
            x = (i + u - 0.5) * width,
            fold = sin(pi * u),
            edge = 2.062 - fold * 0.068,
            curl = 0.024 * fold,
            light = 0.839 + fold * 0.193
          const seam = -cos(pi * u) * 0.315
          const vertex = (y: number, z: number, ny: number, nz: number, c: string, wind: number) =>
            g.v([x, y, side * z], unit([seam, ny, nz * side]), c, u, wind)
          vertex(2.69, 0, 1, 0, tint, 0)
          vertex(2.486 + curl, 0.343, 1, 0.497, tone(tint, light), 0)
          vertex(2.334 + curl, 0.741, 1, 0.295, tone(tint, light), 0)
          vertex(2.308 + curl, 0.876, 0.79, 0.612, tone(tint, light * 1.07), 0)
          vertex(2.273, 0.902 + curl, 0.123, 1, tone(tint, light), 0)
          vertex(edge + 0.024, 0.892 + curl, -0.02, 1, tone(tint, light * 0.91), 0.251)
          vertex(edge + 0.018, 0.898 + curl, 0.2, 1, 'f2cb8c', 0.261)
          vertex(edge, 0.892 + curl, -0.3, 1, 'ba813d', 0.275)
          if (j) {
            for (let k = 1; k < 8; k++) {
              const b = start + j * 8 + k
              g.idx.push(b - 9, b - 8, b - 1, b - 1, b - 8, b)
            }
          }
        }
      }
    }
  })
}

export function marketStall(g: Model, style: number) {
  const stripe = style ? 'be562f' : '246a70'
  g.paint(upright, () => {
    for (const s of pair) {
      for (const d of pair) {
        g.box(oak, s * 1.1, 1.197, d * 0.49, 0.102, 2.394, 0.102)
        g.box(teak, s * 1.1, 2.08, d * 0.49, 0.137, 0.198, 0.136)
        g.rod(teak, [s * 1.1, 2.584, 0], [s * 1.1, 2.234, d * 0.882], 0.045, 0.034, 6)
        g.rod(oak, [s * 1.1, 1.74, d * 0.49], [s * 0.773, 2.121, d * 0.49], 0.038, 0.038, 5, false)
      }
      g.box('573623', s * 0.69, 0.47, -0.589, 0.12, 0.87, 0.065)
    }
  })
  g.paint(timber, () => {
    g.box('432c22', 0, 0.064, 0, 2.314, 0.124, 1.17)
    g.box('785435', 0, 2.603, 0, 2.581, 0.108, 0.081)
    for (const s of pair) {
      for (let j = 0; j < 5; j++) {
        g.box(tone('925632', 1 + 0.09 * sin(j * 4)), 0, 0.194 + j * 0.149, s * 0.543, 2.25, 0.144, 0.055)
        g.box(tone('aa744b', 1 + 0.07 * cos(j * 4)), s * 1.123, 0.194 + j * 0.149, 0, 0.045, 0.144, 1.09)
      }
      g.box('4a3322', 0, 2.14, s * 0.515, 2.47, 0.141, 0.104)
      g.box('623926', 0, 2.241, s * 0.854, 2.547, 0.069, 0.056)
      g.box(tone(stripe, 0.8), 0, 0.839, s * 0.594, 2.302, 0.06, 0.04)
      g.box('704a31', 0, 0.489, s * 0.534, 2.249, 0.728, 0.047)
    }
    g.box('c8985e', 0, 0.91, 0, 2.47, 0.09, 1.32)
  })
  g.paint(glow, () => {
    for (const s of pair) g.box('e6a453', 0, 2.064, s * 0.523, 1.406, 0.028, 0.047)
  })
  // Shallow fruit trays. A second row sits slightly higher at the back.
  for (let r = -1; r <= 1; r++) {
    const center = r * 0.709
    g.paint(timber, () => {
      for (const d of pair) {
        g.box('795037', center, 1.013, d * 0.253, 0.69, 0.122, 0.036)
        g.box('623d2b', center + d * 0.327, 1.013, 0, 0.031, 0.122, 0.477)
      }
      g.box('4c3021', center, 0.968, 0, 0.644, 0.026, 0.468)
      g.box('845633', center, 0.999, 0.111, 0.644, 0.042, 0.195)
    })
    for (let i = 0; i < 8; i++) {
      const t = i % 4,
        x = center + (t - 1.5) * 0.151,
        z = (i < 4 ? -0.105 : 0.094) + 0.022 * sin(i * 3.47 + r),
        radius = 0.077 + 0.005 * sin(i * 1.8 + r),
        h = radius * (r === 1 ? 1.31 : 1.044),
        y = (i < 4 ? 0.981 : 1.02) + h
      const tint = tone(['cb4924', '91a83e', 'eda83c'][r + 1], 0.945 + 0.127 * cos(i * 2.71))
      const fruit = g.idx.length
      g.ball(tint, x, y, z, radius, h, radius, 7, 4)
      if (i % 3 !== 0) {
        const dx = (i % 2 ? 1 : -1) * 0.067
        g.paint(plant, () =>
          g.face(
            '5c7739',
            [
              [x, y + h - 0.007, z],
              [x + dx * 0.32, y + h + 0.016, z - 0.018],
              [x + dx, y + h + 0.027, z],
              [x + dx * 0.57, y + h + 0.02, z + 0.016],
            ],
            [0, 0.89, -0.46],
          ),
        )
      }
      g.detach('fruit', fruit)
    }
  }
  canvasRoof(g, stripe)
}

// A shallow return on each recessed shop window gives the exhibits a frame.
export function reveal(kit: Kit, id: number, x: number, w: number) {
  const { g, mid } = kit
  if (id === 0) return
  const c = id === 12 ? '555853' : id === 1 ? '75422e' : id === 10 ? '53503d' : id === 13 ? '514636' : '3b3027'
  plankWall(g, x, 1.376, 1.091, w - 0.052, 2.553, c, 12)
  for (let s of pair) {
    mid.paint(upright, () => mid.box(teak, x + s * (w * 0.5 - 0.043), 1.377, 0.484, 0.079, 2.487, 1.168))
  }
  g.paint(timber, () => g.box(oak, x, 2.562, 0.393, w, 0.171, 1.231))
  mid.paint(glow, () => mid.box('b47439', x, 2.481, 0.428, w * 0.718, 0.038, 0.061))
}

function chalkboard(kit: Kit, cell: number, x: number, y: number, w: number, h: number, z = 0.963) {
  const { g, mid, sign } = kit
  g.paint(timber, () => {
    g.box('242827', x, y, z, w, h, 0.143)
    for (let s of pair) {
      g.box(oak, x, y + s * h * 0.5, z - 0.054, w + 0.064, 0.052, 0.082)
      mid.box(oak, x + s * w * 0.5, y, z - 0.063, 0.052, h, 0.057)
    }
  })
  sign(g, cell, x, y, z - 0.09, w - 0.053, h - 0.038)
}

function coffee(kit: Kit, x: number, y: number, z: number) {
  const { g, mid, hi } = kit
  // A small lever machine with a steel reservoir and two portafilters.
  g.paint(iron, () => {
    g.slab('675a49', x, y + 0.037, z, 0.738, 0.071, 0.436, 0.059)
    g.slab('998972', x, y + 0.267, z + 0.103, 0.727, 0.491, 0.254, 0.059)
    g.slab('ad966d', x, y + 0.494, z, 0.792, 0.223, 0.431, 0.039)
  })
  for (let s of pair) {
    const u = x + s * 0.163
    mid.paint(iron, () => {
      mid.cyl('90816b', u, y + 0.369, z - 0.123, 0.064, 0.083, 0.061, 10)
      mid.rod(ebony, [u, y + 0.362, z - 0.142], [u + s * 0.107, y + 0.338, z - 0.348], 0.019, 0.026, 7)
      mid.plumb('756141', u, y + 0.481, z - 0.219, 0.069, 0.052, 0.069, 11)
      mid.plumb(shell, u, y + 0.481, z - 0.246, 0.055, 0.021, 0.055, 11)
      hi.rod(
        ebony,
        [u - 0.032, y + 0.511, z - 0.261],
        [u + 0.023, y + 0.469, z - 0.261],
        0.004,
        0.003,
        4,
        false,
      )
    })
    mid.paint(enamel, () => mid.cyl(shell, u, y + 0.129, z - 0.099, 0.047, 0.122, 0.059, 10))
    hi.cyl('47301e', u, y + 0.191, z - 0.099, 0.051, 0.003, 0.051, 9)
  }
  mid.paint(enamel, () => mid.cyl('745945', x, y + 0.666, z, 0.121, 0.113, 0.121, 13))
  for (let i = 0; i < 6; i++) hi.box(ebony, x - 0.242 + i * 0.094, y + 0.076, z - 0.102, 0.057, 0.009, 0.221)
}

function kitchen(kit: Kit, id: number, x: number, w: number, s: number) {
  const { g, mid, hi } = kit
  if (s < 0) chalkboard(kit, id === 1 ? 16 : 24, x, 1.841, w - 0.568, 1.047)
  else chalkboard(kit, id === 1 ? 14 : 25, x, 2.004, w - 0.719, 0.623)
  if (id === 13 && s > 0) coffee(kit, x + 0.618, 1.043, 0.381)
  if (id === 1 && s > 0) {
    // A tortilla warmer and stacked plates beside the sauce bottles.
    const a = x + 0.584
    g.paint(iron, () => g.slab('625748', a, 1.084, 0.322, 0.948, 0.112, 0.519, 0.081))
    for (let j = 0; j < 4; j++)
      mid.paint(enamel, () => mid.cyl(shell, a + 0.216, 1.146 + 0.032 * j, 0.297, 0.194, 0.027, 0.206, 13))
    mid.paint(iron, () =>
      mid.lathe(
        '958672',
        a - 0.196,
        1.121,
        0.296,
        [
          [0.169, 0.012],
          [0.173, 0.278],
          [0.192, 0.293],
          [0.191, 0.305],
          [0.151, 0.333],
          [0.019, 0.372],
          [0.021, 0.39],
          [0.043, 0.41],
        ],
        13,
      ),
    )
  }
  for (let j = -2; j <= (s > 0 ? 0 : 2); j++) {
    let a = x + j * w * 0.168
    if (id === 13) {
      mid.paint(enamel, () =>
        mid.lathe(
          j % 2 ? '49716c' : 'c6ab80',
          a,
          1.045,
          0.398,
          [
            [0.061, 0],
            [0.087, 0.012],
            [0.099, 0.19],
            [0.094, 0.203],
            [0.087, 0.198],
          ],
          11,
        ),
      )
      mid.cyl('38251d', a, 1.225, 0.398, 0.086, 0.012, 0.087, 10)
      hi.hoop('8d7052', a + 0.091, 1.149, 0.398, 0.057, 0.011, 11, true)
      mid.paint(enamel, () => mid.cyl(shell, a, 1.049, 0.398, 0.113, 0.024, 0.138, 11))
    } else {
      mid.cyl(j % 2 ? '883e23' : '9a763e', a, 1.138, 0.334, 0.059, 0.209, 0.057, 9)
      mid.cyl(shell, a, 1.28, 0.334, 0.038, 0.086, 0.017, 7)
      hi.flat(j % 2 ? 'a68555' : '7b4432', a, 1.153, 0.275, 0.073, 0.086)
    }
  }
}

function fish(kit: Kit, x: number, y: number, z: number, L: number, phase: number) {
  const { g, mid, hi } = kit
  const p = (u: number, v: number, t = 0): P => [x + L * (u + 0.092 * v * sin(phase)), y - L * v, z + L * t]
  g.rod(sisal, [x, 2.367, z], p(0, 0.122), 0.006, 0.006, 5, false)
  const profile = [
    [-0.012, 0.05],
    [0, 0.128],
    [0.091, 0.033],
    [0.276, 0.082],
    [0.49, 0.136],
    [0.681, 0.136],
    [0.857, 0.083],
    [0.96, 0.034],
    [0.993, 0.009],
  ]
  g.paint(enamel, () => {
    let idx = g.pos.length / 3
    for (let j = 0; j < profile.length; j++) {
      const [v, w] = profile[j]
      for (let k = 0; k <= 7; k++) {
        const a = (tau * k) / 7
        const c = cos(a) < -0.23 ? '56706e' : cos(a) < 0.397 ? '98a7a3' : 'c7c3ab'
        g.v(p(cos(a) * w, v, sin(a) * w * 0.53), [cos(a), 0.24, sin(a)], tone(c, 0.848 + 0.107 * sin(phase)))
        if (k && j) g.idx.push(idx - 9, idx - 8, idx, idx, idx - 1, idx - 9)
        idx++
      }
    }
    g.face('5b7170', [p(-0.124, 0.386), p(-0.198, 0.309), p(-0.132, 0.551)], [0, 0.1, -1])
    g.face('7c9188', [p(0.109, 0.568), p(0.169, 0.491), p(0.131, 0.321)], [0, 0.1, -1])
  })
  mid.plumb(ebony, ...p(0.023, 0.829, -0.054), 0.019, 0.017, 0.019, 7)
  hi.plumb('d9c996', ...p(0.021, 0.836, -0.065), 0.006, 0.007, 0.006, 6)
  mid.rod('654333', p(-0.08, 0.712, -0.061), p(0.027, 0.754, -0.081), 0.007, 0.004, 5, false)
}

function produce(kit: Kit, id: number, x: number, w: number, s: number) {
  const { g, mid, hi } = kit
  const f = id === 12,
    Q = rng(3112 + id + s)
  if (f && s > 0) chalkboard(kit, 23, x, 1.974, w * 0.605, 0.791)
  if (f && s < 0) {
    g.paint(iron, () =>
      g.rod(oxide, [x - w * 0.406, 2.367, 0.548], [x + w * 0.406, 2.367, 0.548], 0.019, 0.021, 7),
    )
    for (let i = 0; i < 6; i++)
      fish(kit, x + (i - 2.5) * w * 0.131, 2.297 - 0.11 * Q(), 0.487 + 0.095 * Q(), 0.571 + 0.169 * Q(), i)
  } else if (!f && s < 0) {
    // Balance with a tray and graduated dial.
    const a = x - w * 0.198
    g.paint(iron, () => {
      g.box('7e5141', a, 1.721, 0.513, 0.513, 0.534, 0.303)
      g.box('58483a', a, 1.319, 0.695, 0.317, 0.561, 0.269)
      g.box('665343', a, 1.445, 0.562, 0.598, 0.068, 0.462)
    })
    g.plumb('504338', a, 1.764, 0.338, 0.301, 0.103, 0.293, 23)
    g.plumb('c2b9a2', a, 1.764, 0.273, 0.261, 0.052, 0.257, 23)
    for (let i = 0; i < 32; i++) {
      const t = (i * pi) / 16
      mid.rod(
        ebony,
        [a + 0.198 * sin(t), 1.764 + 0.198 * cos(t), 0.233],
        [a + 0.239 * sin(t), 1.764 + 0.239 * cos(t), 0.233],
        0.003,
        0.008,
        4,
        false,
      )
    }
    mid.rod('8b3422', [a, 1.764, 0.221], [a - 0.126, 1.911, 0.221], 0.013, 0.009, 5)
    mid.paint(iron, () => mid.cyl('ae9878', a, 2.083, 0.478, 0.262, 0.074, 0.406, 15))
    for (let i = 0; i < 3; i++)
      mid.ball('9f7b3d', a + 0.194 * (i - 1), 2.178, 0.497 + 0.087 * sin(i), 0.113, 0.104, 0.108, 8, 5)
  }
  if (!f) {
    const u = s > 0 ? x : x + 0.527,
      length = s > 0 ? w - 0.278 : w * 0.423
    for (let i = 0; i < 2; i++) {
      const y = 1.583 + 0.46 * i
      g.paint(timber, () => g.box(oak, u, y, 0.869, length, 0.061, 0.423))
      bottles(mid, u, y + 0.031, 0.787, length * 0.898, i ? 5 : 7, 314 + s + i)
    }
  }
  for (let j of pair) {
    const u = x + j * w * 0.212
    plankBox(kit, u, 1.031, 0.34, w * 0.372, 0.234, 0.459, '745039', 2)
    for (let k = 0; k < 8; k++) {
      const col = f ? (k % 2 ? '748d8e' : '959e9a') : ['9c4125', '718244', 'ac7835', 'a55532'][(j + s + 4) % 4]
      const a = u + ((k % 4) - 1.5) * w * 0.076,
        y = 1.298 + 0.037 * sin(k * 31)
      if (f) {
        mid.ball(col, a, y, 0.381, 0.066, 0.059, 0.177, 7, 5)
        hi.plumb(ebony, a + 0.021, y + 0.01, 0.219, 0.009, 0.011, 0.009, 6)
      } else {
        mid.ball(tone(col, 0.89 + 0.18 * Q()), a, y, 0.34 + 0.184 * (k % 2), 0.107, 0.11, 0.119, 7, 5)
        hi.rod(
          '50512d',
          [a, y + 0.094, 0.34 + 0.184 * (k % 2)],
          [a + 0.024, y + 0.148, 0.311 + 0.184 * (k % 2)],
          0.009,
          0.008,
          4,
          false,
        )
      }
    }
  }
}

export function cargo(kit: Kit, id: number, x: number, w: number, s: number) {
  const { g, mid } = kit
  if (id === 4) {
    for (let j = 0; j < 3; j++) {
      const y = 1.179 + 0.426 * j
      g.paint(timber, () => g.box(oak, x, y, 0.819, w - 0.073, 0.058, 0.488))
      bottles(mid, x, y + 0.028, 0.664, w - 0.202, 9, s * 912 + j * 19)
    }
    bottles(g, x, 1.042, 0.14, w - 0.693, 4, 497 + s)
    for (let i = 0; i < 2; i++) {
      const a = x + w * (s * 0.258 + 0.112 * i)
      mid.paint(iron, () => {
        mid.cyl(brass, a, 1.264, 0.433, 0.049, 0.432, 0.047, 10)
        mid.plumb(brass, a, 1.411, 0.391, 0.021, 0.193, 0.026, 8)
        mid.cyl('71452d', a, 1.533, 0.41, 0.026, 0.153, 0.042, 7)
      })
    }
  } else if (id === 1 || id === 13) kitchen(kit, id, x, w, s)
  else produce(kit, id, x, w, s)
}
