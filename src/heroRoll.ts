import { type P, add, mul, sub, unit, cross, pi, tau, cos, sin, rng, tone } from './geo'
import { facePivot, lipReach } from './heroSkeleton'
import { HeroModel, material as M, joint as B, curve, sample, mix } from './heroModel'

const crease = (a: number, t: number) =>
  0.0034 * sin(17 * a + 29 * t + 0.9 * sin(41 * t - 4 * a)) +
  0.0027 * sin(12 * a - 37 * t) +
  0.0023 * cos(32 * a + 63 * t)
const radius = (t: number, a: number) =>
  0.214 + 0.151 * t + 0.0021 * cos(7 * a - 6 * t) + 0.005 * sin(4 * a + t * 3) + crease(a, t)
function wrapper(a: number, t: number, d = 0): P {
  const r = radius(t, a) + d
  return [r * sin(a), 0.769 + t * 1.457 + 0.003 * sin(11 * a + 42 * t), r * cos(a)]
}

function paper(g: HeroModel) {
  g.surface(M.paper, () => {
    g.grid(
      92,
      53,
      (u, v) => wrapper(tau * u, v),
      (u, v) => tone('e7cda6', 0.978 + 0.031 * sin(19 * u + 26 * v) + 0.023 * cos(24 * u - 9 * v)),
      1,
      true,
    )
    // The lapped edge follows the cone, with a folded lip.
    const edge = (t: number, d = 0) => wrapper(1.37 + t * 1.067 + d, t, 0.0031)
    g.line('a9845b', (t) => edge(t, -0.013), 0.0025, 72, 5)
    g.line('ead0aa', (t) => edge(t), 0.003, 72, 5)
  })
  g.surface(M.washed, () => {
    g.form(
      'b69165',
      [
        [0.756, 0.177, 0.176],
        [0.763, 0.208, 0.207],
        [0.774, 0.22, 0.218],
        [0.785, 0.204, 0.203],
      ],
      43,
    )
    g.trim('b19167', 0.77, 0.219, 0.218, 0.0046, 41)
  })
}

// A continuous displaced crust rolls over the rim. The same radial samples
// are used at the edge of the cap and the last row of the carbonized paper.
function ember(g: HeroModel) {
  const rand = rng(63951)
  const hash = Array.from({ length: 119 }, () => 0.5 - rand())
  const rock = (u: number, v: number) => {
    const a = tau * u
    return (
      0.43 * sin(19 * a + 0.8 * sin(43 * v)) +
      0.29 * cos(33 * a + 26 * v + 1.4 * sin(31 * a - 6 * v)) +
      0.228 * cos(57 * a - 14 * v) +
      0.241 * hash[Math.round(u * 119) % 119]
    )
  }
  const crust = (u: number, v: number): P => {
    const a = tau * u,
      stone = rock(u, v),
      bump = 0.011 * cos(9 * a + 13 * v) + 0.013 * sin(23 * a + 19 * v)
    const crown = Math.max(0, (v - 0.57) / 0.43)
    const r = 0.357 + 0.014 * sin(pi * v) + 0.008 * v - 0.036 * crown * crown + 0.014 * stone + 0.48 * bump
    const y =
      2.122 +
      0.305 * v +
      0.018 * sin(3 * a + 1) +
      0.014 * cos(11 * a) +
      0.024 * stone +
      0.017 * hash[Math.round(u * 119) % 119]
    return [sin(a) * r, y, cos(a) * r]
  }
  g.surface(M.coal, () => {
    g.grid(119, 17, crust, (u, v) => tone('574842', 0.71 + rock(u, v) * 0.41 + 0.214 * sin(v * pi)), 1, true)
  })
  const cap = (u: number, v: number): P => {
    const p = crust(u, 1),
      t = 1 - 0.999 * v
    const a = tau * u,
      ridge = 0.036 * sin(29 * a + v * 20) + 0.038 * sin(11 * a - 7 * v) + 0.018 * sin(91 * v + a * 23)
    return [p[0] * t, mix(p[1], 2.451, v) + ridge * sin(v * pi) - 0.033 * v * v, p[2] * t]
  }
  g.surface(M.ash, () => {
    g.grid(119, 16, cap, (u, v) => tone('786f63', 0.63 + 0.2 * rock(u, v) + rand() * 0.32), 1, true)
  })
  // Coarse broken curls of ash with deep pockets between adjacent flakes.
  for (let i = 0; i < 122; i++) {
    const a = tau * rand(),
      r = Math.sqrt(rand()) * 0.326
    const x = r * sin(a),
      z = r * cos(a),
      h = 2.403 + 0.026 * rand() + 0.024 * sin(7 * a) + 0.028 * r
    const radius = 0.029 + 0.046 * rand(),
      up = 0.041 + rand() * 0.036
    const color = tone(i % 13 === 1 ? 'ad8066' : i % 3 ? '70685b' : '564e48', 0.66 + rand() * 0.57)
    const points = Array.from({ length: 9 }, () => 0.658 + rand() * 0.624)
    const rise = Array.from({ length: 9 }, () => rand() - 0.5)
    g.surface(M.ash, () => {
      g.grid(
        9,
        4,
        (u, t) => {
          const q = Math.round(u * 9) % 9,
            b = tau * u
          const scale = radius * points[q] * Math.sqrt(Math.max(0.003, 1 - t * t))
          return [
            x + sin(b) * scale + t * 0.012,
            h + up * t + 0.016 * rise[q] * sin(pi * t),
            z + cos(b) * scale,
          ]
        },
        (u, t) => tone(color, 0.57 + t * 0.61 + 0.176 * sin(u * tau * 2)),
        1,
        true,
      )
    })
  }
}

