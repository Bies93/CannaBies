import { type P, sin, cos, add, sub, mul, unit, cross, tone, rng } from './geo'
import { type Kit, timber, pair } from './cityModel'
import { oak, teak, ash, tar, reed, iron, beam, mix } from './cityCraft'

type Quad = [P, P, P, P]

// A roof patch is parameterized from ridge to eave. Small angular differences in
// the straw bundles keep the silhouette and cast shadow irregular as light moves.
export function thatching(kit: Kit, corners: Quad, seed: number, weather = 1, deluxe = true) {
  const { g, mid, hi } = kit
  const [a, b, c, d] = corners,
    Q = rng(seed * 311 + 393)
  const span = Math.hypot(...sub(b, a)) > 0.01 ? sub(b, a) : sub(c, d),
    slope = sub(d, a)
  const width = Math.max(Math.hypot(...span), Math.hypot(...sub(c, d))),
    run = Math.hypot(...slope)
  let norm = unit(cross(slope, span))
  if (norm[1] < 0) norm = mul(norm, -1)
  const p = (u: number, v: number, r = 0) => add(mix(mix(a, b, u), mix(d, c, u), v), mul(norm, r))
  const color = tone('b08a5b', weather)
  g.paint(reed, () => {
    g.face(tone(color, 0.58), corners, norm)
    g.face(tone(color, 0.86), [p(0, 0, 0.056), p(1, 0, 0.056), p(1, 1, 0.056), p(0, 1, 0.056)], norm)
  })
  const courses = Math.max(2, Math.round(run / 0.793))
  for (let i = 0; i < courses; i++) {
    const t = i / courses,
      r = (i + 1) / courses
    const bundles = Math.max(4, Math.round(width / 0.354))
    for (let j = 0; j < bundles; j++) {
      const l = j / bundles,
        S = (j + 1) / bundles
      const e = r + (0.058 * Q() - 0.029) / run
      const hue = tone(color, 0.827 + Q() * 0.312)
      const z = 0.089 + 0.044 * Q()
      g.paint(reed, () => g.face(hue, [p(l, t, 0.06), p(S, t, 0.06), p(S, e, z), p(l, e, z + 0.016)], norm))
      if (i !== courses - 1)
        mid.paint(reed, () =>
          mid.face(
            tone(color, 0.65),
            [p(l, e, z), p(S, e, z), p(S, e + 0.024 / run, 0.047), p(l, e + 0.029 / run, 0.043)],
            norm,
          ),
        )
    }
  }
  // The outer bundles are continued over the eave with a thinned, fraying tip.
  const eave = (u: number, depth: number, tip: number): P => add(p(u, 1 + depth / run, 0.101), [0, -tip, 0])
  for (let pass = 0; pass < (deluxe ? 3 : 2); pass++) {
    const mesh = pass === 0 ? g : pass === 1 ? mid : hi
    const n = Math.max(9, Math.floor(width / [0.097, 0.045, 0.019][pass]))
    mesh.paint(reed, () => {
      for (let i = 0; i < n; i++) {
        const l = (i - 0.12) / n,
          r = (i + 1.12) / n,
          wobble = ((Q() - 0.5) * 0.084) / width
        const fwd = 0.04 + 0.086 * Q() + pass * 0.028
        const length = 0.072 + 0.131 * Q() + 0.057 * sin(i * 1.41) + 0.034 * pass
        const col = tone(color, 0.664 + 0.496 * Q() + 0.043 * pass)
        const A = p(l, 1 - 0.142 / run, 0.15),
          B = p(r, 1 - 0.142 / run, 0.15)
        const endL = eave(l + wobble, fwd, length),
          endR = eave(r + wobble, fwd + 0.04 * Q(), length * (0.65 + 0.25 * Q()))
        const N = unit(add(norm, mul(unit(slope), 0.318 + Q() * 0.492)))
        mesh.face(col, [A, B, endR, endL], N)
      }
    })
  }
  if (deluxe) {
    const n = Math.round(width / 0.049)
    const kind = unit(span)
    hi.paint(reed, () => {
      for (let j = 0; j < n; j++) {
        const t = 0.044 + Q() * 0.871,
          l = j / n,
          r = (j + 0.178 + 0.354 * Q()) / n
        const base = 1 - 0.31 * Q(),
          length = Math.min(0.459, run * (1 - t))
        const bright = 0.613 + Q() * 0.624
        hi.face(
          tone(color, bright),
          [
            p(l, t, 0.151),
            p(r, t, 0.153),
            p(r + 0.018 / width, t + length / run, 0.154),
            p(l + 0.019 / width, t + (length * base) / run, 0.153),
          ],
          unit(add(norm, mul(kind, Q() * 0.541))),
        )
      }
    })
  }
  // A dark underside and exposed wood at the eave prevent luminous, paper-thin edges.
  g.paint(timber, () => {
    g.rod(teak, p(0.001, 0.981, -0.061), p(0.999, 0.981, -0.061), 0.081, 0.086, 7, false)
    g.rod(oak, p(0.004, 0.006, -0.03), p(0.004, 0.984, -0.036), 0.081, 0.073, 7)
    g.rod(oak, p(0.996, 0.006, -0.03), p(0.996, 0.984, -0.036), 0.084, 0.071, 7)
  })
  const steps = Math.max(2, Math.round(width / 0.742))
  for (let i = 1; i < steps; i++) {
    const t = i / steps
    mid.paint(timber, () =>
      mid.rod(tone(oak, 0.747 + Q() * 0.297), p(t, 0.004, -0.074), p(t, 0.993, -0.084), 0.052, 0.051, 6, false),
    )
  }
}

