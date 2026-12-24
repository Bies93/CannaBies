import { joint as B, material as M, sides, type Figure } from './guestForm'
import { sin, cos, tone, tau, type P } from './geo'
import type { Outfit } from './guestWardrobe'

// Only the portrait index range draws these. Fit the arches to the inner
// lip vertices of the blended adult head instead of assuming one jaw size.
export function details(g: Figure, d: Outfit, first: number, end: number) {
  let front = 0,
    lip = 1
  for (let i = first; i < end; i++) {
    if (g.uv[i * 2] < 18 || g.uv[i * 2] >= 19 || Math.abs(g.pos[i * 3]) > 0.006) continue
    if (g.pos[i * 3 + 2] > front) {
      front = g.pos[i * 3 + 2]
      lip = g.pos[i * 3 + 1]
    }
  }
  if (front > 0) {
    for (const row of sides) {
      g.use(16, row > 0 ? 9.5 : 10)
      for (let j = 0; j < 8; j++) {
        const a = (j - 3.5) * 0.212,
          z = front - 0.0038 - 0.019 * (1 - cos(a))
        g.at(sin(a) * 0.019, lip + (row > 0 ? 0.0021 : -0.00345), z, a, () => {
          g.ball(j === 0 || j === 7 ? 'baa787' : 'ddccaf', 0, 0, 0, 0.00209, 0.00325, 0.00162, 6, 4)
        })
      }
    }
    g.use(16, 10).ball('8b3d3f', 0, lip - 0.005, front - 0.011, 0.012, 0.0036, 0.007, 10, 5)
  }
  for (const s of sides) {
    if (d.stud && d.female) {
      const loop: P[] = []
      for (let i = 0; i <= 12; i++)
        loop.push([
          s * (0.049 + 0.002 * sin((i * tau) / 12)),
          1 + 0.009 * cos((i * tau) / 12),
          0.004 + 0.006 * sin((i * tau) / 12),
        ])
      g.use(M.metal, B.head).seam('ca9e62', loop, 0.00092)
    }
    if (d.cut === 'camp' || d.cut === 'flannel' || d.cut === 'jacket' || d.cut === 'vest') {
      // French seams, a pocket flap and a pinned metal snap.
      const fit = (x: number, y: number, dz = 0.003): P => [x * s, y, g.fitted(x * s, y, 0.059, dz)]
      const shade = tone(d.top, 0.72)
      g.use(M.trim, B.chest)
      const xy = [
        [0.028, 0.843],
        [0.087, 0.843],
        [0.087, 0.79],
        [0.057, 0.781],
        [0.028, 0.79],
      ]
      g.face(
        shade,
        xy.map(([x, y]) => fit(x, y)),
      )
      const corners = xy.map(([x, y]) => fit(x, y, 0.0045))
      g.seam(tone(d.top, 1.26), corners, 0.00089)
      g.face(tone(d.top, 1.17), [
        fit(0.027, 0.846, 0.007),
        fit(0.088, 0.846, 0.007),
        fit(0.085, 0.831, 0.007),
        fit(0.057, 0.822, 0.007),
        fit(0.029, 0.831, 0.007),
      ])
      g.use(M.metal).ball('ac926a', ...fit(0.057, 0.833, 0.009), 0.0032, 0.003, 0.0015, 6, 4)
    }
    // Cut the shoulder seams against the finished shirt surface.
    if (!d.tank && !d.bag) {
      const rows: P[] = []
      for (let i = 0; i <= 8; i++) {
        const x = s * (0.038 + i * 0.009),
          y = 0.937 - i * 0.005
        rows.push([x, y, g.fitted(x, y, 0.021, 0.0012)])
      }
      g.use(M.trim, B.chest).seam(tone(d.top, 0.72), rows, 0.0014)
    }
  }
}
