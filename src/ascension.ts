import { HeroModel, material as M, joint as B, lerp } from './heroModel'
import { armJoints } from './heroSkeleton'
import { add, sub, mul, unit, cross, sin, cos, tau, type P } from './geo'

// Articulated pieces live in the original bind space. Each tier appends
// indices and shares the rig, shadows and draw with the basic costume.
function spine(g: HeroModel, a: P, b: P, w: number, side: number) {
  const c = lerp(a, b, 0.38)
  c[0] += w * 0.61 * side
  c[2] -= w * 0.76
  const path: P[] = [],
    r: number[] = []
  for (let i = 0; i < 9; i++) {
    const t = i / 8
    path.push(lerp(lerp(a, c, t), lerp(c, b, t), t))
    r.push((0.001 + w * (1 - t) ** 1.39) * (1 + 0.086 * cos(t * 25)))
  }
  g.surface(g.leaf ? M.bark : M.blackened, () => g.tube(g.leaf ? '375028' : '3c2c32', path, r, 9))
  g.surface(M.brass, () =>
    g.tube(
      'd2984b',
      path.slice(0, 2),
      r.slice(0, 2).map((x) => x * 1.065),
      9,
    ),
  )
  g.surface(14, () =>
    g.tube(
      g.towel ? '5af4fc' : g.leaf ? '68e699' : 'ff8325',
      path.slice(5),
      r.slice(5).map((x) => x * 1.03),
      8,
    ),
  )
}

function band(g: HeroModel, a: P, b: P, t: number, r: number, w: number) {
  const axis = unit(sub(b, a)),
    u = unit(cross([0, 0, 1], axis)),
    v = unit(cross(axis, u))
  const at = (f: number, d: number, e = 0) =>
    add(lerp(a, b, d), add(mul(u, (r + e) * cos(f * tau)), mul(v, (r + e) * sin(f * tau))))
  const shell = (f: number, d: number) =>
    at(f, t + (d - 0.5) * w + 0.015 * cos(f * tau * 2), 0.005 * sin(Math.PI * d))
  g.surface(M.blackened, () => g.grid(18, 4, shell, g.leaf ? '243531' : '312936', 1, true))
  for (const edge of [0, 1]) g.surface(M.brass, () => g.line('c89150', (u) => shell(u, edge), 0.0042, 18))
  for (let i = 0; i < 8; i++) {
    const p = shell(i / 8, 0.49)
    g.surface(i % 2 ? M.brass : M.glow, () =>
      g.ball(
        i % 2 ? 'f0be74' : g.towel ? '38ddff' : g.leaf ? '51e381' : 'ff780c',
        ...p,
        0.008,
        0.008,
        0.008,
        7,
        5,
      ),
    )
  }
}
export function armory(g: HeroModel) {
  const sizes: number[] = []
  for (let stage = 0; stage < 5; stage++) {
    for (const s of [-1, 1]) {
      const { wrist, shoulder, elbow } = armJoints(g.leaf, s, g.towel)
      if (!stage) {
        g.bone = s * B.arm
        band(g, shoulder, elbow, 0.72, g.leaf ? 0.05 : 0.07, 0.13)
      } else if (stage === 1) {
        g.bone = s * B.fore
        band(g, elbow, wrist, 0.32, g.leaf ? 0.057 : 0.077, 0.37)
        for (let j = 0; j < 3; j++) {
          const a = lerp(elbow, wrist, 0.17 + j * 0.124)
          a[0] += s * 0.044
          spine(g, a, add(a, [s * (0.164 - 0.026 * j), 0.162 - 0.024 * j, -0.047]), 0.038, s)
        }
      } else if (stage === 2) {
        g.bone = s * B.arm
        for (let i = 0; i < 3; i++) {
          const p = lerp(shoulder, elbow, 0.07 + 0.169 * i)
          const r = 0.161 - 0.02 * i
          g.surface(M.blackened, () =>
            g.ball(g.leaf ? '223731' : '302733', ...p, r, r * 0.79, r * 0.93, 19, 10),
          )
          g.surface(M.brass, () =>
            g.line(
              'cd9555',
              (t) => [p[0] + r * cos(t * tau), p[1] - 0.013, p[2] + r * 0.93 * sin(t * tau)],
              0.009,
              22,
            ),
          )
          for (const z of [-1, 1]) {
            g.surface(M.brass, () =>
              g.ball('ca9459', p[0], p[1] + 0.014, p[2] + z * 0.912 * r, 0.043, 0.046, 0.017, 12, 6),
            )
            g.surface(M.glow, () =>
              g.ball(
                g.towel ? '56adfc' : g.leaf ? '7bcd46' : 'ff9733',
                p[0],
                p[1] + 0.014,
                p[2] + z * 0.984 * r,
                0.027,
                0.033,
                0.014,
                10,
                6,
              ),
            )
          }
        }
      } else if (stage === 3) {
        g.bone = s * B.arm
        for (let i = 0; i < 3; i++) {
          const a = lerp(shoulder, elbow, 0.054 + 0.19 * i)
          spine(
            g,
            a,
            add(a, [s * (0.153 + 0.081 * i), 0.443 - 0.087 * i, -0.118 + 0.064 * i]),
            0.087 - i * 0.009,
            s,
          )
        }
        g.bone = s * B.shin
        band(g, [s * 0.206, 0.488, 0], [s * 0.206, 0.195, 0], 0.367, 0.123, 0.36)
      } else {
        g.bone = B.spine
        for (let j = 0; j < 4; j++) {
          const a: P = [s * (g.leaf ? 0.164 : 0.21), 0.89 + 0.081 * j, -(g.leaf ? 0.058 : 0.104)]
          spine(g, a, add(a, [s * (0.28 - 0.024 * j), 0.018 + 0.099 * j, -0.114]), 0.076, s)
        }
      }
    }
    sizes.push(g.idx.length)
  }
  return sizes
}

// The same segmented metal and living thorns in eye space.
export function bracer(g: HeroModel, s: number) {
  const a: P = [0, 0.01, 0],
    b: P = g.towel ? [0, 0.65, 0] : [s * 0.163, 0.443, 0.294]
  if (!g.towel) band(g, a, b, 0.317, g.leaf ? 0.064 : 0.083, 0.154)
  const sizes = [g.idx.length]
  for (let i = 1; i <= 4; i++) {
    if (i === 1 || i === 3)
      band(g, a, b, 0.36 + i * 0.121, (g.towel ? 0.061 : g.leaf ? 0.065 : 0.089) + 0.002 * i, 0.164)
    const p = lerp(a, b, 0.296 + 0.133 * i)
    p[2] -= g.leaf ? 0.036 : 0.053
    spine(g, p, add(p, [s * 0.073, 0.076, -0.056 - 0.015 * i]), 0.034, s)
    sizes.push(g.idx.length)
  }
  return sizes
}
