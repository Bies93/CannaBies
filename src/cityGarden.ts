import { type P, pi, tau, cos, sin, rng, tone, add, sub, unit, mul, cross, clamp } from './geo'
import { type Model, type Kit, pair, plant, frond } from './cityModel'

// All growth follows the same tilted centre line, including the woven rope.
export function palmTrunk(x: number, z: number, h: number, seed: number, datePalm = false) {
  const rand = rng(seed * 71321 + 1088)
  const front = z === -3.54
  const side = x > 0 ? 1 : -1
  const drift = datePalm
    ? side * (side > 0 ? -1.032 : -0.296)
    : front
      ? side * (side > 0 ? 1.42 : 1.34)
      : z === 8.86
        ? side * ((side > 0 ? -0.952 : -1.391) + (rand() - 0.54) * 0.34)
        : side * (rand() - 0.59) * 1.95
  const bow = (datePalm ? 0.154 : front ? 0.349 : z === 8.86 ? 0.193 : 0.35) * side
  const lean = front ? (side > 0 ? 0.41 : 0.18) : 1.313 * (rand() - 0.51)
  const track = (t: number): P => [x + t * drift - bow * sin(pi * t), h * t, z + lean * t + 0.094 * sin(t * 5)]
  const rad = (t: number) =>
    datePalm
      ? 0.325 + 0.068 * Math.exp(-t * 11) - 0.093 * t + 0.018 * sin(t * 9)
      : ((front ? 0.286 : 0.237) + 0.074 * Math.exp(-t * 14)) * (1 - t * 0.284) +
        0.036 * Math.pow(Math.sin(t * 7), 4)
  const ring = (t: number, a: number, k = 1): P => {
    const r = rad(t) * k * (1 + 0.024 * sin(a * 7 + t * 16) + 0.014 * cos(a * 3 + seed + t * 27))
    return add(track(t), [sin(a) * r, 0, cos(a) * r])
  }
  return { track, rad, ring, rand, front }
}

