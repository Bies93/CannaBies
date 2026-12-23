import { Figure, joint } from './guestForm'
import type { Outfit } from './guestWardrobe'

// Hair uses the unused strip of faces.webp. These six small meshes all
// share the guest's own draw call, gait, head turns and hair colour.
let data: DataView
const u16 = (k: number) => data.getUint16(k, true)
const i16 = (k: number) => data.getInt16(k, true)
const styles: { start: number; count: number; idx: number; total: number }[] = []
export function loadHair(bytes: DataView) {
  data = bytes
  styles.length = 0
  for (let p = 0; p < data.byteLength;) {
    const count = u16(p),
      total = u16(p + 2)
    const start = p + 4,
      idx = start + count * 13
    styles.push({ start, count, idx, total })
    p = idx + total * 2
  }
  if (styles.length !== 6) throw Error('Fehlende Frisuren')
}
export function fittedHair(g: Figure, d: Outfit) {
  const hair = d.haircut
  const { start, count, idx, total } = styles[hair]
  const first = g.pos.length / 3
  const x0 = 1536 + (hair % 2) * 256,
    y0 = 1024 + Math.floor(hair / 2) * 256
  const side = d.i % 4 === 0 ? -1 : 1
  for (let k = 0; k < count; k++) {
    const p = start + 13 * k,
      x = i16(p) / 1e5,
      y = 1 + i16(p + 2) / 1e5,
      z = i16(p + 4) / 1e5
    g.use(22, (hair === 0 && z < -0.081) || (hair === 1 && y < 1.014) ? joint.hair : joint.head)
    g.v(
      [side * x, y, z],
      [(side * data.getInt8(p + 6)) / 127, data.getInt8(p + 7) / 127, data.getInt8(p + 8) / 127],
      d.locks,
      (x0 + 1 + (254 * u16(p + 9)) / 65535) / 2048,
      (y0 + 1 + (254 * u16(p + 11)) / 65535) / 2048,
    )
  }
  for (let k = 0; k < total; k++) g.idx.push(first + u16(idx + k * 2))
}
