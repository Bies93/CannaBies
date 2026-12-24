import { bounds, pierEdge } from './layout'
import { type P, pi, tau, sin, cos, add, tone, rng } from './geo'
import { type Kit, timber, enamel, reflect, pair } from './cityModel'
import {
  upright,
  iron,
  linen,
  deck,
  roughStone,
  teak,
  oak,
  ash,
  oxide,
  ebony,
  brass,
  rope,
  benchSeat,
  lantern,
  mix,
} from './cityCraft'

function lamp(kit: Kit, x: number, z: number) {
  const { g, mid, hi, town, shade } = kit
  const s = -Math.sign(x),
    central = Math.abs(x) < 7,
    top = z === 11.45 ? 3.763 : 4.03
  town.circle(x, z, 0.218, top + 0.325, 'lamp')
  shade.base(x, z, 0.194, 0.183, top + 0.241)
  shade.disk(x + s * 0.424, z, top - 0.39, 0.249)
  // Salt-darkened metal cap, timber plinth, turned collars and a crane-neck bracket.
  g.paint(roughStone, () =>
    g.lathe(
      '726a59',
      x,
      0,
      z,
      [
        [0.237, 0.006],
        [0.231, 0.103],
        [0.211, 0.159],
        [0.186, 0.171],
      ],
      12,
    ),
  )
  g.paint(upright, () =>
    g.lathe(
      '604a36',
      x,
      0,
      z,
      [
        [0.182, 0.13],
        [0.179, 0.413],
        [0.144, 0.784],
        [0.137, 0.922],
        [0.112, 0.994],
        [0.101, 1.363],
        [0.081, top - 0.142],
      ],
      10,
    ),
  )
  g.paint(iron, () => {
    g.lathe(
      '44362c',
      x,
      0,
      z,
      [
        [0.211, 0.12],
        [0.222, 0.144],
        [0.197, 0.168],
        [0.172, 0.18],
        [0.164, 0.331],
        [0.167, 0.378],
        [0.183, 0.388],
        [0.177, 0.412],
        [0.156, 0.425],
      ],
      12,
    )
    g.lathe(
      oxide,
      x,
      0,
      z,
      [
        [0.136, 0.872],
        [0.159, 0.914],
        [0.162, 0.963],
        [0.134, 0.979],
        [0.118, 1.074],
        [0.101, 1.137],
      ],
      12,
    )
    g.lathe(
      '43382d',
      x,
      0,
      z,
      [
        [0.118, top - 0.237],
        [0.122, top - 0.198],
        [0.092, top - 0.169],
        [0.081, top + 0.059],
        [0.062, top + 0.101],
      ],
      10,
    )
    const p: P[] = []
    for (let j = 0; j <= 12; j++) {
      let a = (pi * j) / 12
      p.push([x + s * 0.246 * (1 - cos(a)), top + 0.057 + 0.287 * sin(a), z])
    }
    g.path('352b23', p, 0.054, 8)
    g.cyl(oxide, x + s * 0.492, top - 0.008, z, 0.039, 0.159, 0.048, 8)
  })
  if (central) rope(g, x, 0.878, z, 0.142, 3, 0.033)
  else rope(mid, x, 0.878, z, 0.144, 3, 0.028)
  for (let y of [0.94, 1.09, 2.966, top - 0.196])
    mid.paint(iron, () => mid.cyl('887154', x, y, z, y < 1 ? 0.169 : 0.117, 0.034, y < 1 ? 0.166 : 0.113, 11))
  for (let i = 0; i < 6; i++)
    hi.paint(iron, () => {
      let a = (i * tau) / 6
      hi.ball(brass, x + 0.176 * cos(a), 0.266, z + 0.176 * sin(a), 0.016, 0.016, 0.016, 5, 3)
    })
  lantern(kit, x + s * 0.492, top - 0.439, z, central ? 1.248 : 1.168)
}

function stillLife(kit: Kit, x: number, z: number) {
  const { mid, hi } = kit
  for (let s of pair) {
    const u = x + 0.391 * s,
      v = z - 0.309
    mid.paint(enamel, () =>
      mid.lathe(
        s > 0 ? '334b36' : '532e19',
        u,
        0,
        v,
        [
          [0.048, 0.944],
          [0.062, 0.968],
          [0.061, 1.144],
          [0.048, 1.179],
          [0.021, 1.198],
          [0.022, 1.272],
          [0.029, 1.287],
          [0.017, 1.295],
        ],
        9,
      ),
    )
    mid.cyl('cabda4', u, 1.056, v, 0.062, 0.107, 0.062, 9)
    hi.flat('67402e', u, 1.058, v - 0.063, 0.047, 0.046)
  }
  mid.paint(iron, () =>
    mid.lathe(
      '908575',
      x,
      0,
      z + 0.41,
      [
        [0.08, 0.939],
        [0.174, 0.948],
        [0.192, 0.967],
        [0.144, 0.983],
        [0.101, 0.957],
      ],
      12,
    ),
  )
  for (let i = 0; i < 4; i++)
    hi.ball(
      i % 2 ? '76612a' : '8f8138',
      x + 0.066 * sin(i * 1.72),
      0.986,
      z + 0.432 + 0.044 * cos(i * 1.73),
      0.04,
      0.032,
      0.029,
      5,
      4,
    )
}