function palm(kit: Kit, x: number, z: number, h: number, seed: number, datePalm = false) {
  const { g, mid, hi, town, shade } = kit
  const { track, rad, ring, rand, front } = palmTrunk(x, z, h, seed, datePalm)
  const collar = front ? 0.608 : 0.532
  town.circle(x, z, collar - 0.058, h, 'palm')
  shade.disk(x, z, 0, collar)
  const rows = front ? 31 : 26,
    n = front ? 22 : 14
  // Overlapping collars break the silhouette with scars from old leaf bases.
  g.paint(16, () => {
    let i = 0
    for (let j = 0; j <= rows; j++) {
      const height = j / rows
      const wash = 0.58 + 0.37 * Math.min(1, height * 3.2) - 0.24 * height ** 9
      const warm = datePalm ? '594936' : rand() < 0.56 ? '8d6a53' : '98775b'
      const variation = rand() * 0.16
      for (const [dy, width, light, tilt] of [
        [-0.16, 0.989, 0.74, -0.35],
        [0.02, 1.02, 1.19, 0.09],
        [0.145, 1.004, 1.04, 0.23],
        [0.81, 0.964, 0.855, 0.026],
      ]) {
        const t = (j + dy) / rows
        const base = track(t)
        const col = tone(warm, wash * (light + variation))
        for (let k = 0; k <= n; k++) {
          const a = (k * tau) / n
          const p = ring(t, a, width)
          p[1] += 0.027 * sin(2 * a + t * 7 + seed) + 0.013 * sin(6 * a + t * 9)
          const normal = unit([p[0] - base[0], 0.25 * tilt, p[2] - base[2]])
          g.v(p, normal, col, k / n, -p[1] * 0.769)
          if (i && k) {
            const o = g.pos.length / 3 - 1
            g.idx.push(o - n - 2, o - n - 1, o, o - n - 2, o, o - 1)
          }
        }
        i++
      }
      if (j % 3 === 0) shade.pole(track(height), track(height + 3 / rows), rad(height))
    }
  })
  // Persistent, cut-off petioles form the staggered diamonds on a date palm.
  // Place the heel of each scale below the one above, then open a fibrous lip.
  if (datePalm) {
    const count = 9,
      rows = Math.ceil(h / 0.142)
    g.paint(22, () => {
      for (let j = 0; j < rows; j++) {
        const t = (0.172 + 0.142 * j + 0.018 * sin(j * 1.93)) / h
        for (let i = 0; i < count; i++) {
          const a = (tau * (i + (j % 2) * 0.5)) / count + 0.125 * rand() + t * 1.14 + sin(t * 4.8) * 0.205
          const w = (pi / count) * (1.024 + 0.307 * rand())
          const q = (da: number, dy: number, k: number) => ring(t + dy / h, a + w * da, k)
          // The old leaf base is broad, fibrous and chipped at the cut. Vary
          // the whole profile before shading it, avoiding rows of flat facets.
          const tip = 0.094 + 0.049 * rand(),
            bulge = 1.141 + rand() * 0.124
          const skew = (rand() - 0.5) * 0.72,
            lip = 0.9 + 0.129 * rand(),
            tilt = 0.171 * (rand() - 0.5)
          const color = tone(
            ['675141', '624b38', '725943', '79604a', '735b47'][Math.floor(rand() * 5)],
            0.842 + 0.403 * rand(),
          )
          const split = Math.floor(rand() * 5) + 1
          const norm = (delta: number, y: number): P => unit([sin(a + delta), y, cos(a + delta)])
          const columns = front ? 7 : 4
          const start = g.pos.length / 3,
            ends: P[] = []
          for (let k = 0; k <= columns; k++) {
            const u = (2 * k - columns) / columns
            const radial = 1 - u * u
            const top =
              tip + tilt * u - 0.068 * Math.pow(Math.abs(u), 0.93) + rand() * 0.018 - (k === split ? 0.024 : 0)
            const endRadius = bulge - 0.047 * u * u + rand() * 0.049
            const root = -0.165 + 0.105 * Math.abs(u) ** 1.4
            const lateral = (u + skew * 0.362) * lip
            const grain = 0.821 + rand() * 0.346
            const v = (x: number, y: number, f: number, gain: number, n: number) => {
              const p = q(x, y, f)
              g.v(
                p,
                norm(0.342 * u + 0.06 * sin(k * 2.88 + j), n),
                tone(color, gain * grain),
                a * 1.135 + x * 0.161 + y * tilt,
                -p[1] * 0.865 + skew,
              )
            }
            v(u * 0.98, root, 0.998, 0.402, -0.459)
            v(u * 1.03, -0.043 + u * tilt, 1.056 + radial * 0.064, 0.614, -0.439)
            v(u * 0.976 + skew * 0.16, -0.017 + u * tilt, endRadius - 0.03, 1.021, -0.199)
            v(lateral, top - 0.026, endRadius + 0.014, 0.854, 0.14)
            v(lateral, top, endRadius - 0.021, 1.26, 0.691)
            v(u * 0.759, top + 0.026, 0.972, 0.483, 1.138)
            ends.push(q(lateral, top, endRadius - 0.003))
            if (k)
              for (let j = 1; j < 6; j++) {
                const at = start + k * 6 + j
                g.idx.push(at - 7, at - 6, at - 1, at - 1, at - 6, at)
              }
          }
          if (front)
            for (let k = 0; k < columns; k++) {
              const p = ends[k],
                r = ends[k + 1]
              const u = (2 * k - columns) / columns,
                tip = add(p, [0.022 * sin(a), 0.012 + 0.026 * rand(), 0.023 * cos(a)])
              if (rand() > 0.26)
                mid.face(tone(color, 1.102), [p, add(p, mul(sub(r, p), 0.41)), tip], norm(0.36 * u, 0.542))
              if (rand() > 0.68)
                hi.rod(tone(color, 0.72), p, add(tip, [0.013, -0.118, -0.008]), 0.003, 0.0008, 4, false)
            }
        }
      }
    })
  }
  // Separate stone sections sit in a circle around the root flare.
  g.paint(20, () => {
    // Recessed mortar closes the joints between the coping stones.
    g.lathe('554738', x, 0, z, [
      [collar * 0.95, -0.001],
      [collar * 0.94, 0.231],
      [collar - 0.124, 0.231],
      [collar - 0.124, 0.147],
    ])
    for (let j = 0; j < 12; j++) {
      const a = (tau * j) / 12 + 0.007,
        b = (tau * (j + 1)) / 12 - 0.007
      const p = (a: number, r: number, y: number): P => [x + sin(a) * r, y, z + cos(a) * r]
      const top = 0.238 + rand() * 0.041
      const color = tone(datePalm ? '928879' : '97826a', 0.803 + 0.277 * rand())
      for (const [lo, r, up, R, gain] of [
        [0.009, collar, top - 0.039, collar, 0.84],
        [top - 0.039, collar, top - 0.029, collar - 0.009, 0.62],
        [top - 0.029, collar - 0.009, top, collar - 0.021, 1.08],
        [top, collar - 0.021, top, collar - 0.138, 1.04],
        [top, collar - 0.138, 0.143, collar - 0.148, 0.67],
      ]) {
        const angle = (a + b) * 0.5
        const normal = unit([sin(angle) * (up - lo), r - R, cos(angle) * (up - lo)])
        g.face(tone(color, gain), [p(a, r, lo), p(b, r, lo), p(b, R, up), p(a, R, up)], normal)
      }
    }
  })
  g.paint(17, () => g.cyl('57422f', x, 0.158, z, collar - 0.135, 0.054, collar - 0.135, 16))
  for (let i = 0; i < 32; i++) {
    const a = tau * rand(),
      r = (collar - 0.154) * (0.68 + 0.32 * rand())
    const where: P = [x + r * cos(a), 0.177, z + r * sin(a)]
    const w = 0.029 + rand() * 0.052
    if (r + w > rad(0.03)) mid.ball(i % 4 === 0 ? '43332a' : '715743', ...where, w, w * 0.461, w * 0.793, 5, 3)
  }
  // Hemp lashings, raised strands and a short loose tail on the two framing palms.
  if (!datePalm && (front || z === 8.86)) {
    const level = front ? 0.433 : 0.505
    let prev: P | undefined
    const steps = front ? 99 : 55,
      k = front ? 3.65 : 2.47
    for (let i = 0; i <= Math.floor(steps * k); i++) {
      const a = (i / steps) * tau
      const t = (level + (0.0655 * i) / steps + 0.022 * sin(a * 2 + seed) + 0.019 * sin(a)) / h
      const p = ring(t, a, 1.132)
      if (prev) {
        const twist = sin(a * 25.4)
        mid.rod(tone('bb904d', 0.921 + 0.092 * twist), prev, p, 0.037, 0.037, 6, false)
        if (front) {
          const u = (s: number): P => {
            const r = a - (s * tau) / steps,
              b = r * 19.54
            return [0.031 * sin(r) * cos(b), 0.03 * sin(b), 0.031 * cos(r) * cos(b)]
          }
          hi.rod('d1ae71', add(prev, u(1)), add(p, u(0)), 0.011, 0.011, 4, false)
        }
      }
      prev = p
    }
    g.paint(18, () => {
      let last = ring(level / h, pi + 0.392, 1.168)
      for (let j = 0; j <= 10; j++) {
        const a = pi + 0.354 + 0.225 * sin(0.426 * j)
        const p = ring((level + 0.152 - 0.035 * j) / h, a, 1.241)
        g.rod(j % 2 ? '957046' : 'ac8455', last, p, 0.038, 0.038, 7, false)
        last = p
      }
    })
  }
  const crown = track(1),
    height = h
  g.paint(18, () => g.ball('5b4826', ...crown, 0.376, 0.357, 0.367, 13, 9))
  const yaw = rand() * tau
  const total = datePalm ? 31 : front ? 23 : 19
  for (let j = 0; j < total; j++) {
    const a = yaw + j * 2.39996323 + 0.198 * rand()
    const row = j / total
    const dry = datePalm ? j < 13 : j < 2
    const length =
      (datePalm ? 0.843 : front ? 1 : z === 8.86 ? 0.922 : 1) *
      (2.891 + rand() * 0.795) *
      (0.67 + 0.34 * sin(row * 2.89)) *
      (front ? 1 : 0.927)
    const lift = (datePalm ? 1.13 : 1.38) + row * 2.03 + rand() * 0.529
    // Lift fronds that grow inward over the two approaches to the plaza.
    const sag = (datePalm ? 3.404 : 2.79) + rand() * 0.582 - 0.92 * row
    const from = add(crown, [0, -0.139 + 0.321 * row, 0])
    const shear = 0.128 * (rand() - 0.5)
    const direction: P = [cos(a), 0, sin(a)],
      axis: P = [-sin(a), 0, cos(a)]
    const pt = (t: number): P =>
      add(
        from,
        add(
          mul(direction, length * t * (1.12 - 0.12 * t)),
          add(mul(axis, shear * sin(t * pi) + 0.042 * sin(7 * t + seed) * t), [0, lift * t - sag * t * t, 0]),
        ),
      )
    const slope = (t: number): P =>
      unit(add(mul(direction, length * (1.12 - 0.24 * t)), [0, lift - 2 * sag * t, 0]))
    const color =
      datePalm && dry
        ? ['8f6e54', '755a41', '967449', '6b563d'][j % 4]
        : dry
          ? j
            ? '88713d'
            : '8b653b'
          : ['52692b', '6b7b2c', '385329', '4a6024', '758632', '6d7f35', '415e2a', '5e772d'][j % 8]
    const mesh = j < 12 ? g : mid
    const steps = front ? 25 : 18
    // Airy, folded pairs of pinnae follow the curved rib instead of a cutout fan.
    mesh.paint(frond, () => {
      const push = (p: P, n: P, c: string, t: number, tail: number) => {
        mesh.v(p, n, c, t * t * (0.64 + 0.13 * tail), tail)
      }
      // Join each side of the rib to the previous pair. Its normals now follow
      // the arched leaf so light travels continuously from the crown to the tip.
      const rib = mesh.pos.length / 3
      const stem = dry ? '896038' : '99933e'
      for (let i = 0; i <= steps; i++) {
        const t = i / steps,
          p = pt(t),
          w = 0.059 - 0.052 * t,
          normal = unit(cross(axis, slope(t))),
          tint = tone(stem, 0.66 + 0.47 * Math.sqrt(t))
        for (const sign of pair)
          push(add(p, mul(axis, sign * w)), unit(add(normal, mul(axis, sign * 0.48))), tint, t, 0)
        const k = rib + i * 2
        if (i) mesh.idx.push(k - 2, k - 1, k, k - 1, k + 1, k)
      }
      for (let i = 0; i < steps; i++) {
        const t = i / steps,
          p = pt(t)
        if (i % 4 === 0 && i < steps - 3)
          shade.polygon([
            add(p, mul(axis, 0.171)),
            add(pt(t + 4 / steps), mul(axis, 0.232)),
            add(pt(t + 4 / steps), mul(axis, -0.232)),
            add(p, mul(axis, -0.171)),
          ])
        if (i < 2) continue
        const radius = (0.5 + 0.206 * rand()) * Math.pow(sin(pi * (t - 0.047)), 0.595)
        for (const sign of pair) {
          const f = clamp(t + rand() * 0.024, 0, 0.998),
            begin = pt(f)
          const tangent = slope(f),
            normal = unit(cross(axis, tangent))
          const size = radius * (0.86 + 0.25 * rand())
          const bend = ((datePalm && dry ? 1.33 : 0.43) + 0.58 * rand()) * (1 - 0.24 * row)
          const lateral = mul(axis, sign * size * (0.83 + 0.14 * rand()))
          const pushOut = mul(tangent, size * (0.554 + f * 0.46) + 0.091)
          const width = (datePalm ? 0.091 : front ? 0.078 : 0.112) * (0.7 + 0.43 * rand()) * (1.02 - 0.431 * t)
          const crease = rand() * 0.65 + 0.26
          const albedo = tone(
            color,
            (0.791 + rand() * 0.319) * (0.74 + 0.31 * row) * (0.76 + 0.28 * Math.sqrt(f)),
          )
          const A = mesh.pos.length / 3,
            sections = front ? 4 : 3
          for (let k = 0; k <= sections; k++) {
            const l = k / sections
            const b = add(
              begin,
              add(mul(lateral, l), add(mul(pushOut, l), [0, size * l * (0.177 - bend * l), 0])),
            )
            const span = width * (0.873 + 0.325 * sin(pi * l)) * (1 - Math.pow(l, 3.54) * 0.976)
            const N = unit(
              add(normal, add(mul(axis, sign * (1.47 * bend * l - 0.28)), mul(direction, 0.26 * crease))),
            )
            for (const side of pair) {
              const p = add(b, add(mul(tangent, span * side), mul(normal, span * side * crease * (1 - 2 * l))))
              push(
                p,
                unit(add(N, mul(direction, side * 0.37))),
                tone(albedo, 0.919 - 0.133 * side + 0.24 * l),
                Math.min(1, t + l * 0.13),
                l * 0.581,
              )
            }
            if (k > 0) {
              const o = A + k * 2
              mesh.idx.push(o - 2, o - 1, o, o, o - 1, o + 1)
            }
          }
        }
      }
    })
  }
  if (!datePalm)
    for (let i = 0; i < (front ? 11 : 7); i++) {
      const a = i * 2.4 + yaw
      const r = 0.266 + rand() * 0.196
      const p = add(crown, [r * sin(a), -0.031 - (i % 3) * 0.116 + 0.066 * rand(), r * cos(a)])
      const size = 0.133 + rand() * 0.071
      const coconut = g
      const brown = tone(i % 3 ? '89522c' : 'ad672e', 0.87 + rand() * 0.315)
      coconut.paint(18, () =>
        coconut.ball(brown, ...p, size, size * 1.295, size * 1.073, front ? 14 : 8, front ? 9 : 5),
      )
      coconut.rod('574026', add(p, [0, 0.184, 0]), [crown[0], height + 0.19, crown[2]], 0.025, 0.034, 5, false)
      if (front) mid.ball('583726', ...add(p, [0, -size * 1.28, 0]), size * 0.21, 0.014, size * 0.168, 6, 3)
    }
}

