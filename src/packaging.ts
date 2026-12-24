import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import { type Geo, type Scene, type P, rng, tau, sin, cos } from './geo'

// One mipmapped print sheet covers shelf stock, the sign, labels and gift tags.
// UVs belong to the triangles, so they also stay on the fractured cabinet.
const sheets = new WeakMap<Scene, Texture>()
export function packaging(scene: Scene) {
  const old = sheets.get(scene)
  if (old) return old
  const page = document.createElement('canvas')
  page.width = page.height = 1024
  const c = page.getContext('2d')!,
    random = rng(4617)
  const cream = '#f9e4b7',
    gold = '#ecb15c',
    navy = '#102834'
  function box(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function disc(x: number, y: number, r: number, color: string) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    c.fill()
  }
  function title(t: string, x: number, y: number, sz: number, w: number, ink: string, fancy = false) {
    c.font = fancy ? sz + 'px Yellowtail' : 'italic 900 ' + sz + 'px "Barlow Condensed"'
    c.fillStyle = ink
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(t, x, y, w)
  }
  for (let i = 0; i < 2; i++) {
    c.save()
    c.translate(0, i * 256)
    const ink = i ? '#0c514c' : '#872717',
      base = i ? '#e7e6be' : cream
    box(0, 0, 1024, 256, base)
    for (let j = 0; j < 35; j++) box(j * 30, 0, 1.3, 256, '#92471619')
    for (const y of [5, 236]) box(0, y, 1024, 14, ink)
    for (const y of [25, 226]) box(0, y, 1024, 4, gold)
    for (const x of [256, 768]) {
      disc(x, 128, 124, ink)
      disc(x, 128, 118, gold)
      disc(x, 128, 112, ink)
      disc(x, 91, 54, base)
      disc(x, 91, 47, gold)
      for (let j = 0; j < 4; j++) box(x - 50, 86 + 9 * j, 100, 4, ink)
      title('★', x - 148, 133, 44, 55, ink)
      title('★', x + 148, 133, 44, 55, ink)
      box(x - 134, 98, 268, 69, ink)
      title(i ? 'High Tide' : 'Sundown', x, 127, 74, 249, base, true)
      title(i ? 'COASTAL LIME' : 'BEACH LAGER', x, 189, 25, 142, gold)
      title('BONG BEACH', x, 60, 14, 78, ink)
    }
    for (const x of [54, 464, 564, 976]) {
      title('330 ML', x, 108, 21, 50, ink)
      title('★  420  ★', x, 145, 16, 63, ink)
    }
    for (let j = 0; j < 49; j++) box(479 + j * 1.35, 171, random() * 1.8, 28, ink)
    c.restore()
  }
  for (let i = 0; i < 4; i++) {
    const x = i * 256
    const color = ['#dd6b1f', '#168b71', '#f5d490', '#c73032'][i]
    const ink = i === 2 ? navy : cream
    box(x, 512, 256, 256, color)
    for (let k = 0; k < 12; k++) box(x + 22 * k, 512, 3, 256, '#ffecb11e')
    disc(x + 128, 594, 48, ink)
    disc(x + 128, 594, 40, gold)
    for (let k = 0; k < 5; k++) box(x + 90, 586 + k * 9, 76, 6, color)
    title(['MANGO', 'LIME', 'SODA', 'COLA'][i], x + 128, 669, 63, 106, ink)
    title('BONG BEACH', x + 128, 718, 19, 108, ink)
    box(x, 742, 256, 6, ink)
  }
  box(0, 768, 1024, 132, '#0c414a')
  title('★   ICE  COLD   ★', 512, 826, 122, 930, '#c7fcfc')
  for (const y of [775, 889]) box(9, y, 1006, 3, gold)
  box(0, 900, 1024, 124, cream)
  for (let i = 0; i < 4; i++) {
    const x = i * 256
    title(['2.50', '1.25', '2.00', '★ 420 ★'][i], x + 128, 965, 92, 232, navy)
  }
  const pixels = c.getImageData(0, 0, 1024, 1024).data
  for (let j = 0; j < pixels.length; j += 4) {
    const f = (random() - 0.5) * 25 - (random() < 0.018 ? 49 : 0)
    pixels[j] += f
    pixels[j + 1] += f
    pixels[j + 2] += f
  }
  const tex = RawTexture.CreateRGBATexture(
    new Uint8Array(pixels.buffer),
    1024,
    1024,
    scene,
    true,
    false,
    Texture.TRILINEAR_SAMPLINGMODE,
  )
  tex.name = 'Bong Beach · Siebdruck'
  tex.anisotropicFilteringLevel = 4
  sheets.set(scene, tex)
  return tex
}

export function printPanel(g: Geo, x: number, y: number, z: number, w: number, h: number, slot = -1) {
  const l = x - w * 0.5,
    r = x + w * 0.5,
    b = y - h * 0.5,
    t = y + h * 0.5
  const u = slot < 0 ? 0.003 : (slot * 256 + 3) / 1024,
    U = u + (slot < 0 ? 0.994 : 250 / 1024)
  const v = slot < 0 ? 770 / 1024 : 902 / 1024,
    V = slot < 0 ? 898 / 1024 : 1022 / 1024
  const old = g.bone
  g.bone = slot < 0 ? 37 : 36
  g.face(
    'ffffff',
    [
      [l, b, z],
      [r, b, z],
      [r, t, z],
      [l, t, z],
    ],
    [0, 0, -1],
    [u, V, U, V, U, v, u, v],
  )
  g.bone = old
}

export function labelWrap(
  g: Geo,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  index: number,
  can = false,
  sides = can ? 12 : 48,
) {
  const old = g.bone
  g.bone = 36
  const u0 = can ? (index * 256 + 2) / 1024 : 0.002,
    v0 = can ? 0.502 : index * 0.25 + 0.002
  for (let i = 0; i <= sides; i++) {
    const t = i / sides,
      a = t * tau - (can ? Math.PI : Math.PI * 0.5)
    const n: P = [sin(a), 0, -cos(a)]
    const k = g.pos.length / 3
    for (const j of [0, 1])
      g.v(
        [x + r * n[0], y + (j - 0.5) * h, z + r * n[2]],
        n,
        'ffffff',
        u0 + t * (can ? 0.246 : 0.996),
        v0 + (1 - j) * 0.246,
      )
    if (i) g.idx.push(k - 2, k, k + 1, k - 2, k + 1, k - 1)
  }
  g.bone = old
}
