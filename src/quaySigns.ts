import { type Scene, Geo, rng, shader } from './geo'
import { canvasTex } from './coast'
import { type Kit, timber } from './cityModel'
import { brass, ebony } from './cityCraft'

const names = [
  ['ASCHENRING', 'BONG BEACH  •  SÜDMARKT', '#694036'],
  ['WESTKAI', 'HAFENAMT   /   04', '#37565b'],
  ['PUMPWERK 420', 'BONG BEACH  •  WASSERWERKE', '#763a32'],
  ['ZUM ANKER', 'SPEISEN    &    GETRÄNKE', '#335a57'],
  ['TAUCHBASIS', 'AUSRÜSTUNG   •   VERLEIH', '#3d515a'],
  ['GLUT & SÖHNE', 'FRACHTKONTOR  •  SEIT 1927', '#644436'],
  ['SALZWERK', 'O S T H A F E N', '#395555'],
  ['HAVANNA', 'LAGER   05   /   IMPORT', '#745539'],
] as const
// One small weathered print atlas for the waterfront and vintage warehouse signs.
export function quaySigns(scene: Scene) {
  const letters = new Geo(),
    random = rng(87812)
  const texture = canvasTex(scene, 1024, 'Hafenschilder', (c) => {
    for (let i = 0; i < names.length; i++) {
      const [s, caption, bg] = names[i]
      c.save()
      c.translate((i % 2) * 512, Math.floor(i / 2) * 256)
      c.fillStyle = bg
      c.fillRect(0, 0, 512, 256)
      for (let j = 0; j < 7; j++) {
        c.fillStyle = j % 2 ? '#2a231c21' : '#dbc6a714'
        c.fillRect(0, j * 37, 512, 36)
        c.fillStyle = '#1f171857'
        c.fillRect(0, j * 37 - 2, 512, 2)
      }
      c.lineWidth = 4
      c.strokeStyle = '#c39865'
      c.strokeRect(12, 13, 488, 230)
      c.lineWidth = 1.5
      c.strokeRect(18, 19, 476, 218)
      c.fillStyle = '#ffe3ac'
      c.font = 'italic 900 106px "Barlow Condensed"'
      c.textAlign = 'center'
      c.save()
      c.translate(256, 154)
      c.scale(433 / c.measureText(s).width, 1.34)
      c.shadowColor = '#221e1d'
      c.shadowOffsetY = 5
      c.fillText(s, 0, 0)
      c.restore()
      c.font = '700 28px Barlow'
      c.fillStyle = '#e2bd82'
      c.fillText(caption, 256, 207, 419)
      for (let j = 0; j < 5100; j++) {
        c.fillStyle = j % 7 ? '#24170e37' : bg
        c.fillRect(random() * 512, random() * 256, random() * 4 + 0.4, random() * 2 + 0.35)
      }
      c.restore()
    }
  })
  texture.anisotropicFilteringLevel = 8
  const paint = shader(scene, 'Bemalte Hafenplanken', 'PRINT', texture)
  function sign(kit: Kit, i: number, x: number, y: number, z: number, w: number, h: number) {
    const { g, mid } = kit
    g.paint(timber, () => g.box(ebony, x, y, z + 0.055, w + 0.168, h + 0.127, 0.103))
    const u = (i % 2) * 0.5,
      v = (i >> 1) * 0.25
    const l = x - w * 0.5,
      r = x + w * 0.5,
      b = y - h * 0.5,
      t = y + h * 0.5
    const target = kit.extraSigns ? new Geo() : letters
    target.face(
      'ffffff',
      [g.point([l, b, z]), g.point([r, b, z]), g.point([r, t, z]), g.point([l, t, z])],
      g.dir([0, 0, -1]),
      [u + 0.002, v + 0.247, u + 0.498, v + 0.247, u + 0.498, v + 0.003, u + 0.002, v + 0.003],
    )
    if (kit.extraSigns) {
      const mesh = target.mesh(scene, 'Hafen • Schild', paint)
      mesh.freezeWorldMatrix()
      kit.extraSigns.push(mesh)
    }
    for (const a of [l + 0.073, r - 0.073])
      for (const q of [b + 0.077, t - 0.077]) mid.plumb(brass, a, q, z - 0.014, 0.019, 0.042, 0.019, 6)
  }
  function finish() {
    letters.mesh(scene, 'Hafen • Emaille', paint).freezeWorldMatrix()
  }
  return { sign, finish }
}
export type QuaySigns = ReturnType<typeof quaySigns>