function twine(g: HeroModel, points: P[], r: number, turns: number, strands = 3) {
  const n = points.length - 1
  const spiral = (part: number) => {
    let prev: P = [0, 1, 0]
    return points.map((p, j) => {
      const axis = unit(sub(points[Math.min(n, j + 1)], points[Math.max(0, j - 1)]))
      let a = cross(prev, axis)
      if (Math.hypot(...a) < 0.08) a = cross([0.093, 0.112, 1], axis)
      a = unit(a)
      prev = unit(cross(axis, a))
      const t = j / n,
        b = tau * (part / strands + turns * t)
      return add(p, add(mul(a, 0.5 * r * sin(b)), mul(prev, 0.5 * r * cos(b))))
    })
  }
  g.surface(M.rope, () => {
    const cord = ['ad7a45', '9f703d', 'd1a266']
    g.tube('6d4c2b', points, r * 0.694, 5)
    for (let i = 0; i < strands; i++) {
      const first = g.pos.length
      const helix = spiral(i)
      g.tube(cord[i % 3], helix, r * 0.541, 6)
      // Adjacent strands shade one another inside the braided grooves.
      for (let j = first; j < g.pos.length; j += 3) {
        const k = ((j - first) / 3 / 7) | 0
        const radial = unit(sub(helix[k], points[k]))
        const outside = radial[0] * g.norm[j] + radial[1] * g.norm[j + 1] + radial[2] * g.norm[j + 2]
        const occlusion = 0.549 + 0.548 * Math.max(0, outside)
        for (let channel = 0; channel < 3; channel++) g.col[(j / 3) * 4 + channel] *= occlusion
      }
    }
  })
}

function belt(g: HeroModel) {
  const rand = rng(23465)
  for (let row = 0; row < 2; row++) {
    const around = sample(119, (t) => {
      const a = t * tau,
        r = 0.249 + row * 0.005 + 0.0021 * sin(a * 7)
      return [
        r * sin(a),
        0.897 + 0.057 * row + 0.009 * sin(2 * a + 0.41) + 0.004 * cos(a * 7.0 + 0.98 * row),
        r * cos(a),
      ]
    })
    twine(g, around, 0.034, 12)
  }
  const knots: [P, P, P, P][] = [
    [
      [0.119, 0.934, -0.232],
      [0.245, 0.824, -0.218],
      [0.253, 0.969, -0.14],
      [0.199, 0.941, -0.15],
    ],
    [
      [0.147, 0.922, -0.209],
      [0.219, 1.043, -0.196],
      [0.27, 0.85, -0.149],
      [0.172, 0.875, -0.195],
    ],
    [
      [0.198, 0.944, -0.163],
      [0.271, 0.94, -0.166],
      [0.323, 0.816, -0.086],
      [0.304, 0.799, -0.09],
    ],
  ]
  for (const [a, b, c, d] of knots)
    twine(
      g,
      sample(21, (t) => curve(a, b, c, d, t)),
      0.023,
      1.92,
    )
  g.bone = B.knot
  const ends: [P, P, P, P][] = [
    [
      [0.201, 0.903, -0.202],
      [0.228, 0.869, -0.211],
      [0.188, 0.753, -0.214],
      [0.225, 0.673, -0.231],
    ],
    [
      [0.213, 0.887, -0.162],
      [0.26, 0.867, -0.168],
      [0.226, 0.712, -0.151],
      [0.299, 0.621, -0.186],
    ],
  ]
  for (const [a, b, c, d] of ends) {
    twine(
      g,
      sample(29, (t) => curve(a, b, c, d, t)),
      0.018,
      2.994,
    )
    for (let i = 0; i < 12; i++) {
      const x = rand() - 0.5,
        z = rand() - 0.5
      const e = add(d, [x * 0.038, -0.012 - rand() * 0.031, z * 0.037])
      g.tube(i % 2 ? '9a6f42' : 'bd9659', [add(d, [0, 0.019, 0]), d, e], [0.006, 0.004, 0.001], 4)
    }
  }
  g.bone = B.spine
}

export function rollBody(g: HeroModel) {
  g.bone = B.spine
  paper(g)
  ember(g)
  belt(g)
}