// Wood lodge with a hip at each end. Ridge and cane battens remain unobstructed.
export function hipRoof(
  kit: Kit,
  x: number,
  y: number,
  front: number,
  w: number,
  d: number,
  h: number,
  seed: number,
) {
  const { g, mid } = kit
  const left = x - w / 2,
    right = x + w / 2,
    back = front + d
  const inset = Math.min(w * 0.16, d * 0.312),
    center = front + 0.487 * d
  const u: P = [left + inset, y + h, center],
    v: P = [right - inset, y + h, center]
  const f: P = [left, y, front],
    e: P = [right, y, front],
    b: P = [left, y, back],
    a: P = [right, y, back]
  thatching(kit, [u, v, e, f], seed, 0.995)
  thatching(kit, [v, u, b, a], seed + 1, 0.845, false)
  thatching(kit, [u, u, f, b], seed + 2, 0.91, false)
  thatching(kit, [v, v, a, e], seed + 3, 1.05, false)
  g.paint(timber, () => {
    g.rod(teak, u, v, 0.194, 0.194, 9)
    for (let [s, t] of [
      [u, f],
      [u, b],
      [v, e],
      [v, a],
    ])
      g.rod(ash, add(s, [0, 0.149, 0]), add(t, [0, 0.123, 0]), 0.054, 0.067, 7)
  })
  const n = Math.max(4, Math.round((w - 2 * inset) * 2.1))
  for (let j = 0; j < n; j++)
    mid.paint(reed, () => mid.rod(ash, mix(u, v, j / n), mix(u, v, (j + 1) / n), 0.21, 0.19, 7, false))
}

// Surf shop gable opens toward the plaza, with a triangular boarded pediment.
export function gabledRoof(
  kit: Kit,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  seed: number,
) {
  const { g, mid, hi } = kit
  for (let s of pair) {
    const top: P = [x, y + h, z],
      end: P = [x, y + h, z + d]
    const edge: P = [x + s * w * 0.5, y, z],
      back: P = [x + s * w * 0.5, y, z + d]
    thatching(kit, [top, end, back, edge], seed + s, 0.97, false)
    g.paint(timber, () => {
      beam(g, oak, top, edge, 0.149, 0.246)
      g.rod(ash, add(top, [0, 0.132, -0.105]), add(edge, [0, 0.105, -0.103]), 0.058, 0.061, 7)
      g.rod(teak, edge, back, 0.097, 0.083, 7)
    })
    const n = Math.round((w * 0.5) / 0.256)
    g.paint(timber, () => {
      const p = (t: number, u: number): P => [x + t * s * w * 0.5, y + u * (1 - t) * h, z + 0.17]
      for (let j = 0; j < n; j++) {
        const a = j / n,
          b = (j + 0.966) / n
        g.face(tone(teak, 0.716 + 0.121 * cos(j * 19.56)), [p(a, 0), p(b, 0), p(b, 1), p(a, 1)], [0, 0, -1])
      }
    })
    mid.paint(timber, () =>
      beam(mid, ash, [x, y + h * 0.88, z - 0.029], [x + s * w * 0.316, y, z - 0.029], 0.112, 0.189),
    )
    // Broken ridge thatch follows the rake right down to the corner posts.
    hi.paint(reed, () => {
      const n = Math.floor((w * 0.5) / 0.041),
        Q = rng(s * 56 + seed)
      for (let j = 0; j < n; j++) {
        const a = add(mix(top, edge, j / n), [0, 0.13, -0.04])
        const b = add(mix(top, edge, (j + 1) / n), [0, 0.126, -0.039])
        const end = add(b, [s * 0.086, -0.191 - Q() * 0.085, -0.106 - Q() * 0.066])
        hi.face(
          tone('b49467', 0.739 + 0.478 * Q()),
          [a, b, end, add(end, [-s * 0.043, 0.048, -0.006])],
          [0, 0.36, -1],
        )
      }
    })
  }
  g.paint(timber, () => {
    g.rod(oak, [x, y + h + 0.036, z - 0.273], [x, y + h + 0.036, z + d + 0.072], 0.146, 0.146, 10)
    g.box(oak, x, y + 0.027, z, w - 0.091, 0.214, 0.219)
    g.box(oak, x, y + h * 0.437, z + 0.03, 0.184, h * 0.924, 0.216)
  })
}

export function tinRoof(
  kit: Kit,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  rise: number,
  c: string,
) {
  const { g, mid, hi } = kit,
    rows = Math.round(w / 0.862)
  const normal = unit([0, d, -rise])
  const Q = rng(Math.round((x + y - z) * 1153))
  const p = (a: number, b: number, q = 0): P => [x + (a - 0.5) * w, y + rise * b + q, z + d * b]
  g.paint(iron, () => {
    g.face(tone(c, 0.56), [p(0, 0, -0.015), p(1, 0, -0.015), p(1, 1, -0.015), p(0, 1, -0.015)], normal)
    for (let k = 0; k < rows; k++) {
      let l = k / rows,
        r = (k + 1) / rows,
        e = -0.027 * Q(),
        col = tone(c, 0.84 + 0.237 * Q())
      g.face(col, [p(l, e), p(r, e), p(r, 1), p(l, 1)], normal)
      mid.paint(iron, () => {
        for (let m = 0; m < 4; m++) {
          const a = l + ((r - l) * (m + 0.5)) / 4
          mid.rod(tone(col, 1.095), p(a, e, 0.007), p(a, 1, 0.007), 0.021, 0.019, 5, false)
          hi.plumb(tar, x + (a - 0.5) * w, y + rise * 0.029 + 0.019, z + 0.031 * d, 0.016, 0.018, 0.016, 5)
        }
      })
    }
  })
  g.paint(timber, () => g.box(teak, x, y - 0.088, z + 0.037, w + 0.05, 0.113, 0.141))
}
