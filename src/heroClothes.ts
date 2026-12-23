import { type P, pi, tau, cos, sin, tone, clamp, sub, add, mul, unit, cross } from './geo'
import { type Ring, side } from './actorForm'
import { heroRig } from './heroSkeleton'
import {
  HeroModel,
  material as M,
  joint as B,
  shade as C,
  marker420,
  curve,
  mix,
  power,
  profile,
  sample,
  lerp,
} from './heroModel'

function sneaker(g: HeroModel, s: number) {
  const leaf = g.leaf,
    leather = leaf ? '332f2c' : '493b30',
    under = leaf ? '252122' : '342920',
    trim = leaf ? 'd3c4a9' : 'c6ab7f'
  g.bone = s * B.boot
  g.at(s * 0.206, 0, 0, s * (leaf ? 0.853 : 0.971), () => {
    const sole: Ring[] = [
      [0.004, 0.098, 0.218, 0.057],
      [0.012, 0.113, 0.237, 0.061],
      [0.022, 0.117, 0.24, 0.062],
      [0.056, 0.119, 0.242, 0.062],
      [0.062, 0.117, 0.24, 0.061],
      [0.075, 0.114, 0.236, 0.062],
    ]
    g.surface(M.rubber, () => {
      g.form((j) => [C.rubber, '6d5f4b', trim, trim, under, trim][j], sole, 26, 0.76)
      g.line(
        under,
        (t) => [0.119 * power(sin(t * tau), 0.76), 0.057, 0.062 + 0.242 * power(cos(t * tau), 0.76)],
        0.0026,
        38,
        5,
      )
      for (let i = 0; i < 13; i++) {
        const z = -0.11 + i * 0.027,
          w = 0.069 + 0.031 * sin((pi * i) / 12)
        g.rod('37312b', [-w, 0.007, z], [w, 0.007, z + 0.008], 0.005, 0.005, 4, false)
      }
    })
    const upper: Ring[] = [
      [0.065, 0.114, 0.233, 0.061],
      [0.079, 0.115, 0.234, 0.061],
      [0.103, 0.112, 0.223, 0.057],
      [0.121, 0.108, 0.188, 0.021],
      [0.144, 0.102, 0.164, 0.002],
      [0.171, 0.096, 0.142, -0.021],
      [0.21, 0.095, 0.124, -0.026],
      [0.237, 0.093, 0.113, -0.027],
      [0.251, 0.083, 0.101, -0.024],
    ]
    const e = 0.786
    g.surface(M.suede, () => {
      g.form((j) => (j === 0 ? tone(under, 0.67) : j === 8 ? C.ink : leather), upper, 29, e)
      g.form(
        under,
        [
          [0.207, 0.096, 0.122, -0.026],
          [0.229, 0.099, 0.12, -0.027],
          [0.242, 0.097, 0.117, -0.025],
          [0.258, 0.091, 0.101, -0.021],
          [0.255, 0.078, 0.086, -0.019],
        ],
        24,
        0.86,
      )
    })
    // Evaluate the shoe last at a position on the upper. Panel outlines and
    // thread sit directly on the leather even around the toe and instep.
    const last = (y: number) => {
      let j = 1
      while (j < upper.length - 1 && upper[j][0] < y) j++
      const lo = upper[j - 1],
        hi = upper[j],
        a = clamp((y - lo[0]) / (hi[0] - lo[0]))
      return [mix(lo[1], hi[1], a), mix(lo[2], hi[2], a), mix(lo[3]!, hi[3]!, a)]
    }
    const point = (k: number, z: number, y: number, d = 0.002): P => {
      const [w, r, f] = last(y)
      return [k * (w * (1 - clamp(Math.abs((z - f) / r)) ** (2 / e)) ** (e / 2) + d), y, z]
    }
    const back = (a: number, y: number, d = 0.0017): P => {
      const [w, r, f] = last(y)
      return [(w + d) * power(sin(a), e), y, f + (r + d) * power(cos(a), e)]
    }
    for (let k of side) {
      g.surface(M.leather, () => {
        const eyestay = (t: number, u: number) =>
          point(k, 0.183 - 0.12 * t + 0.011 * u, 0.106 + 0.096 * t + 0.013 * u, 0.0037)
        g.grid(9, 1, eyestay, tone(leather, 1.19), k)
        const band = (t: number, u: number) =>
          point(
            k,
            -0.139 + 0.279 * t,
            0.116 + 0.015 * sin((t - 0.433) * tau) - 0.043 * (1 - t) ** 3 + 0.015 * u,
            0.0036,
          )
        if (leaf) g.grid(17, 1, band, 'c4b8a5', -k)
        else g.line('7c664e', (t) => band(t, 0.6), 0.0025, 14, 5)
        g.stitches(tone(trim, 0.79), (t) => point(k, 0.182 - 0.12 * t, 0.102 + 0.094 * t, 0.0043), 9, 0.0019)
        g.line(tone(under, 0.69), (t) => point(k, -0.072 + 0.035 * t, 0.067 + 0.136 * t), 0.0028, 10)
        g.stitches(tone(trim, 0.744), (t) => point(k, -0.067 + 0.034 * t, 0.067 + 0.134 * t, 0.0038), 9, 0.0018)
      })
    }
    for (let i = 0; i < 5; i++) {
      const y = 0.126 + 0.0185 * i,
        z = 0.201 - 0.027 * i
      for (let k of side) {
        const tip = [k * 0.064, y, z - 0.025] as P
        g.surface(M.steel, () =>
          g.loop(
            '8d785c',
            (a) => [tip[0] + sin(a) * 0.0081, y + 0.0062 * cos(a), tip[2] - 0.007 * cos(a)],
            0.0028,
            9,
            4,
          ),
        )
      }
      const c = leaf ? 'dacdb4' : 'ab9170'
      g.surface(M.rope, () =>
        g.line(
          c,
          (t) => [0.133 * (t - 0.5), y + 0.008 * sin(pi * t), z - 0.025 + 0.037 * sin(pi * t)],
          0.0052,
          11,
          6,
        ),
      )
    }
    g.surface(M.rope, () => {
      for (let k of side) {
        g.line(
          trim,
          (t) =>
            curve(
              [0, 0.222, 0.086],
              [k * 0.014, 0.255, 0.086],
              [k * 0.1, 0.237, 0.073],
              [k * 0.019, 0.221, 0.093],
              t,
            ),
          0.0042,
          11,
        )
        g.line(
          trim,
          (t) =>
            curve(
              [0, 0.221, 0.087],
              [k * 0.044, 0.243, 0.124],
              [k * 0.088, 0.142, 0.152],
              [k * 0.11, 0.137, 0.118],
              t,
            ),
          0.0037,
          11,
        )
      }
    })
    g.surface(M.leather, () => {
      g.grid(7, 7, (u, v) => back(pi + (u - 0.5) * 0.417, 0.062 + 0.17 * v, 0.003), under)
      g.line(tone(trim, 0.67), (t) => back(pi, t * 0.154 + 0.069, 0.0053), 0.0022, 9)
      g.grid(
        14,
        6,
        (u, v) => back(pi + (u - 0.5) * 1.99, 0.062 + (0.074 - 0.019 * (u - 0.5) ** 2) * v, 0.0023),
        tone(leather, 1.24),
      )
      g.stitches(trim, (t) => back(pi + (t - 0.5) * 1.984, 0.129 - 0.019 * (t - 0.5) ** 2, 0.0042), 17, 0.00166)
      g.line(under, (t) => back(pi + (t - 0.5) * 1.99, 0.136 - 0.019 * (t - 0.5) ** 2, 0.003), 0.003, 16)
    })
    for (const k of side) g.stitches(trim, (t) => back(pi + k * 0.133, 0.071 + 0.151 * t, 0.005), 10, 0.00145)
    g.at(0, 0.034, -0.179, pi, () => {
      g.tab('614533', 0, 0, 0, 0.052, 0.019, 0.005)
      g.box('a89575', 0, 0.001, 0.004, 0.034, 0.003, 0.001)
    })
  })
}