// Split ribs on leathery leaves, tapering from a curled sheath to a sharp tip.
function foliage(
  g: Model,
  root: P,
  yaw: number,
  reach: number,
  height: number,
  width: number,
  color: string,
  seed: number,
) {
  const axis: P = [cos(yaw), 0, sin(yaw)],
    side: P = [-sin(yaw), 0, cos(yaw)]
  const count = 10,
    bend = 0.28 + 0.239 * cos(seed)
  const pt = (t: number, x: number): P => {
    const w = Math.pow(Math.max(0.0001, sin(t * pi)), 0.752) * width
    const curl = 0.77 + 0.233 * sin(t * pi)
    const base = add(root, mul(axis, reach * Math.pow(t, 1.636)))
    const y = root[1] + height * (1.74 * t - bend * t * t * 1.792) - 0.42 * height * t ** 5
    const rib = (0.099 - 0.365 * x * x + 0.034 * cos(32 * t + seed)) * w
    const d = x * w * curl + 0.237 * width * sin(t * pi * 1.85 + seed) * t
    return add([base[0], y + rib, base[2]], mul(side, d))
  }
  g.paint(plant, () => {
    const base = g.pos.length / 3
    for (let i = 0; i <= count; i++) {
      const t = i / count
      const shade = 0.524 + 0.579 * t
      const slope = unit(sub(pt(Math.min(1, t + 0.004), 0), pt(Math.max(0, t - 0.004), 0)))
      const N = unit(cross(side, slope))
      for (let j = 0; j < 5; j++) {
        const x = (j - 2) * 0.5
        g.v(
          pt(t, x),
          unit(add(N, mul(side, x * 0.835))),
          tone(color, shade * (j === 2 ? 1.26 : j < 2 ? 0.893 : 1)),
          t,
          x,
        )
        if (i > 0 && j > 0) {
          const k = base + i * 5 + j
          g.idx.push(k - 6, k - 5, k, k - 6, k, k - 1)
        }
      }
    }
    // Loft indices must remain contiguous until all rows have been joined.
    if (width > 0.12)
      for (let j = 1; j <= count; j++) {
        const t = j / count
        g.rod(
          tone('9ea448', 0.524 + 0.579 * t),
          pt((j - 1) / count, 0),
          pt(t, 0),
          0.006 * (1 - t) + 0.002,
          0.003,
          4,
          false,
        )
      }
  })
}
function hibiscus(g: Model, p: P, s: number, hue: string) {
  const rz = 0.36
  const direction = (a: number, r: number, deep: number): P => [
    r * cos(a) * s,
    (r * sin(a) * cos(rz) + deep * sin(rz)) * s,
    (r * sin(a) * sin(rz) - deep * cos(rz)) * s,
  ]
  g.paint(plant, () => {
    for (let i = 0; i < 5; i++) {
      const a = (tau * i) / 5
      const offset = g.pos.length / 3
      for (let j = 0; j <= 4; j++)
        for (let k = 0; k <= 6; k++) {
          const v = j / 4,
            u = (k - 3) / 3
          const l = (0.11 + 0.87 * v) * (1 - 0.259 * u * u) + 0.067 * sin(u * 7 + i)
          const ang = a + 0.685 * u * (0.85 + 0.22 * v) + 0.214 * v
          const depth = 1.13 * l - 0.92 * l * l + 0.161 * sin(3.393 * u + i) * l + 0.188 * v * u
          const q = add(p, direction(ang, l, depth))
          const n = unit(direction(ang, 0.947 * l - 0.397, 1))
          g.v(q, n, j < 2 ? 'a0211e' : tone(hue, 0.814 + 0.477 * l + 0.22 * cos(u * 3.1)), v, u)
          if (k * j > 0) {
            const index = offset + j * 7 + k
            g.idx.push(index - 8, index - 7, index, index - 8, index, index - 1)
          }
        }
    }
    g.rod('d57c36', p, add(p, direction(0.3, 0.231, 0.842)), 0.008, 0.004, 6)
    for (let i = 0; i < 6; i++)
      g.ball(
        i % 2 ? 'f6ae33' : 'c56a2d',
        ...add(p, direction(0.54 + i * 0.268, 0.197, 0.836)),
        0.011,
        0.012,
        0.017,
        6,
        4,
      )
  })
}
function planter(kit: Kit, x: number, z: number, seed: number) {
  const { g, mid, hi, town, shade } = kit,
    rand = rng(seed * 10573)
  const w = 1.293,
    d = 3.352
  town.rect(x, z, w, d, 0.893, 'pot')
  shade.base(x, z, w, d, 0.892)
  g.paint(17, () => g.box('493726', x, 0.255, z, w - 0.165, 0.51, d - 0.171))
  for (const s of pair) {
    for (let i = 0; i < 4; i++) {
      g.paint(5, () => {
        g.box(
          tone('835f43', 0.885 + 0.165 * rand()),
          x + s * (w / 2 - 0.039),
          0.097 + i * 0.145,
          z,
          0.083,
          0.138,
          d - 0.061,
        )
        g.box(
          tone('956c48', 0.861 + 0.215 * rand()),
          x,
          0.097 + i * 0.145,
          z + s * (d / 2 - 0.039),
          w - 0.061,
          0.138,
          0.083,
        )
      })
      g.paint(8, () =>
        g.box('775638', x + s * (w / 2 - 0.049), 0.368, z + (i - 1.5) * 1.064, 0.127, 0.728, 0.136),
      )
      const a = z + (i - 1.5) * 1.064
      mid.paint(9, () => {
        for (const y of [0.167, 0.536])
          mid.rod('524239', [x + s * (w / 2 - 0.032), y, a], [x + s * (w / 2 + 0.033), y, a], 0.023, 0.024, 7)
      })
      for (const y of [0.123, 0.16, 0.482, 0.515]) {
        const p = (u: number): P => [
          x + s * (w / 2 - 0.046) + 0.105 * cos(u),
          y + 0.008 * sin(u),
          a + 0.104 * sin(u),
        ]
        for (let k = 0; k < 11; k++)
          mid.rod(
            k % 2 ? '93704b' : 'aa8458',
            p((tau * k) / 11),
            p((tau * (k + 1)) / 11),
            0.021,
            0.021,
            5,
            false,
          )
      }
    }
    g.paint(5, () => {
      g.box('a67e52', x + s * (w / 2 - 0.056), 0.611, z, 0.123, 0.066, d - 0.092)
      g.box('996f44', x, 0.611, z + s * (d / 2 - 0.04), w - 0.085, 0.066, 0.094)
    })
  }
  for (let i = 0; i < 9; i++) {
    const base: P = [x + (i % 2 ? 0.253 : -0.253), 0.507, z + 1.314 - i * 0.322]
    for (let j = 0; j < 9; j++) {
      const color = ['465a1c', '455a22', '6f792a', '304822', '788332', '4e6522'][Math.floor(rand() * 6)]
      const a = rand() * tau,
        t = rand()
      foliage(
        j < 5 ? g : mid,
        base,
        a,
        0.293 + 0.397 * t,
        0.328 + 0.314 * (1 - t) + 0.115 * rand(),
        0.083 + 0.102 * rand(),
        color,
        a * 4 + seed,
      )
    }
    if (i % 2 === 0) {
      const top = add(base, [0.094 * cos(i), 0.51 + rand() * 0.221, 0.049 * sin(i)])
      mid.rod('5b6527', base, top, 0.013, 0.008, 6)
      hibiscus(mid, top, 0.146 + 0.064 * rand(), i % 3 ? 'ef4f45' : 'd83b36')
      const bud = add(top, [0.106, -0.04, 0.073])
      hi.rod('65762a', add(base, [0, 0.25, 0]), bud, 0.009, 0.006, 5, false)
      hi.ball('bc4931', ...bud, 0.033, 0.062, 0.032, 8, 6)
    }
  }
}
// Succulents survive close to the salt spray. The pale margin is modelled on
// the last pair of vertices so the tips stay sharp even on the lowest tier.
function agave(kit: Kit, p: P, size: number, seed: number) {
  const rand = rng(seed * 713 + 652)
  for (let i = 0; i < 27; i++) {
    const t = (i + 1) / 27,
      theta = 2.39996323 * i + 0.311 * rand()
    const forward: P = [sin(theta), 0, cos(theta)],
      axis: P = [cos(theta), 0, -sin(theta)]
    const lift = size * (0.515 + 0.387 * t + 0.251 * rand()),
      w = size * (0.064 + 0.052 * rand()) * Math.pow(1.16 - t, 0.425)
    const reach = size * ((1 - t) * 0.576 + 0.029 * rand()),
      droop = (0.58 + 0.377 * rand()) * (1 - t)
    const shade = tone(
      ['5b672d', '586039', '7e843a', '65702d', '4c5937', '616743'][i % 6],
      0.717 + 0.363 * rand(),
    )
    const g = i % 3 === 0 ? kit.mid : kit.g
    g.paint(6, () => {
      const base = g.pos.length / 3
      const segments = 8
      for (let j = 0; j <= segments; j++) {
        const u = j / segments
        const radius = w * Math.pow(0.003 + 1 - u, 0.62) * (0.53 + 0.81 * sin(pi * u))
        const b = add(p, add(mul(forward, reach * Math.pow(u, 1.34)), [0, lift * u * (1 - droop * u * u), 0]))
        const tangent = unit(
          add(mul(forward, 1.34 * reach * Math.pow(u, 0.34)), [0, lift * (1 - 3 * droop * u * u), 0]),
        )
        const n = unit(cross(tangent, axis))
        for (let k = 0; k < 5; k++) {
          const x = [-1, -0.899, 0, 0.899, 1][k]
          const q = add(b, add(mul(axis, x * radius), mul(n, radius * (0.56 * x * x - 0.25))))
          g.v(
            q,
            unit(add(n, mul(axis, x * -0.784))),
            tone(Math.abs(x) > 0.95 ? 'b4ac6c' : shade, 0.499 + 0.672 * u),
            u,
            x,
          )
          if (k && j) {
            const o = base + j * 5 + k
            g.idx.push(o - 6, o - 5, o, o - 6, o, o - 1)
          }
        }
      }
    })
  }
}
// Variegated border grasses, finer than the rigid agaves behind them.
// The younger inner blades are upright while the older outer blades fold.
function grass(kit: Kit, p: P, scale: number, seed: number) {
  const rand = rng(seed * 62919)
  for (let i = 0; i < 34; i++) {
    const g = i % 3 === 0 ? kit.hi : kit.mid
    const a = 2.399963 * i + rand() * 0.566
    const axis: P = [cos(a), 0, sin(a)],
      side: P = [-sin(a), 0, cos(a)]
    const t = i / 34
    const r = scale * ((1 - t) * 0.273 + 0.206 + rand() * 0.122)
    const w = scale * (0.016 + 0.015 * rand())
    const h = scale * (0.723 + 0.377 * t + 0.238 * rand())
    const bow = 0.927 - t * 0.416
    const color = ['7e813b', '596431', 'a3994b', '657436', '707238', '78783b'][i % 6]
    const depth = rand() - 0.5
    g.paint(plant, () => {
      const k = g.pos.length / 3
      for (let j = 0; j <= 7; j++) {
        const u = j / 7
        const reach = r * (0.074 + u ** 1.41)
        const y = h * (u - bow * u ** 2.5)
        const c = add(add(p, mul(axis, reach)), [side[0] * depth * reach * u, y, side[2] * depth * reach * u])
        const tangent = add(mul(axis, 1.41 * r * u ** 0.41), [0, h * (1 - 2.5 * bow * u ** 1.5), 0])
        const normal = unit(cross(side, tangent))
        const size = w * (1 - 0.98 * u ** 4)
        for (let l = 0; l <= 3; l++) {
          const v = [-1, -0.72, 0.19, 1][l]
          const q = add(add(c, mul(side, v * size)), mul(normal, size * v * v * 0.239))
          g.v(
            q,
            unit(add(normal, mul(side, -0.517 * v))),
            tone(l === 0 ? 'dcc176' : color, 0.387 + 0.86 * Math.sqrt(u)),
            u,
            v,
          )
          if (l && j) {
            const o = k + j * 4 + l
            g.idx.push(o - 5, o - 4, o, o - 5, o, o - 1)
          }
        }
      }
    })
  }
}

