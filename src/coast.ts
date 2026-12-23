import { atlasSpan, atlasZ } from './layout'
import { MirrorTexture } from '@babylonjs/core/Materials/Textures/mirrorTexture'
import { Plane } from '@babylonjs/core/Maths/math.plane'
import { Color4 } from '@babylonjs/core/Maths/math.color'
import { bindSky } from './surfaces'
import { paving } from './paving'
import { skyFragment } from './skyShader'
import { light } from './lighting'
import { omen } from './eventLight'
import { Geo, Scene, ShaderMaterial } from './geo'
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import '@babylonjs/core/Engines/Extensions/engine.dynamicTexture'
export function canvasTex(
  scene: Scene,
  size: number,
  name: string,
  draw: (c: CanvasRenderingContext2D) => void,
  h = size,
) {
  // Paint static decals on the CPU. Reading back a large GPU canvas for
  // the weathering pass otherwise stalls the first scene construction.
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = h
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  const tex = new DynamicTexture(name, canvas, scene, true, Texture.TRILINEAR_SAMPLINGMODE)
  tex.wrapU = tex.wrapV = Texture.CLAMP_ADDRESSMODE
  draw(context)
  tex.update(false)
  return tex
}
export function floorTex(scene: Scene) {
  const t = canvasTex(
    scene,
    scene.getEngine().getCaps().maxTextureSize >= 3072 ? 3072 : 2048,
    'Ocean Drive',
    paving,
  )
  t.anisotropicFilteringLevel = 8
  return t
}
export function shadows(
  scene: Scene,
  draw: (c: CanvasRenderingContext2D) => void,
  contact: (c: CanvasRenderingContext2D) => void,
) {
  return canvasTex(scene, 1536, 'Sonnenschatten', (c) => {
    c.fillStyle = 'white'
    c.fillRect(0, 0, 1536, 1536)
    c.save()
    c.translate(768, 768)
    c.scale(1536 / atlasSpan, 1536 / atlasSpan)
    c.translate(0, -atlasZ)
    c.fillStyle = '#303030'
    draw(c)
    c.restore()
    const copy = document.createElement('canvas')
    copy.width = copy.height = 1536
    copy.getContext('2d')!.drawImage(c.canvas, 0, 0)
    c.filter = 'blur(1.7px)'
    c.drawImage(copy, 0, 0)
    c.filter = 'none'
    const sunlight = c.getImageData(0, 0, 1536, 1536)
    const occlusion = copy.getContext('2d')!
    contact(occlusion)
    const ambient = occlusion.getImageData(0, 0, 1536, 1536)
    for (let i = 1; i < sunlight.data.length; i += 4) sunlight.data[i] = ambient.data[i]
    c.putImageData(sunlight, 0, 0)
  })
}
export function sky(scene: Scene) {
  const m = new ShaderMaterial(
    'Abendhimmel',
    scene,
    {
      vertexSource: `
 precision highp float;
 attribute vec3 position;
 uniform mat4 viewProjection;
 varying vec3 worldPos;
 void main(){worldPos=position;gl_Position=viewProjection*vec4(position,1.);}
 `,
      fragmentSource: skyFragment,
    },
    {
      attributes: ['position'],
      uniforms: ['viewProjection', 'eye', 'clock', 'lighting', 'omen'],
      samplers: ['dusk', 'waterMirror'],
    },
  )
  bindSky(m, scene)
  m.setVector4('lighting', light)
  m.setVector4('omen', omen)
  m.backFaceCulling = false
  m.onBindObservable.add(() =>
    m.setVector3('eye', scene._forcedViewPosition ?? scene.activeCamera!.globalPosition),
  )
  let g = new Geo()
  g.face(
    'ffffff',
    [
      [-124, -0.245, -124],
      [-124, -0.245, 124],
      [124, -0.245, 124],
      [124, -0.245, -124],
    ],
    [0, 1, 0],
  )
  g.box('ffffff', 0, 0, 0, 260, 260, 260)
  g.mesh(scene, 'Himmel', m).alwaysSelectAsActiveMesh = true
  return m
}
// Only the distant pier, yachts, skyline and gulls participate. One opaque
// draw is sufficient. The clear pixels let the photographed sky show through.
export function waterReflection(scene: Scene, sky: ShaderMaterial, distant: ShaderMaterial) {
  const mirror = new MirrorTexture('Ozean • Spiegelung', { width: 736, height: 414 }, scene, false)
  mirror.mirrorPlane = new Plane(0, -1, 0, -0.245)
  mirror.clearColor = new Color4(0, 0, 0, 0)
  mirror.renderParticles = false
  mirror.renderList = scene.meshes.filter((m) => m.material === distant)
  mirror.wrapU = mirror.wrapV = Texture.CLAMP_ADDRESSMODE
  sky.setTexture('waterMirror', mirror)
  return (quality: number) => {
    const targets = scene.customRenderTargets,
      index = targets.indexOf(mirror)
    if (quality === 3 && index < 0) {
      mirror.renderList = scene.meshes.filter((m) => m.material === distant)
      targets.push(mirror)
    }
    if (quality !== 3 && index >= 0) targets.splice(index, 1)
  }
}
export { horizon } from './harbour'