function garment(g: HeroModel, s: number) {
  const leaf = g.leaf,
    hip = heroRig(leaf)[0]
  const colour = leaf ? '313237' : '43372d',
    rim = leaf ? '8a7660' : '785e47'
  const radius = leaf
    ? [0.103, 0.109, 0.105, 0.094, 0.09, 0.093, 0.084, 0.079]
    : [0.078, 0.086, 0.079, 0.069, 0.073, 0.071, 0.063, 0.061]
  const point = (u: number, t: number, d = 0): P => {
    const a = tau * u,
      y = mix(hip + 0.026, 0.191, t)
    const x = profile([leaf ? 0.114 : 0.121, 0.149, 0.174, 0.196, 0.208, 0.212], t)
    const base = profile(radius, t)
    const flex = sin(2 * a + 0.173 * t) * 1.31 + sin(a + 1.6 * t + s) * 1.266
    const wrinkle = sin(41.8 * t + flex) + 0.559 * cos(68.16 * t + 4.31 * a + 0.264 * sin(t * 34))
    const kneeFold = 0.349 + 0.552 * Math.exp(-((t - 0.55) ** 2) / 0.022) + 0.453 * t ** 5
    const r = base + 0.0073 * kneeFold * wrinkle + 0.0026 * cos(4 * a + 5.73 * t) + d
    return [s * x + r * sin(a), y + 0.0041 * sin(2 * a + 24.1 * t), cos(a) * (r + 0.005) - 0.004 * sin(t * pi)]
  }
  g.bone = s * B.thigh
  g.surface(M.denim, () => {
    g.grid(
      21,
      41,
      point,
      (u, t) => {
        const patina = 0.038 * sin(t * 40 + u * 5) + 0.058 * cos(t * 25 + sin(u * 19))
        return tone(colour, 0.852 + patina + 0.155 * sin(pi * t) ** 0.52)
      },
      -1,
      true,
    )
    const edge = s > 0 ? 0.251 : 0.749
    g.line(tone(colour, 0.573), (t) => point(edge, t, 0.001), 0.0032, 41, 5)
    for (let j of side) g.stitches(rim, (t) => point(edge + j * 0.015, t, 0.0023), 36, 0.00153)
  })
  g.bone = s * B.shin
  const x = s * 0.209,
    h = leaf ? 0.288 : 0.276
  g.surface(leaf ? M.washed : M.leather, () => {
    const r = leaf ? 0.105 : 0.087,
      d = r + 0.004
    g.form(
      (j) => (j === 0 || j === 4 ? '3c3431' : leaf ? '8c867e' : '645345'),
      [
        [h - 0.04, r - 0.014, d - 0.016, 0, x],
        [h - 0.034, r, d, 0, x],
        [h + 0.014, r - 0.006, d - 0.005, 0, x],
        [h + 0.024, r - 0.002, d, 0, x],
        [h + 0.031, r - 0.009, d - 0.012, 0, x],
      ],
      20,
    )
    g.loop(leaf ? '56504b' : '382c23', (a) => [x + r * sin(a), h - 0.025, d * cos(a)], 0.0046, 21)
    g.stitches(
      leaf ? 'b8aa91' : '9d8259',
      (a) => [x + r * sin(a * tau), h + 0.012, d * cos(a * tau)],
      29,
      0.00125,
    )
  })
}