function umbrella(kit: Kit, x: number, z: number, c: string) {
  const { g, mid, hi, town, shade } = kit
  town.circle(x, z, 0.813, 1.014)
  town.roof(x, z, 0, 0, 2.705, 1.954)
  shade.disk(x, z, 2.873, 1.961)
  shade.disk(x, z, 0, 0.713, '#222222')
  g.paint(upright, () => {
    g.cyl(oak, x, 1.812, z, 0.066, 3.612, 0.052, 9)
    g.cyl(teak, x, 0.412, z, 0.162, 0.823, 0.109, 9)
    g.cyl(teak, x, 0.106, z, 0.374, 0.207, 0.19, 11)
  })
  rope(mid, x, 0.651, z, 0.147, 3, 0.024)
  g.paint(deck, () => {
    g.cyl('64503a', x, 0.849, z, 0.767, 0.134, 0.767, 23)
    for (let i = -5; i <= 5; i++) {
      const k = i * 0.134,
        d = 0.78 * Math.sqrt(1 - (i / 5.91) ** 2)
      g.box(i % 2 ? '8b6a49' : '907350', x + k, 0.922, z, 0.13, 0.047, d * 2)
    }
  })
  stillLife(kit, x, z)
  const tip = 3.637
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12,
      b = (tau * (i + 1)) / 12,
      col = i % 2 ? c : 'b9a082'
    const pt = (u: number, t: number): P => [
      x + sin(t) * 1.927 * u,
      tip - 0.684 * (1.171 * u - 0.171 * u * u),
      z + cos(t) * 1.927 * u,
    ]
    for (let k = 0; k < 5; k++) {
      const p = k / 5,
        q = (k + 1) / 5
      g.paint(linen, () =>
        g.face(col, [pt(p, a), pt(q, a), pt(q, b), pt(p, b)], [sin(a) * 0.37 * q, 1, cos(a) * 0.37 * q]),
      )
    }
    const p = pt(1, a),
      q = pt(1, b)
    for (let j = 0; j < 6; j++) {
      const flap = (v: number, lower: boolean): P => {
        const loc = mix(p, q, v)
        return lower ? add(loc, [0, -0.139 - 0.056 * sin(pi * v), 0]) : loc
      }
      const t = j / 6,
        u = t + 1 / 6
      g.paint(linen, () =>
        g.face(col, [flap(t, false), flap(u, false), flap(u, true), flap(t, true)], [sin(a), 0, cos(a)]),
      )
      hi.rod(ash, flap(t, true), flap(u, true), 0.013, 0.011, 4, false)
    }
    mid.paint(upright, () => mid.rod(teak, [x, tip - 0.044, z], p, 0.022, 0.024, 5, false))
    mid.rod(teak, [x, 2.814, z], pt(0.529, a), 0.022, 0.023, 5, false)
  }
  g.paint(iron, () => g.ball(oxide, x, tip, z, 0.101, 0.082, 0.107, 9, 4))
  for (let s of pair) {
    const X = x + 1.166 * s
    town.circle(X, z, 0.312, 0.57)
    g.paint(upright, () => {
      for (let j of pair)
        for (let k of pair)
          g.rod(
            teak,
            [X + 0.206 * j, 0.025, z + 0.201 * k],
            [X + 0.147 * j, 0.506, z + 0.148 * k],
            0.039,
            0.044,
            6,
          )
    })
    g.paint(timber, () => {
      for (let j of pair) {
        g.box(oak, X, 0.212, z + 0.167 * j, 0.343, 0.066, 0.059)
        g.box(oak, X + 0.173 * j, 0.221, z, 0.067, 0.053, 0.346)
      }
    })
    g.paint(deck, () => g.cyl(oak, X, 0.518, z, 0.322, 0.103, 0.317, 14))
    for (let j of pair) mid.box(teak, X + 0.18 * j, 0.569, z, 0.012, 0.007, 0.476)
  }
}
function bench(kit: Kit, x: number, z: number) {
  const { town, shade } = kit
  town.rect(x, z - 0.078, 2.612, 0.546, 0.577, 'bench')
  town.rect(x, z + 0.27, 2.613, 0.131, 1.214, 'bench')
  shade.base(x, z, 2.594, 0.667, 1.184)
  benchSeat(kit, x, z, 2.611)
}