function concretePlanter(kit: Kit, x: number, z: number, seed: number) {
  const { g, mid } = kit
  const w = 1.293,
    d = 3.352,
    rand = rng(seed * 18973)
  kit.town.rect(x, z, w, d, 0.714, 'pot')
  kit.shade.base(x, z, w, d, 0.714)
  g.paint(20, () => {
    g.slab('686059', x, 0.067, z, w - 0.071, 0.123, d - 0.066, 0.036)
    g.slab('716b64', x, 0.327, z, w, 0.522, d, 0.037)
    for (const s of pair) {
      for (const [y, breadth, h, color] of [
        [0.643, 0.12, 0.116, '978d83'],
        [0.709, 0.11, 0.016, 'a59c91'],
      ] as const) {
        g.box(color, x + (s * (w - breadth)) / 2, y, z, breadth, h, d)
        g.box(color, x, y, z + (s * (d - breadth)) / 2, w - breadth * 2, h, breadth)
      }
    }
  })
  g.paint(17, () => g.box('584435', x, 0.594, z, w - 0.188, 0.027, d - 0.176))
  for (let i = 0; i < 127; i++) {
    const r = 0.012 + rand() ** 3 * 0.049
    mid.ball(
      i % 4 === 0 ? '7c604b' : '49392b',
      x + (rand() - 0.5) * (w - 0.27),
      0.612,
      z + (rand() - 0.5) * (d - 0.276),
      r,
      0.55 * r,
      0.81 * r,
      5,
      3,
    )
  }
  for (let i = 0; i < 5; i++) {
    const root: P = [x + (x < 0 ? 1 : -1) * (i % 2 ? 0.409 : -0.176), 0.593, z + 1.414 - 0.609 * i]
    grass(kit, root, i % 2 ? 0.639 : 0.562, seed + 7 * i)
  }
  for (let i = 0; i < 6; i++)
    agave(
      kit,
      [x + (x < 0 ? 1 : -1) * (i % 2 ? 0.03 : 0.325), 0.571, z + 1.247 - 0.494 * i],
      i % 2 === 0 ? (i === 0 ? 0.81 : 1.034) : 0.684,
      seed + i * 3,
    )
}