function jeans(g: HeroModel) {
  const leaf = g.leaf
  g.bone = B.spine
  const w = leaf ? 0.223 : 0.193,
    h = leaf ? 0.693 : 0.744
  g.surface(M.denim, () => {
    g.form(
      leaf ? '272628' : '362a23',
      [
        [h, 0.118, 0.074],
        [h + 0.052, w * 0.892, 0.109],
        [0.827, w, 0.129],
        [0.885, w, 0.131],
        [0.93, w * 0.916, 0.112],
      ],
      22,
      0.778,
    )
  })
  for (const s of side) {
    garment(g, s)
    sneaker(g, s)
  }
  g.bone = B.spine
  if (leaf) {
    for (const s of side) {
      g.at(s * 0.112, 0.749, -0.116, pi - s * 0.269, () => {
        const patch = (u: number, t: number): P => [
          (u - 0.5) * 0.145,
          0.097 - 0.148 * t + 0.023 * t * Math.abs(2 * u - 1),
          0.015 + 0.004 * sin(pi * t),
        ]
        g.surface(M.denim, () => g.grid(6, 8, patch, '333031', -1))
        for (let v of [0.023, 0.977]) g.stitches('8d7355', (t) => patch(v, t), 10, 0.00165)
        for (let t of [0.036, 0.127, 0.953]) g.stitches('9c7658', (u) => patch(u, t), 11, 0.00172)
        g.rivet(0.061, 0.084, 0.013, 0.0057)
      })
    }
    g.stitches('655543', (t) => [0.008, 0.696 + 0.143 * t, -0.101 - 0.037 * sin(t * pi * 0.65)], 10)
  }
}

