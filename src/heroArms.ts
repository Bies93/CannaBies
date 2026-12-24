import { type P, unit, cross, sub, add, mul, sin, cos, tone, pi, tau } from './geo'
import { side, type Ring } from './actorForm'
import { HeroModel, material as M, joint as B, shade as C, lerp, mix, profile, power, curve } from './heroModel'
import { armJoints } from './heroSkeleton'

function sleeve(g: HeroModel, s: number, a: P, b: P, fore: boolean) {
  const leaf = g.leaf,
    axis = unit(sub(b, a)),
    across = unit(cross([0, 0, 1], axis)),
    forward = unit(cross(axis, across))
  const colour = leaf ? '4d5323' : '3c3028'
  const radii = leaf
    ? fore
      ? [0.038, 0.039, 0.037, 0.036, 0.034, 0.033]
      : [0.059, 0.047, 0.044, 0.042, 0.041, 0.039]
    : fore
      ? [0.059, 0.064, 0.066, 0.059, 0.054, 0.052]
      : [0.062, 0.062, 0.059, 0.056, 0.055, 0.057]
  const vtx = (u: number, t: number, d = 0): P => {
    const angle = u * tau
    const wrinkle = sin(29 * t + sin(2 * angle) * 1.734 + 0.7 * cos(2 * t + angle)) * 0.004
    const height = profile(radii, t) + d + (leaf ? 0.00195 * sin(6 * angle + 1.6 * t) : wrinkle)
    const p = lerp(a, b, t)
    if (!leaf) {
      p[0] += s * (fore ? 0.016 : 0.007) * sin(pi * t)
      p[2] += (fore ? 0.008 : -0.014) * sin(pi * t)
    }
    return add(p, add(mul(across, height * cos(angle)), mul(forward, height * sin(angle))))
  }
  g.surface(leaf ? M.bark : M.leather, () => {
    g.grid(
      17,
      14,
      vtx,
      (u, t) => tone(colour, 0.926 + 0.1 * sin(t * pi) + 0.052 * sin(u * 7 * tau + 0.4 * t)),
      1,
      true,
    )
    if (leaf) {
      for (let i = 0; i < 6; i++)
        g.line(i % 2 ? '494b20' : '63602c', (t) => vtx((i + 0.136 * t) / 6, t, 0.0006), 0.0019, 12, 4)
    } else {
      for (let a of [0.283, 0.719]) {
        g.line('2c241d', (t) => vtx(a, t, 0.001), 0.0034, 12, 5)
        g.stitches('72593e', (t) => vtx(a + 0.012, t, 0.002), 16, 0.00135)
      }
      if (fore) {
        g.rod('372e29', lerp(a, b, 0.071), lerp(a, b, 0.147), 0.066, 0.068, 17)
        g.rod('291f1a', lerp(a, b, 0.819), lerp(a, b, 0.849), 0.065, 0.066, 17)
        g.rod('443832', lerp(a, b, 0.846), lerp(a, b, 0.897), 0.067, 0.061, 17)
      }
    }
  })
}

