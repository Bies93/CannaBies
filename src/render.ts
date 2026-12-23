import { ReflectionProbe } from '@babylonjs/core/Probes/reflectionProbe'
import { RenderTargetTexture } from '@babylonjs/core/Materials/Textures/renderTargetTexture'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import { Color4 } from '@babylonjs/core/Maths/math.color'
import { ShaderMaterial, vertexProgram } from './geo'
import { light } from './lighting'
import type { Game } from './game'
import { silhouette } from './guestSilhouette'
import { Finish } from './finish'
import { reflectActors } from './glassCapture'

const shadowWrite = `
 precision highp float;
 varying vec3 W;
 void main(){
  float height=clamp(W.y/24.,0.,.999);
  vec2 enc=fract(vec2(1.,255.)*height);
  gl_FragColor=vec4(enc.x-enc.y/255.,enc.y,0.,1.);
 }
`
export class Cinema {
  private map: RenderTargetTexture
  private permanent: RenderTargetTexture
  private panorama: ReflectionProbe
  finish: Finish
  private casters: ShaderMaterial[] = []
  setting = 'auto'
  detail = 0
  constructor(public game: Game) {
    const scene = game.scene
    this.finish = new Finish(game)
    // Orthographic pass. The original vertex animation runs on the same poses.
    const buffer = (name: string) =>
      new RenderTargetTexture(name, 64, scene, {
        generateMipMaps: false,
        doNotChangeAspectRatio: true,
        samplingMode: Texture.NEAREST_SAMPLINGMODE,
        generateDepthBuffer: true,
        generateStencilBuffer: false,
      })
    this.map = buffer('Sonne • Bewegung')
    this.permanent = buffer('Sonne • Architektur')
    this.permanent.refreshRate = RenderTargetTexture.REFRESHRATE_RENDER_ONCE
    for (const map of [this.permanent, this.map]) {
      map.clearColor = new Color4(0, 0, 0, 1)
      map.renderParticles = false
      map.renderList = []
    }
    const people = [...game.hero, ...game.guests]
    const probe = (this.panorama = new ReflectionProbe('Platzspiegelung', 640, scene, true, false))
    probe.position.set(0, 2.38, 3)
    probe.refreshRate = RenderTargetTexture.REFRESHRATE_RENDER_ONCE
    probe.cubeTexture.renderParticles = false
    probe.cubeTexture.renderList = scene.meshes.filter((mesh) => {
      const pass = mesh.material?.metadata?.pass
      if (mesh.name.startsWith('Glaskunst')) return false
      return mesh.name === 'Himmel' || ['COAST', 'FLOOR', 'TOWN', 'PRINT'].includes(pass)
    })
    // Never sample the cube texture while rendering its six faces.
    const { streets, streetsInGlass } = game.world
    streetsInGlass.setTexture('sundial', this.map)
    streetsInGlass.setTexture('architecture', this.permanent)
    probe.cubeTexture.setMaterialForRendering(
      probe.cubeTexture.renderList.filter((m) => m.material === streets),
      streetsInGlass,
    )
    streets.setTexture('seafront', probe.cubeTexture)
    for (const mat of scene.materials)
      if (mat.metadata?.pass === 'GLASS') (mat as ShaderMaterial).setTexture('seafront', probe.cubeTexture)
    scene.customRenderTargets.push(probe.cubeTexture)
    const staticSets = new Map<string, ShaderMaterial>()
    const crowd = game.guests.map((n) => ({
      n,
      visible: n.mesh.layerMask,
      proxy: silhouette(n.id).mesh(scene, 'Ferne • Strandgast', n.mat),
    }))
    const shadows = new Map(
      crowd.map(({ n, proxy }) => {
        proxy.parent = n.mesh
        proxy.layerMask = 0
        return [n.mesh, proxy] as const
      }),
    )
    reflectActors(game, crowd)
    for (const mesh of scene.meshes.slice()) {
      const mat = mesh.material as ShaderMaterial
      const mode = mat?.metadata?.pass
      if (mode === undefined) continue
      if (['TOWN', 'FLOOR', 'ACTOR', 'PROP', 'PRINT', 'BOWL'].includes(mode)) {
        mat.setTexture('sundial', this.map)
        mat.setTexture('architecture', this.permanent)
      }
      if (!['ACTOR', 'TOWN', 'PROP', 'BOWL'].includes(mode)) continue
      const person = people.find((a) => a.mesh === mesh)
      if (!person && mode === 'ACTOR') continue
      let caster = staticSets.get(mode)
      if (!caster) {
        const defines = ['#define OCCLUSION']
        if (mode === 'ACTOR' && mesh.name === 'Held') defines.push('#define HERO')
        if (mode === 'ACTOR' || mode === 'TOWN') defines.push('#define ' + mode)
        caster = new ShaderMaterial(
          'Schatten · ' + mesh.name,
          scene,
          { vertexSource: vertexProgram, fragmentSource: shadowWrite },
          {
            attributes: ['position', 'normal', 'uv', 'color'],
            uniforms: [
              'world',
              'clock',
              'motion',
              'pose',
              'rig',
              'lighting',
              'leftLeg',
              'rightLeg',
              'stepMix',
              'gripTarget',
            ],
            defines,
          },
        )
        caster.backFaceCulling = false
        caster.setVector4('lighting', light)
        if (person) {
          caster.setVector4('pose', person.pose)
          caster.setVector4('motion', person.motion)
          caster.setVector4('rig', person.rig)
          if (mesh.name === 'Held') caster.setVector4('gripTarget', game.grip.target)
          if ('feet' in person) {
            const feet = (person as (typeof game.guests)[number]).feet
            caster.setVector4('leftLeg', feet.left.angles)
            caster.setVector4('rightLeg', feet.right.angles)
            caster.setVector4('stepMix', feet.body)
            caster.setArray4('doll', (person as (typeof game.guests)[number]).skin)
          }
        } else staticSets.set(mode, caster)
        this.casters.push(caster)
      }
      const fixed = mode === 'TOWN' && !mesh.name.startsWith('Platzpalme')
      const target = fixed ? this.permanent : this.map
      const body = shadows.get(mesh as (typeof game.guests)[number]['mesh']) ?? mesh
      target.renderList!.push(body)
      target.setMaterialForRendering(body, caster)
    }
    scene.onBeforeRenderObservable.add(() => {
      if (this.detail > 1) for (const m of this.casters) m.setFloat('clock', game.clock)
      // Keep features that actually resolve on screen. Hysteresis prevents
      // frequent switches when a guest is near the pixel threshold.
      const cam = game.camera,
        eye = cam.position
      const pixel = scene.getEngine().getRenderHeight() / (2 * Math.tan(cam.fov * 0.5))
      const limit = this.detail === 3 ? 32 : this.detail === 2 ? 54 : 69
      const portrait = this.detail === 3 ? 89 : this.detail === 2 ? 141 : 167
      for (const { n, proxy, visible } of crowd) {
        if (!n.mesh.isEnabled()) continue
        n.feet.update(n.pose, n.motion.x, n.rig)
        const p = n.mesh.position
        const dist2 = (eye.x - p.x) ** 2 + (eye.y - p.y - 0.35) ** 2 + (eye.z - p.z) ** 2
        const far =
          n.mode === 'free' &&
          dist2 > ((pixel * 1.14 * n.size) / (n.mesh.layerMask ? limit * 0.927 : limit * 1.078)) ** 2
        n.mesh.layerMask = far ? 0 : visible
        proxy.layerMask = far ? visible : 0
        if (!far) {
          const draw = n.mesh.subMeshes[0]
          const near =
            dist2 < ((pixel * 1.14 * n.size) / (draw.indexStart ? portrait * 0.928 : portrait * 1.072)) ** 2
          draw.indexStart = near ? n.nearStart : 0
          draw.indexCount = near ? n.mesh.getTotalIndices() - n.nearStart : n.middleCount
        }
      }
    })
  }
  refreshReflections() {
    this.panorama.cubeTexture.resetRefreshCounter()
    this.permanent.resetRefreshCounter()
  }
  setLight(name: string) {
    this.game.world.setLook(this.setting === 'auto' ? name !== 'sunset' : this.setting === 'urban')
    this.refreshReflections()
    light.x = name === 'night' ? 1 : 0
    light.y = name === 'day' ? 1 : 0
    this.map.resetRefreshCounter()
  }
  setLevel(level: number) {
    if (this.detail === level) return
    const scene = this.game.scene
    this.detail = level
    this.finish.set(level > 2)
    const size =
      level === 3 ? Math.min(scene.getEngine().getCaps().maxTextureSize, 3072) : level === 2 ? 1280 : 64
    light.z = level
    light.w = 1 / size
    const targets = scene.customRenderTargets
    for (const map of [this.map, this.permanent]) {
      if (map.getSize().width !== size) map.resize(size)
      const idx = targets.indexOf(map)
      if (level > 1 && idx < 0) targets.unshift(map)
      if (level <= 1 && idx >= 0) targets.splice(idx, 1)
    }
    this.map.refreshRate = 1
    this.game.world.setDetail(level)
    this.refreshReflections()
  }
}