function utilityBelt(g: HeroModel) {
  g.bone = B.spine
  g.surface(M.leather, () => {
    g.form(
      '302721',
      [
        [0.83, 0.21, 0.122],
        [0.846, 0.23, 0.147],
        [0.928, 0.224, 0.143],
        [0.949, 0.206, 0.125],
      ],
      26,
      0.82,
    )
    for (let y of [0.846, 0.929]) {
      g.trim('43342b', y, 0.23, 0.145, 0.004, 27)
      g.stitches(C.thread, (t) => [0.23 * sin(t * tau), y + 0.008, 0.147 * cos(t * tau)], 43, 0.0016)
    }
  })
  // Brass buckle, rolled outer edge, inset face and cast lettering.
  g.at(0, 0.891, -0.154, pi, () => {
    g.surface(M.leather, () => g.tab('392c22', 0, 0, 0, 0.232, 0.128, 0.029))
    g.surface(M.buckle, () => {
      g.tab('b07836', 0, 0, 0.018, 0.193, 0.103, 0.015, 0.41, 20)
      g.outline('d3a15e', 0, 0, 0.027, 0.093, 0.05, 0.0051, 0.39)
      g.tab('95622c', 0, 0, 0.029, 0.17, 0.078, 0.006, 0.46)
      marker420(g, 0.032, 0.066, 0.028, '23180e')
      marker420(g, 0.038, 0.064, 0.027, 'f3bf66')
      for (let s of side) g.rivet(0.08 * s, 0, 0.031, 0.0047)
    })
  })
  for (const s of side) {
    for (let p = 0; p < 2; p++) {
      const a = pi - s * (p ? 1.515 : 0.851)
      g.at(0.225 * sin(a), p ? 0.871 : 0.879, 0.156 * cos(a), a, () => {
        g.surface(M.leather, () => {
          g.tab('241f1d', 0, 0, 0, 0.112, 0.161, 0.072, 0.46)
          g.outline('544335', 0, 0, 0.034, 0.05, 0.072, 0.0027, 0.476)
          g.tab('48392c', 0, 0.043, 0.039, 0.106, 0.085, 0.023, 0.55)
          g.line('675445', (u) => [(u - 0.5) * 0.095, 0.019 - 0.018 * sin(pi * u), 0.052], 0.0026, 10)
          g.stitches('876e51', (u) => [(u - 0.5) * 0.096, 0.027 - 0.018 * sin(pi * u), 0.052], 9, 0.00155)
        })
        g.rivet(0, 0.027, 0.054, 0.011)
      })
    }
    g.at(s * 0.138, 0.897, 0.127, s * 0.474, () => {
      g.surface(M.leather, () => g.tab('4e3a2f', 0, 0, 0, 0.055, 0.123, 0.032))
      g.rivet(0, 0.023, 0.019, 0.009)
    })
  }
  g.surface(M.buckle, () => {
    g.tab('705037', 0, 0.889, 0.159, 0.113, 0.071, 0.032)
    g.outline('c49560', 0, 0.889, 0.176, 0.052, 0.033, 0.004)
    for (let j = -1; j <= 1; j++)
      g.rod(
        'dba659',
        [0, 0.873, 0.178],
        [sin(0.706 * j) * 0.039, 0.873 + cos(0.706 * j) * 0.039, 0.179],
        0.0042,
        0.00067,
        5,
        false,
      )
  })
  // Suspended wallet chain with alternating links and a keeper.
  g.bone = B.chain
  g.surface(M.steel, () => {
    const link = (t: number) =>
      curve([0.118, 0.818, -0.166], [0.151, 0.561, -0.188], [0.28, 0.593, -0.159], [0.239, 0.813, -0.061], t)
    const path = sample(64, link),
      arc = [0]
    for (let i = 1; i < path.length; i++) arc.push(arc[i - 1] + Math.hypot(...sub(path[i], path[i - 1])))
    let segment = 1
    const count = 22
    for (let j = 0; j < count; j++) {
      const distance = (arc[64] * j) / (count - 1)
      while (segment < 64 && arc[segment] < distance) segment++
      const a = path[segment - 1],
        b = path[segment],
        u = (distance - arc[segment - 1]) / (arc[segment] - arc[segment - 1])
      const p = lerp(a, b, u),
        tangent = unit(sub(b, a))
      const radial = unit(cross(tangent, [0, 0, 1])),
        normal = cross(radial, tangent)
      const phase = j % 2 ? 1.121 : -0.214
      const side = add(mul(radial, cos(phase)), mul(normal, sin(phase)))
      g.loop(
        j % 2 ? 'a08e77' : 'b6a78e',
        (angle) => add(p, add(mul(tangent, 0.015 * cos(angle)), mul(side, 0.0095 * sin(angle)))),
        0.0028,
        10,
        4,
      )
    }
    g.loop('c3b9a2', (a) => [0.118 + 0.02 * sin(a), 0.821 + 0.02 * cos(a), -0.166], 0.0042, 15)
  })
  g.bone = B.spine
}
export function lowerBody(g: HeroModel) {
  jeans(g)
  if (g.leaf) utilityBelt(g)
}