export function palm(g: HeroModel, s: number) {
  const leaf = g.leaf
  const dark = leaf ? '252425' : '382d25',
    pad = leaf ? '302b28' : '422f23'
  g.bone = s * B.hand
  g.surface(M.leather, () => {
    const shape: Ring[] = [
      [-0.186, 0.071, 0.036, 0.009],
      [-0.17, 0.091, 0.049, 0.004],
      [-0.136, 0.098, 0.061],
      [-0.092, 0.097, 0.06, -0.003],
      [-0.063, 0.09, 0.059, -0.002],
      [-0.021, 0.078, 0.052],
      [0.023, 0.074, 0.054],
    ]
    g.form((j) => (j === 0 ? tone(dark, 0.58) : dark), shape, 27, 0.784)
    // Follow the curved back of the hand. Keeping these seams flush with
    // the mesh matters in first person, particularly at oblique angles.
    const back = (x: number, y: number, d = 0.0006): P => {
      let j = 1
      while (j < shape.length - 1 && shape[j][0] < y) j++
      const a = shape[j - 1],
        b = shape[j],
        q = (y - a[0]) / (b[0] - a[0])
      const w = mix(a[1], b[1], q),
        r = mix(a[2], b[2], q),
        z = mix(a[3] || 0, b[3] || 0, q)
      return [x, y, r * (1 - Math.min(1, Math.abs(x / w)) ** (2 / 0.784)) ** (0.784 / 2) - z + d]
    }
    // Reinforced palm, then the wrap-around elastic cuff.
    g.surface(M.suede, () => g.patch(pad, -s * 0.012, -0.109, 0.054, 0.066, 0.049, 0.011, 0.002, 0.769, 13))
    g.surface(M.lining, () => g.ring('211c19', 0, 0.085, 0.064, 0.08, 18))
    g.surface(M.suede, () =>
      g.form(
        (j) => (j === 0 || j === 3 ? tone(pad, 0.62) : pad),
        [
          [-0.032, 0.081, 0.064],
          [-0.023, 0.09, 0.069],
          [0.026, 0.089, 0.071],
          [0.035, 0.081, 0.061],
        ],
        19,
        0.734,
      ),
    )
    for (let h of [-0.023, 0.025])
      g.loop('2b201c', (t) => [0.089 * power(sin(t), 0.745), h, 0.069 * power(cos(t), 0.739)], 0.00327, 23, 5)
    g.stitches(
      'b9996c',
      (t) => [0.09 * power(sin(t * tau), 0.738), 0.013, 0.071 * power(cos(t * tau), 0.735)],
      32,
      0.00119,
    )
    // Finger gussets and a worn patch on the back of the hand.
    g.at(0, 0, 0, pi, () => {
      g.surface(M.lining, () => {
        g.panel('251f1e', 0, -0.091, 0.058, 0.118, 0.074, 0.0032)
        g.tab('28211e', s * 0.017, 0.001, 0.071, 0.103, 0.039, 0.011, 0.34, 13)
      })
      g.surface(M.brass, () => g.outline('967044', 0, -0.089, 0.066, 0.052, 0.03, 0.00145, 0.3))
      g.rivet(-s * 0.018, 0.002, 0.079, 0.0084)
      // Sculpted pads share the curvature of the metacarpals. They stop
      // above the finger hinges, so a closed fist keeps a clean silhouette.
      g.surface(M.suede, () => {
        for (let j = 0; j < 4; j++) {
          const x = (j - 1.5) * 0.045
          g.grid(
            5,
            5,
            (u, t) => {
              const dome = sin(pi * u) * sin(pi * t)
              const width = 0.016 + 0.004 * sin(pi * t)
              return back(x + (u * 2 - 1) * width, -0.174 + t * 0.04, 0.0007 + 0.007 * dome)
            },
            (u, t) => tone(pad, 0.7 + 0.63 * sin(pi * u) * sin(pi * t)),
          )
        }
      })
      for (let j = -1; j <= 1; j++) {
        const x = j * 0.045
        g.line('201e1c', (t) => back(x * (1 + 0.035 * t), -0.132 - 0.043 * t), 0.00218, 9, 5)
      }
      for (const k of side) g.stitches(C.thread, (t) => back(k * 0.071, -0.131 + 0.08 * t), 9, 0.00141)
      // Four garnets and a leaf-shaped seal let the player read both
      // cooldowns on the gloves, including in first person with no HUD.
      for (let j = 0; j < 4; j++) {
        const x = (j - 1.5) * 0.021
        g.surface(M.brass, () => g.ball('ab7f45', x, -0.064, 0.068, 0.011, 0.011, 0.005, 7, 5))
        g.surface(M.garnet + j, () => g.ball('ac1929', x, -0.064, 0.073, 0.0082, 0.0082, 0.0052, 6, 5))
      }
      g.surface(M.seal, () => {
        for (let j = 0; j < 3; j++) {
          const a = 0.601 * (j - 1)
          g.rod(
            'd99a50',
            [0, -0.116, 0.071],
            [sin(a) * 0.044, -0.116 + cos(a) * 0.039, 0.071],
            0.006,
            0.001,
            6,
            false,
          )
        }
      })
      // A stamped manufacturer's mark on the wrist plate.
      for (let j = 0; j < 3; j++) {
        const a = 0.601 * (j - 1)
        g.rod(
          '867157',
          [0, -0.106, 0.068],
          [sin(a) * 0.033, -0.106 + cos(a) * (0.036 - (j % 2) * 0.002), 0.068],
          0.0042,
          0.0004,
          5,
          false,
        )
      }
    })
    for (const k of side) {
      g.line('5a4939', (t) => [k * (0.079 + 0.014 * sin(t * pi)), -0.04 - 0.109 * t, -0.029], 0.0025, 10, 5)
      g.line('28221e', (t) => [k * (0.077 + 0.013 * sin(t * pi)), -0.04 - 0.114 * t, -0.033], 0.0022, 10, 5)
    }
  })
  // Articulated thumb with a curved thenar pad and tapered last joint.
  g.bone = s * B.thumb
  const thumb = thumbJoints(s)
  if (leaf) {
    thumb[3][0] -= s * 0.006
    thumb[4][0] -= s * 0.009
    thumb[4][1] -= 0.027
  }
  g.surface(M.leather, () => {
    g.tube(
      dark,
      thumb.slice(0, leaf ? 3 : 5),
      leaf ? [0.038, 0.043, 0.039] : [0.039, 0.042, 0.037, 0.033, 0.027],
      11,
    )
    g.surface(M.suede, () => g.ball(pad, ...thumb[1], 0.039, 0.043, 0.037, 12, 7))
    g.line(
      '52463a',
      (t) =>
        curve(
          [-s * 0.059, -0.052, 0.016],
          [-s * 0.087, -0.085, 0.002],
          [-s * 0.142, -0.124, 0.016],
          [-s * 0.132, -0.144, 0.017],
          t,
        ),
      0.0025,
      12,
    )
    g.rod(C.ink, lerp(thumb[1], thumb[2], 0.823), thumb[2], 0.041, 0.039, 12)
  })
  g.surface(leaf ? M.bark : M.leather, () => {
    if (leaf) g.tube('555127', thumb.slice(2), [0.031, 0.03, 0.024], 10)
    g.ball(leaf ? '565224' : pad, ...thumb[4], 0.026, 0.029, 0.026, 10, 6)
  })
}
function thumbJoints(s: number): P[] {
  return [
    [-s * 0.052, -0.068, 0.011],
    [-s * 0.089, -0.096, 0.027],
    [-s * 0.127, -0.129, 0.049],
    [-s * 0.143, -0.164, 0.069],
    [-s * 0.139, -0.195, 0.089],
  ]
}