// The mouth opens into a soft flared seal when the hero draws on the glass.
// The recess and compression ring are visible from oblique camera angles.
export function respirator(g: HeroModel) {
  const leaf = g.leaf
  g.bone = B.spine
  g.at(0, 1.399, 0, 0, () => {
    const shell = (z: number, z1: number, r: number, r1: number, c: string, n = 29) =>
      g.rod(c, [0, 0, z], [0, 0, z1], r, r1, n)
    if (leaf) {
      g.surface(M.bark, () => {
        for (let s of [-1, 1])
          g.line(
            '454820',
            (t) =>
              curve(
                [s * 0.048, -0.428, 0.042],
                [s * 0.153, -0.256, 0.112],
                [s * 0.076, 0.092, 0.146],
                [s * 0.012, 0, 0.189],
                t,
              ),
            (t) => 0.048 - 0.022 * t,
            15,
            8,
          )
      })
      g.surface(M.leather, () => {
        g.tab('3d3228', 0, -0.013, 0.167, 0.259, 0.26, 0.081, 0.67, 21)
        g.outline('6b513c', 0, -0.009, 0.203, 0.12, 0.118, 0.007, 0.686)
        g.tab('483d31', 0, -0.01, 0.213, 0.179, 0.168, 0.049, 0.48, 18)
      })
      g.surface(M.brass, () => {
        shell(0.216, 0.255, 0.097, 0.092, '826740')
        for (let j = 0; j < 12; j++) {
          const a = (tau * (j + 0.5)) / 12
          g.rod(
            'b99664',
            [0.093 * sin(a), 0.093 * cos(a), 0.227],
            [0.091 * sin(a), 0.091 * cos(a), 0.251],
            0.005,
            0.004,
            5,
            false,
          )
        }
      })
    } else {
      g.surface(M.brass, () => {
        shell(0.246, 0.293, 0.123, 0.114, '826442')
        // The collar follows the irregular taper of the paper exactly.
        const fit = (a: number, h: number): P => {
          const p = wrapper(a, (1.399 - 0.769 + h) / 1.457, 0.003)
          p[1] -= 1.399
          return p
        }
        g.loop('90653b', (a) => fit(0.502 * sin(a), 0.143 * cos(a)), 0.0068, 44, 6)
        for (let j = -1; j <= 1; j++) {
          const angle = 0.644 * j
          g.line(
            'a77f46',
            (t) => fit(0.438 * t * sin(angle), 0.143 + 0.128 * t * cos(angle)),
            (t) => 0.0025 + 0.012 * sin(pi * t),
            12,
            5,
          )
        }
        shell(0.292, 0.301, 0.104, 0.099, 'ac8355')
      })
    }
    g.surface(M.blackened, () => shell(leaf ? 0.241 : 0.279, 0.31, 0.095, 0.082, '332f28'))
    g.surface(M.brass, () => {
      g.loop(leaf ? 'c69e61' : 'a77440', (a) => [0.077 * sin(a), 0.077 * cos(a), 0.309], 0.0078, 30)
      for (let i = 0; i < 6; i++)
        g.rivet(0.101 * sin((i * tau) / 6), 0.101 * cos((i * tau) / 6), leaf ? 0.219 : 0.295, 0.0065)
    })
    g.surface(M.steel, () => shell(0.309, 0.321, 0.071, 0.061, '665e54'))
    g.surface(M.blackened, () => shell(0.319, 0.324, 0.054, 0.051, '100f0d'))
    g.surface(M.glow, () => {
      const patina = leaf ? '689168' : '975634'
      g.loop(patina, (a) => [0.064 * sin(a), 0.064 * cos(a), 0.32], 0.0032, 30, 4)
      shell(0.3239, 0.3242, 0.044, 0.043, patina, 20)
    })
    g.surface(M.brass, () => {
      for (let i = -1; i <= 1; i++)
        g.rod('896b42', [-0.044, 0.019 * i, 0.325], [0.044, 0.019 * i, 0.325], 0.0021, 0.0021, 5)
    })
    // Flexible lip on the existing face. Its own vertex group pivots down
    // while the torso leans, keeping the open ring flush with the glass.
    g.bone = 8.5
    g.surface(M.rubber, () => {
      g.grid(
        48,
        16,
        (u, v) => {
          const a = tau * u
          const r =
            0.083 +
            0.018 * v +
            0.017 * sin(pi * v) +
            0.0021 * sin(v * 23) +
            0.002 * cos(19 * a + v * 2) * sin(v * pi)
          return [r * cos(a), r * sin(a), facePivot + lipReach * v]
        },
        (_u, v) => (v > 0.87 ? '664635' : leaf ? '50582c' : '624333'),
        1,
        true,
      )
      g.loop(
        leaf ? '798345' : 'ad7751',
        (a) => [0.101 * cos(a), 0.101 * sin(a), facePivot + lipReach],
        0.011,
        48,
        10,
      )
    })
    g.bone = B.spine
  })
}
