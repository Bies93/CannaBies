import { clamp, sin } from './geo'
import type { Outfit } from './guestWardrobe'
import type { Figure } from './guestForm'

// Twelve compatible adult head shapes. UVs, per-corner indexing and poses
// are shared, so the crowd can mix profiles without extra rigs or draws.
let data: DataView, count: number, elements: number, indexStart: number, headStart: number
const stride = 13
export function loadFaces(bytes: DataView) {
  data = bytes
  count = data.getUint16(0, true)
  elements = data.getUint16(2, true)
  indexStart = 4 + count * 5
  headStart = indexStart + elements * 2
  if (headStart + count * stride * 12 !== data.byteLength) throw new Error('Unvollständige Kopfdaten')
}
const mapping = [
  0, 1, 0, 1, 2, 2, 1, 0, 2, 2, 0, 1, 1, 0, 2, 2, 1, 2, 1, 0, 2, 1, 1, 0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 1, 1, 0, 2,
  1, 2, 0, 1, 1, 2, 2, 1, 0,
]
export function fittedHead(g: Figure, d: Outfit) {
  const start = g.pos.length / 3
  const slot =
    mapping[d.i % mapping.length] * 2 +
    Number(d.female) +
    (d.i % 8 === 4 || d.i % 11 === 5 || d.i % 10 === 9 ? 6 : 0)
  const other = slot - (slot % 6) + ((slot + 2 + (d.i % 4 > 1 ? 2 : 0)) % 6)
  const weight = 0.077 + 0.241 * (0.5 + 0.5 * sin(d.i * 16.84))
  const temple = 1 + 0.038 * sin(4.371 * d.i + 0.84)
  const brow = 1 + 0.047 * sin(d.i * 11.257)
  const jaw = (d.female ? 0.943 : 1) + 0.052 * sin(79.183 * d.i)
  const bridge = 0.0031 * sin(d.i * 7.31)
  const cheekbone = 0.0026 * sin(d.i * 8.15)
  const chin = 0.0048 * sin(d.i * 1.72)
  const fixed = (p: number) => data.getInt16(p, true)
  g.complexion = parseInt(d.skin, 16)
  g.stubble = d.beard
  for (let k = 0; k < count; k++) {
    const tag = 4 + 5 * k,
      part = data.getUint8(tag)
    const p0 = headStart + stride * (slot * count + k)
    const p1 = headStart + stride * (other * count + k)
    const x = (fixed(p0) * (1 - weight) + fixed(p1) * weight) / 2e5
    const y = (fixed(p0 + 2) * (1 - weight) + fixed(p1 + 2) * weight) / 2e5
    const z = (fixed(p0 + 4) * (1 - weight) + fixed(p1 + 4) * weight) / 2e5
    const taper = clamp((0.033 - y) * 21)
    const crown = clamp((0.089 - y) * 32)
    const faceWidth = 1 + (temple + (jaw - temple) * taper - 1) * crown
    // A continuous deformation acts on both the skin and its inserts.
    const cheek = clamp(1 - Math.abs(y - 0.024) * 52) * clamp((Math.abs(x) - 0.015) * 43) * clamp(z * 30)
    const nose = clamp(1 - Math.abs(x) * 80) * clamp(1 - Math.abs(y - 0.02) * 63) * clamp((z - 0.045) * 60)
    const lower = clamp((-y - 0.004) * 43) * clamp(z * 18)
    g.pos.push(
      x * faceWidth + Math.sign(x) * cheekbone * cheek,
      1.043 + (y - 0.043) * (y < 0.043 ? brow : 1) - chin * lower,
      z + bridge * nose + chin * lower * 0.52 + cheekbone * cheek * 0.48,
    )
    for (let i = 6; i < 9; i++)
      g.norm.push((data.getInt8(p0 + i) * (1 - weight) + data.getInt8(p1 + i) * weight) / 127)
    const ambient = data.getUint8(p0 + 12)
    const group = (ambient >= 128 ? -1 : 1) * (11 + (ambient & 127) / 512)
    for (let i = 9; i < 12; i++) g.col.push(data.getInt8(p0 + i) / 3599)
    g.col.push(group)
    let u = data.getUint16(tag + 1, true) / 65535,
      v = data.getUint16(tag + 3, true) / 65535
    if (part === 0) {
      u = (((slot % 4) + u) * 384) / 2048
      v = ((Math.floor(slot / 4) + v) * 672) / 2048
    } else if (part >= 2) {
      u = (3 + u) * 0.25
      v = part === 2 ? v * 0.25 : 0.25 + (part - 3 + v) * 0.125
    }
    g.uv.push(17 + part + u * 0.75, v)
  }
  for (let k = 0; k < elements; k++) g.idx.push(start + data.getUint16(indexStart + k * 2, true))
}