export function fingers(g: HeroModel, s: number) {
  const leaf = g.leaf
  const colour = leaf ? '525328' : '382b24'
  for (let i = 0; i < 4; i++) {
    g.bone = s * (B.index + i)
    const x = (i - 1.5) * 0.045 * s,
      length = [0.137, 0.151, 0.142, 0.112][i] * (leaf ? 1.082 : 1),
      d = [0.024, 0.025, 0.024, 0.021][i]
    const joint = (v: number, z: number, tilt: number): P => [
      x * (1 + 0.144 * v) - s * tilt,
      -0.147 - v * length,
      0.006 + z * (0.862 + 0.111 * i),
    ]
    const knuckle = [
      joint(-0.097, -0.003, 0),
      joint(0.104, -0.002, 0),
      joint(0.278, 0.001, 0),
      joint(0.394, 0.003, 0),
    ]
    const digits = [
      joint(0.257, 0.002, 0),
      joint(0.449, 0.006, 0),
      joint(0.611, 0.012, 0.002),
      joint(0.778, 0.027, 0.008),
      joint(0.899, 0.045, 0.014),
      joint(0.923, 0.065, 0.022),
      joint(0.931, 0.073, 0.024),
    ]
    g.surface(M.leather, () => {
      g.tube('322a25', knuckle, [d * 1.061, d * 1.126, d * 1.133, d * 1.076], 10)
      g.rod('211e1a', knuckle[2], knuckle[3], d * 1.183, d * 1.146, 11)
      g.surface(M.brass, () =>
        g.rod('735235', lerp(knuckle[2], knuckle[3], 0.816), knuckle[3], d * 1.154, d * 1.177, 11),
      )
    })
    g.surface(leaf ? M.bark : M.leather, () => {
      g.tube(colour, digits, [d, d * 0.99, d * 0.967, d * 0.918, d * 0.87, d * 0.808, d * 0.621], 10)
      g.ball(colour, ...digits[2], d * 0.99, d * 1.013, d * 0.984, 9, 5)
      g.ball(colour, ...digits[5], d * 0.809, d * 0.832, d * 0.804, 9, 5)
      const nail = lerp(digits[4], digits[5], 0.15)
      g.ball(
        leaf ? '64612d' : '44372d',
        nail[0],
        nail[1] - 0.014,
        nail[2] - 0.004,
        d * 0.66,
        0.006,
        d * 0.59,
        8,
        4,
      )
      g.rod(
        leaf ? '41411f' : '2b211b',
        lerp(digits[1], digits[2], 0.37),
        lerp(digits[1], digits[2], 0.514),
        d,
        d,
        9,
        false,
      )
      if (leaf) {
        const joint = digits[2]
        g.rod('676729', lerp(digits[1], digits[2], 0.729), joint, d * 1.036, d * 1.021, 10, false)
      }
    })
  }
}

export function arms(g: HeroModel) {
  for (const s of side) {
    const { shoulder, elbow, wrist } = armJoints(g.leaf, s)
    g.bone = s * B.arm
    sleeve(g, s, shoulder, elbow, false)
    g.bone = s * B.fore
    sleeve(g, s, elbow, wrist, true)
    g.surface(g.leaf ? M.bark : M.leather, () => {
      const r = g.leaf ? 0.048 : 0.061
      g.ball(g.leaf ? '41461d' : '3f3125', ...elbow, r, r, r, 15, 8)
    })
    if (g.leaf) {
      g.at(...elbow, pi, () => {
        g.surface(M.brass, () => {
          g.rod('533f25', [0, 0, 0.028], [0, 0, 0.049], 0.032, 0.029, 16)
          g.rivet(0, 0, 0.052, 0.021)
        })
      })
    }
    const first = g.pos.length
    g.at(...wrist, s * 0.071, () => {
      palm(g, s)
      fingers(g, s)
    })
    for (let j = first; j < g.pos.length; j += 3) {
      const reach = Math.max(0, wrist[1] - g.pos[j + 1] - 0.041)
      g.pos[j + 1] -= (g.leaf ? (s > 0 ? 0.298 : 0.14) : 0.415) * reach
      g.pos[j] += s * 0.095 * reach
      if (!g.leaf) g.pos[j] += 0.083 * (g.pos[j] - wrist[0])
    }
  }
  g.bone = B.spine
}
