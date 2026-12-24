import { details } from './portraitDetail'
import type { Outfit } from './guestWardrobe'
import type { Figure } from './guestForm'
import { fittedHead, loadFaces } from './guestHeads'
import { fittedHair, loadHair } from './guestHair'

// A single index buffer has three sections, [medium faces | shared body |
// near faces]. Each draw selects two adjacent sections. Never re-upload
// the whole model or duplicate the body when the camera moves.
const levels: Uint16Array[] = []
export async function loadVisitors() {
  const address = (window as Window & { CB_VISITORS?: string }).CB_VISITORS ?? './models/visitors.bin'
  const res = await fetch(address)
  if (!res.ok) throw Error('Kopfmodelle konnten nicht geladen werden.')
  const buffer = await res.arrayBuffer(),
    header = new DataView(buffer)
  if (header.getUint32(0) !== 0x43424832) throw Error('Unbekannter Modelltyp')
  const face = header.getUint32(4, true),
    hair = header.getUint32(8, true)
  loadFaces(new DataView(buffer, 12, face))
  loadHair(new DataView(buffer, 12 + face, hair))
  // The variable-length, packed vertex tables do not end at a fixed alignment.
  const elements = new Uint16Array(buffer.slice(12 + face + hair))
  levels.length = 0
  for (let p = 0; p < elements.length;) {
    const n = elements[p++]
    if (n % 3 || p + n > elements.length) throw Error('Fehler in der Gesichtsgeometrie')
    levels.push(elements.subarray(p, p + n))
    p += n
  }
  if (levels.length !== 7) throw Error('Detailstufen fehlen')
}
export function attachPortrait(g: Figure, d: Outfit) {
  const main = g.idx.length
  const simple: number[] = []
  const add = (level: number) => {
    const start = g.pos.length / 3
    for (const i of levels[level]) simple.push(start + i)
  }
  add(0)
  const first = g.pos.length / 3
  fittedHead(g, d)
  const end = g.pos.length / 3
  if (d.hat === 'none') {
    add(1 + d.haircut)
    fittedHair(g, d)
  }
  details(g, d, first, end)
  g.idx = simple.concat(g.idx)
  return { nearStart: simple.length, middleCount: simple.length + main }
}
