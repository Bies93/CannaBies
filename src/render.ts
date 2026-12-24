import { ReflectionProbe } from '@babylonjs/core/Probes/reflectionProbe'
import { RenderTargetTexture } from '@babylonjs/core/Materials/Textures/renderTargetTexture'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import { Frustum } from '@babylonjs/core/Maths/math.frustum'
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh'
import { Color4 } from '@babylonjs/core/Maths/math.color'
import { ShaderMaterial, vertexProgram } from './geo'
import { omen } from './eventLight'
import { light } from './lighting'
import type { Game } from './game'
import { silhouette } from './guestSilhouette'
import { Finish } from './finish'
import { reflectActors } from './glassCapture'

const shadowWrite = `
 precision highp float;
 varying vec3 W;
 #ifdef EVERGREEN
 varying vec2 U;
 varying float surface;
 uniform sampler2D tex;
 #endif
 void main(){
  #ifdef EVERGREEN
  if(surface>47.5 && texture2D(tex,U).a<.405)discard;
  #endif
  float height=clamp(W.y/24.,0.,.999);
  vec2 enc=fract(vec2(1.,255.)*height);
  gl_FragColor=vec4(enc.x-enc.y/255.,enc.y,smoothstep(.003,.026,W.y),1.);
 }
`
export class Cinema {
  private map: RenderTargetTexture
  private permanent: RenderTargetTexture
  private panorama: ReflectionProbe
  finish: Finish
  private casters: ShaderMaterial[] = []
  detail = 0
  constructor(public game: Game) {
    const scene = game.scene
    this.finish = new Finish(game)
    // Orthographic pass. The original vertex animation runs on the same poses.
    const buffer = (name: string) =>
      new RenderTargetTexture(name, 64, scene, {
        generateMipMaps: false,
        doNotChangeAspectRatio: true,
        samplingMode: Texture.BILINEAR_SAMPLINGMODE,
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
      if (!['ACTOR', 'TOWN', 'PROP', 'BOWL', 'RUBBLE'].includes(mode)) continue
      const person = people.find((a) => a.mesh === mesh)
      if (!person && mode === 'ACTOR') continue
      const tree = mat === game.world.christmas.firMaterial
      const shadowKey = tree ? 'EVERGREEN' : mode
      let caster = staticSets.get(shadowKey)
      if (!caster) {
        const defines = ['#define OCCLUSION']
        if (tree) defines.push('#define EVERGREEN')
        if (mode === 'ACTOR' && mesh.name === 'Held') defines.push('#define HERO')
        if (mode === 'ACTOR' || mode === 'TOWN' || mode === 'RUBBLE') defines.push('#define ' + mode)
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
              'omen',
              'leftLeg',
              'rightLeg',
              'stepMix',
              'acting',
              'wear',
              'gripTarget',
              'strokePose',
            ],
            samplers: tree ? ['tex'] : [],
            defines,
          },
        )
        if (tree) caster.setTexture('tex', game.world.christmas.firSheet)
        caster.backFaceCulling = false
        caster.setVector4('lighting', light)
        caster.setVector4('omen', omen)
        if (person) {
          caster.setVector4('pose', person.pose)
          caster.setVector4('motion', person.motion)
          caster.setVector4('rig', person.rig)
          if (mesh.name === 'Held') {
            caster.setVector4('gripTarget', game.grip.target)
            caster.setVector4('strokePose', game.combat.pose)
          }
          if ('feet' in person) {
            const feet = (person as (typeof game.guests)[number]).feet
            caster.setVector4('leftLeg', feet.left.angles)
            caster.setVector4('rightLeg', feet.right.angles)
            caster.setVector4('stepMix', feet.body)
            const visitor = person as (typeof game.guests)[number]
            caster.setArray4('doll', visitor.skin)
            caster.setVector4('acting', visitor.life.acting)
            caster.setVector4('wear', visitor.life.wear)
          }
        } else if (mode === 'RUBBLE') caster.setVector4('pose', mesh.metadata.rupture)
        else staticSets.set(shadowKey, caster)
        this.casters.push(caster)
      }
      const fixed = mode === 'TOWN'
      const target = fixed ? this.permanent : this.map
      const body = shadows.get(mesh as (typeof game.guests)[number]['mesh']) ?? mesh
      target.renderList!.push(body)
      target.setMaterialForRendering(body, caster)
    }
    // The moving shadow pass sees the whole island from above. Reject only
    // freely walking guests whose complete shadow misses the player's view.
    // Thrown bodies, tall palms, the hero and props may cast much farther.
    const silhouettes = new Map<AbstractMesh, (typeof crowd)[number]['n']>(
      crowd.map(({ proxy, n }) => [proxy, n]),
    )
    const loose = new Set<AbstractMesh>(game.props.bodies.map((b) => b.mesh))
    const planes = Frustum.GetPlanes(game.camera.getTransformationMatrix())
    const casters: AbstractMesh[] = []
    this.map.getCustomRenderList = (_, list) => {
      if (!list) return null
      Frustum.GetPlanesToRef(game.camera.getTransformationMatrix(), planes)
      casters.length = 0
      for (const m of list) {
        const n = silhouettes.get(m)
        if (
          loose.has(m) &&
          (!m.isEnabled() ||
            planes.some((plane) => plane.dotCoordinate(m.position) < -(1.14 + 1.61 * m.position.y)))
        )
          continue
        if (n?.mode === 'free') {
          const p = n.mesh.position
          // The longest sunset shadow reaches 1.59 times the caster height.
          if (planes.some((plane) => plane.dotCoordinate(p) < -2.7)) continue
        }
        casters.push(m)
      }
      return casters
    }
    // Give the depth buffer a chance to reject expensive fragments. In
    // particular, most of the procedural sea is behind opaque paving. Keep
    // materials together and leave transparent glass/particle sorting alone.
    const drawOrder = new Map<AbstractMesh, number>()
    for (const mesh of scene.meshes) {
      const pass = mesh.material?.metadata?.pass
      const group =
        mesh.name === 'Himmel'
          ? 8
          : pass === 'COAST'
            ? 7
            : pass === 'PRINT'
              ? 5
              : pass === 'FLOOR'
                ? 4
                : pass === 'TOWN'
                  ? 3
                  : pass === 'ACTOR' && mesh.name !== 'Held'
                    ? 2
                    : 1
      drawOrder.set(mesh, group)
    }
    scene.setRenderingOrder(0, (a, b) => (drawOrder.get(a.getMesh()) ?? 1) - (drawOrder.get(b.getMesh()) ?? 1))
    // Rebuild only the shadow atlas after a collapse. Keep the six-sided
    // dusk reflection cached during play to avoid a full-scene hitch.
    let revision = game.town.version,
      shadowAt = -1
    scene.onBeforeRenderObservable.add(() => {
      if (revision !== game.town.version) {
        revision = game.town.version
        if (shadowAt < 0) shadowAt = performance.now() + 42
      }
      if (shadowAt >= 0 && performance.now() >= shadowAt) {
        this.permanent.resetRefreshCounter()
        shadowAt = -1
      }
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
        const dissolving = n.dissolve.w > 0
        if (proxy.isEnabled() === dissolving) proxy.setEnabled(!dissolving)
        n.feet.update(n.pose, n.motion.x, n.rig, n.life.acting.y, n.life.rhythm)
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
            n.mode === 'caught' ||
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