function pier(kit: Kit) {
  const { g, mid, hi, shade, town } = kit
  const r = rng(25762)
  let index = 0
  function post(x: number, z: number, toX: number, toZ: number) {
    const a = ++index,
      h = 1.114 + r() * 0.113,
      wood = tone(teak, 0.85 + r() * 0.25)
    g.paint(upright, () => {
      g.box(wood, x, h * 0.5, z, 0.197, h, 0.191)
      g.box(oak, x, h, z, 0.209, 0.029, 0.201)
    })
    if (a % 3 === 0) rope(hi, x, 0.993, z, 0.136, 3, 0.021)
    if (!toX && !toZ) return
    const side = Math.abs(toX) < 0.01
    for (let y of [0.393, 0.852]) {
      g.paint(timber, () =>
        g.box(
          tone(oak, 0.784 + 0.23 * r()),
          x + toX * 0.5,
          y,
          z + toZ * 0.5,
          side ? 0.098 : 2,
          0.091,
          side ? 2 : 0.102,
        ),
      )
      mid.paint(iron, () =>
        mid.ball(
          '352a21',
          x + (side ? -0.102 * Math.sign(x) : 0),
          y,
          z + (side ? 0 : -0.102),
          0.023,
          0.022,
          0.022,
          5,
          4,
        ),
      )
    }
    const points: P[] = []
    for (let i = 0; i <= 7; i++) {
      const u = i / 7
      points.push([x + u * toX, 1.036 - 0.129 * sin(u * pi), z + u * toZ])
    }
    g.paint(linen, () => g.path('ad8b59', points, 0.035, 6))
  }
  for (let x = -bounds.x; x <= bounds.x; x += 2) post(x, pierEdge, x < bounds.x ? 2 : 0, 0)
  for (let s of pair) {
    for (let z = pierEdge - 2; z > bounds.z0; z -= 2) if (z >= -4 || z < -18) post(bounds.x * s, z, 0, 2)
    g.at(6 * s, 0, pierEdge, 0, () => {
      for (let j = 0; j < 20; j++) {
        const p = (a: number): P => [0.373 * sin(a), 0.713 + 0.373 * cos(a), -0.188]
        g.paint(linen, () =>
          g.rod(
            (j + 2) % 5 > 2 ? 'c4af8d' : 'a4412a',
            p((j * tau) / 20),
            p(((j + 1.085) * tau) / 20),
            0.086,
            0.087,
            9,
            false,
          ),
        )
      }
      g.box(oxide, 0, 1.101, -0.129, 0.119, 0.099, 0.206)
    })
    // Bronze coin-operated binoculars.
    const x = s * 7.644,
      z = 18.713
    shade.disk(x, z, 0, 0.38)
    town.circle(x, z, 0.286, 1.679)
    g.paint(iron, () => {
      g.lathe(
        '4a4537',
        x,
        0,
        z,
        [
          [0.318, 0.002],
          [0.313, 0.061],
          [0.25, 0.134],
          [0.131, 0.186],
          [0.11, 0.243],
          [0.094, 1.089],
          [0.136, 1.12],
          [0.142, 1.239],
        ],
        11,
      )
      g.ball('756144', x, 1.311, z, 0.297, 0.243, 0.277, 12, 8)
      for (let i of pair) {
        g.plumb('393328', x + 0.116 * i, 1.371, z - 0.318, 0.106, 0.23, 0.087, 9)
        g.plumb('403e32', x + 0.116 * i, 1.411, z + 0.293, 0.121, 0.212, 0.149, 9)
        mid.paint(reflect, () => mid.plumb('244247', x + 0.116 * i, 1.378, z - 0.436, 0.058, 0.019, 0.058, 8))
      }
      g.plaque(ebony, x, 0.996, z - 0.114, 0.176, 0.269, 0.055, 0.036)
      g.flat(brass, x, 1.036, z - 0.168, 0.087, 0.033)
    })
  }
}
export function street(kit: Kit, make: import('./fracture').Break) {
  for (let side of pair) {
    for (let j of [-10.7, -0.83]) make('lamp', (k) => lamp(k, side * 13.63, j))
    for (let j of [-15.4, 11.45]) make('lamp', (k) => lamp(k, side * 4.61, j))
    make('lamp', (k) => lamp(k, side < 0 ? -4.91 : 6.83, -0.28))
    make('bench', (k) => bench(k, 1.85 * side, 17.8))
  }
  make('shade', (k) => umbrella(k, -8.6, 15.32, '8d6a41'))
  make('shade', (k) => umbrella(k, 9.11, 15.57, '99432e'))
  pier(kit)
}
