import { RenderTargetTexture } from '@babylonjs/core/Materials/Textures/renderTargetTexture'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import { Color4 } from '@babylonjs/core/Maths/math.color'
import { V, type ShaderMaterial, type Mesh } from './geo'
import type { Game } from './game'

// Near the bowl a second capture contributes moving silhouettes to the glass.
// The actors occupy the lower hemisphere plus a small band above it. A single
// equal-area projection avoids seams and six extra cube faces per frame.
export function reflectActors(game: Game, crowd: { proxy: Mesh }[]) {
  const scene = game.scene
  const origin = new V(0, 2.38, 3)
  const map = new RenderTargetTexture('Glas • Bewegung', 384, scene, {
    generateMipMaps: true,
    doNotChangeAspectRatio: true,
    samplingMode: Texture.TRILINEAR_SAMPLINGMODE,
    generateDepthBuffer: true,
    generateStencilBuffer: false,
  })
  map.wrapU = map.wrapV = Texture.CLAMP_ADDRESSMODE
  map.clearColor = new Color4(0, 0, 0, 0)
  map.renderParticles = false
  map.renderList = []
  const glass = scene.materials.find((m) => m.metadata?.pass === 'GLASS') as ShaderMaterial
  glass.setTexture('movingReflection', map)
  glass.setFloat('captureRange', 0)
  const change = (active: boolean) => {
    for (const mesh of map.renderList!) {
      const mat = mesh.material as ShaderMaterial
      mat.metadata.reflectionOrigin = active ? origin : null
      mat.setFloat('localCapture', Number(active))
    }
  }
  map.onBeforeRenderObservable.add(() => change(true))
  map.onAfterRenderObservable.add(() => change(false))
  scene.onBeforeRenderObservable.add(() => {
    const targets = scene.customRenderTargets,
      idx = targets.indexOf(map)
    const pos = game.at.mesh.position
    const radius = Math.hypot(pos.x, pos.z - 3)
    const cam = game.camera.position
    // The reflected actors are subpixel once the camera crosses the square.
    const active = game.world.detail === 3 && (cam.x * cam.x + (cam.z - 3) ** 2 < 14.6 ** 2 || radius < 5.4)
    if (!active) {
      if (idx !== -1) targets.splice(idx, 1)
      glass.setFloat('captureRange', 0)
      return
    }
    if (idx < 0) targets.push(map)
    const list = map.renderList!
    list.length = 0
    if (radius < 13.9) list.push(game.at.mesh)
    for (const { proxy } of crowd) {
      if (!proxy.isEnabled()) continue
      const p = (proxy.parent as Mesh).position
      if (p.x * p.x + (p.z - 3) ** 2 < 8.6 ** 2) list.push(proxy)
    }
    glass.setFloat('captureRange', Math.min(11, Math.max(2.2, radius)))
  })
}
