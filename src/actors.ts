export { tourist } from './actorTourist'
export { heroGeometry } from './actorHero'
import { side as pair } from './actorForm'
import { surfaceTexture } from './surfaces'
import { Figure } from './guestForm'
import { heroTexture } from './heroTexture'
import { HeroModel } from './heroModel'
import { heroRig } from './heroSkeleton'
import { Geo, pi, sin, cos, tone, Vector4, shader, Scene, type P } from './geo'
import type { Texture } from '@babylonjs/core/Materials/Textures/texture'
function leaflet(
  g: Geo,
  x: number,
  y: number,
  z: number,
  angle: number,
  w: number,
  h: number,
  c: string,
  teeth = 9,
) {
  const pt = (a: number, b: number, d: number): P => [
    x + w * a * cos(angle) + b * h * sin(angle),
    y + b * h * cos(angle) - a * w * sin(angle),
    z + d * w,
  ]
  for (let s of pair) {
    let last = pt(0, 0, 0)
    for (let i = 1; i <= teeth * 2; i++) {
      const t = i / (teeth * 2),
        wide = Math.pow(sin(t * pi), 0.78) * (1.14 - t * 0.38) * (i % 2 ? 1 : 0.73)
      let cur = pt(s * wide, t, -0.12 * wide),
        mid = pt(0, t, 0.21 * sin(pi * t)),
        prev = pt(0, t - 0.5 / teeth, 0.21 * sin(pi * (t - 0.5 / teeth)))
      g.face(tone(c, (s < 0 ? 1.03 : 0.89) * (0.8 + 0.35 * t)), [last, cur, mid, prev], [0.36 * s, 0.28, 0.9])
      if (i % 2 && teeth > 5)
        g.rod('b9e734', pt(0, t - 0.065, 0.22 * sin(pi * t)), cur, w * 0.024, w * 0.005, 4, false)
      last = cur
    }
  }
  g.rod('d4ec46', pt(0, 0, 0.02), pt(0, 0.51, 0.23), w * 0.075, w * 0.04, 6)
  g.rod('c3e448', pt(0, 0.51, 0.23), pt(0, 1, 0), w * 0.04, 0, 5)
}
export function weed(g: Geo, x: number, y: number, z: number, size: number, c = '57ce43', detail = 4) {
  for (let j = -3; j <= 3; j++)
    leaflet(
      g,
      x,
      y,
      z - Math.abs(j) * 0.016 * size,
      j * 0.492,
      (0.145 - Math.abs(j) * 0.017) * size,
      (1 - 0.16 * Math.abs(j)) * size,
      c,
      detail,
    )
}
export function actor(scene: Scene, g: Geo, shade: Texture, player = false) {
  const mat = shader(scene, player ? 'Held' : 'Gast', 'ACTOR', undefined, shade)
  if (player) mat.setTexture('heroMap', heroTexture(scene))
  else if (g instanceof Figure) {
    const c = g.complexion
    mat.setTexture('heroMap', surfaceTexture(scene, 'faces.webp'))
    mat.setVector4(
      'complexion',
      new Vector4((c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255, Number(g.stubble)),
    )
  }
  const rig = player
    ? new Vector4(...heroRig(g instanceof HeroModel && g.leaf, g instanceof HeroModel && g.towel))
    : new Vector4(0.585, 0.317, 0.918, 0.154)
  mat.setVector4('rig', rig)
  const pose = new Vector4(0, 0, 0, 0)
  mat.setVector4('pose', pose)
  const motion = new Vector4(0, 0, 0, 0)
  mat.setVector4('motion', motion)
  const mesh = g.mesh(scene, player ? 'Held' : 'Strandgast', mat)
  mesh.alwaysSelectAsActiveMesh = player
  return { mesh, pose, mat, motion, rig, tiers: g instanceof HeroModel ? g.tiers : [] }
}