export const quayBeds = [
  { x: -31.1, z: -20.24 },
  { x: 31.1, z: -20.24 },
]
const flowerBeds = [
  { x: -4.145, z: -8.993 },
  { x: 5.115, z: -8.993 },
]
export function garden(append: (name: string, draw: (kit: Kit) => void) => void) {
  let i = 0
  const rand = rng(11133)
  for (const s of pair) {
    for (const z of [-14, -6, 0.32])
      append('Seitenpalmen', (kit) => palm(kit, s * 14.035, z, 5.973 + rand() * 1.462, ++i))
    append('Promenadenpalme', (kit) => palm(kit, s * 4.44, -13.21, 6.35 + rand() * 0.98, ++i))
    append('Platzpalme', (kit) => palm(kit, s < 0 ? -4.33 : 5.45, -3.54, s < 0 ? 5.09 : 5.31, ++i))
    append('Pierpalme', (kit) => palm(kit, s < 0 ? -5.19 : 4.76, 8.86, s < 0 ? 6.72 : 7.02, ++i))
    append('Hafenpalme', (kit) => palm(kit, s < 0 ? -10.97 : 14.217, 16.57, 6.92, ++i))
    // Keep the new canopy in separate short rows for frustum culling.
    for (const [x, z] of [
      [15.77, -16.43],
      [24.46, -18.96],
      [27.87, -32.67],
      [30.14, -1.54],
      [26.74, 20.06],
    ]) {
      const index = ++i
      append('Kaipalme', (kit) =>
        palm(kit, s * x, z, 5.51 + rand() * 1.97, index + 95, x === 27.87 || x === 24.46),
      )
    }
    const bed = flowerBeds[s < 0 ? 0 : 1]
    append('Hibiskus', (kit) => planter(kit, bed.x, bed.z, ++i))
    const trough = quayBeds[s < 0 ? 0 : 1]
    append('Agaven', (kit) => concretePlanter(kit, trough.x, trough.z, i + 201))
  }
}
