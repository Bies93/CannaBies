import { bounds, pierEdge } from './layout'
import { palmTrunk } from './cityGarden'
import { setWinterLight } from './lighting'
import { sleigh } from './sleigh'
import type { Town } from './physics'
import type { Game } from './game'
import type { Mesh, Scene, ShaderMaterial, P } from './geo'
import { sin, cos, shader } from './geo'
import { firTexture } from './firTexture'
import { omen } from './eventLight'
import { partition, type Structure } from './fracture'
import { Model } from './cityModel'
import { snowfall } from './snowfall'
import { fir, garland, wreathBase, snowman, wreath, lamp, type Spark } from './holidayModels'

type Decoration = { owners: Structure[]; indices: number[]; sparks: Spark[] }
type Variant = Pick<Structure, 'meshes' | 'sections' | 'walls'>
export class Christmas {
  enabled = false
  private flakes: ReturnType<typeof snowfall>
  readonly flight: ReturnType<typeof sleigh>
  private versions: { object: Structure; summer: Variant; winter: Variant }[] = []
  private decor: Decoration[] = []
  private lights: Spark[] = []
  private mesh: Mesh
  private version = -1
  private buffer: Uint32Array
  private installed: Decoration[] = []
  readonly firMaterial: ShaderMaterial
  readonly firSheet: ReturnType<typeof firTexture>
  constructor(
    scene: Scene,
    streets: ShaderMaterial,
    objects: Structure[],
    private town: Town,
  ) {
    this.firSheet = firTexture(scene)
    this.firMaterial = shader(scene, 'Küstentannen', 'TOWN', this.firSheet)
    // Only the six trees require cutout foliage. Their timber and needles
    // have no mirror surfaces, so they can render directly into the probe.
    this.firMaterial.options.defines.push('#define EVERGREEN', '#define REFLECTION_PASS')
    this.flight = sleigh(scene)
    this.flakes = snowfall(scene)
    this.flakes.mesh.setEnabled(false)
    const group = new Model()
    const add = (owners: Structure[], paint: (g: Model, s: Spark[]) => void) => {
      const start = group.idx.length,
        sparks: Spark[] = []
      paint(group, sparks)
      this.decor.push({ owners, sparks, indices: group.idx.slice(start) })
    }
    const pair = (kind: string, z: number) => objects.filter((s) => s.kind === kind && s.walls[0].z === z)
    for (const object of objects) {
      const o = object.walls[0],
        x = o.x,
        z = o.z
      if ((object.kind === 'palm' && (z === 8.86 || z === -32.67 || z === -18.96)) || object.kind === 'pot') {
        const sparks: Spark[] = []
        const model = object.kind === 'pot' ? snowman(o) : fir(o, sparks)
        const sections = partition(model, object.kind, o)
        const replacement = model.mesh(
          scene,
          object.kind === 'pot' ? 'Schneemann 1' : 'Weihnachtstanne 1',
          object.kind === 'pot' ? streets : this.firMaterial,
        )
        replacement.freezeWorldMatrix()
        replacement.setEnabled(false)
        const summer = { meshes: object.meshes, sections: object.sections, walls: object.walls }
        const walls =
          object.kind === 'pot'
            ? [
                { ...o, w: 0, d: 0, r: 0.47, h: 1.75 },
                { ...o, w: 0.51, d: 1.161, h: 0.37 },
              ]
            : object.walls
        this.versions.push({ object, summer, winter: { meshes: [replacement], sections, walls } })
        this.decor.push({ owners: [object], indices: [], sparks })
      }
      if (object.kind === 'palm' && z === -3.54) {
        // The plaza palms have a fixed lean. Follow their actual trunk profile.
        const { ring } = palmTrunk(x, z, o.h, 0)
        add([object], (g, s) => {
          let prev: P | undefined
          for (let j = 0; j <= 84; j++) {
            const t = (0.69 + (3.65 * j) / 84) / o.h
            const angle = (j * Math.PI) / 7
            const at = ring(t, angle, 1.139)
            if (prev) g.rod('263c2d', prev, at, 0.012, 0.012, 4, false)
            if (j % 2 === 0) lamp(g, s, ring(t, angle, 1.21), j % 6 === 0 ? 0 : 2, 0.036)
            prev = at
          }
        })
      }
      if (object.kind === 'lamp') {
        add([object], (g, s) => {
          const a = Math.atan2(x, z + 4)
          g.at(x, 0, z, a, () => {
            wreath(g, 0, 2.38, -0.16, 0)
            for (let i = 0; i < 15; i++) {
              const t = i * 0.89
              lamp(g, s, [0.112 * sin(t), 0.67 + 0.087 * i, 0.112 * cos(t)], i % 2 === 0 ? 0 : 1, 0.03)
            }
          })
        })
      }
      if (object.kind === 'stall')
        add([object], (g, s) => {
          for (const a of [1, -1])
            garland(g, s, [x - o.w, 2.27, z + 0.921 * a], [x + o.w, 2.27, z + 0.921 * a], 0.154)
        })
    }
    add([], wreathBase)
    // The lines terminate on actual fixtures. Either support coming down
    // removes the cable and every attached lamp in the same frame.
    for (const [kind, z, level, sag] of [
      ['lamp', 11.45, 3.54, 0.42],
      ['lamp', -15.4, 3.77, 0.57],
      ['palm', -3.54, 4.19, 0.864],
    ] as const) {
      const supports = pair(kind, z)
      if (supports.length !== 2) continue
      const ends = supports.map((s) => {
        const x = s.walls[0].x
        if (kind === 'palm') {
          const { h } = s.walls[0]
          return palmTrunk(x, z, h, 0).track(level / h)
        }
        return [x, level, z] as P
      })
      add(supports, (g, s) => garland(g, s, ends[0], ends[1], sag, 1))
    }
    // Longitudinal strings frame the view out to sea, leaving the central sky open.
    for (const side of [-1, 1]) {
      for (const row of [
        [-15.4, -0.28, 11.45],
        [-10.7, -0.83],
      ]) {
        const posts = row.map((z) => pair('lamp', z).find((p) => Math.sign(p.walls[0].x) === side))
        const anchor = ({ walls: [p] }: Structure): P => [p.x, p.h - 0.62, p.z]
        for (let i = 1; i < posts.length; i++) {
          const a = posts[i - 1],
            b = posts[i]
          if (a && b) add([a, b], (g, s) => garland(g, s, anchor(a), anchor(b), 0.47))
        }
      }
    }
    // Give each span its own supports so a collapse can't leave floating bulbs.
    const houses = objects.filter((o) => o.kind === 'house' && !o.bay?.upstairs)
    for (const sign of [-1, 1]) {
      for (const house of houses) {
        const { x, z, d } = house.walls[0]
        if (Math.sign(x) !== sign || z < bounds.z0) continue
        const rear = Math.abs(x) > 19.72 && Math.abs(x) < bounds.x
        const at = sign * (Math.abs(x) > bounds.x ? 30.76 : rear ? 22.89 : 14.84)
        const y = Math.abs(x) > bounds.x ? 2.69 : rear ? 3.1 : 2.97
        add([house], (g, s) => garland(g, s, [at, y, z - d + 0.013], [at, y, z + d - 0.013], 0.354))
      }
      add([], (g, s) =>
        garland(
          g,
          s,
          [0, 1.064, pierEdge - 0.104],
          [bounds.x * sign, 1.064, pierEdge - 0.104],
          0.119,
          bounds.x / 2,
        ),
      )
    }
    for (const house of houses) {
      const { x, z, w } = house.walls[0]
      if (z > bounds.z0) continue
      add([house], (g, s) => garland(g, s, [x - w, 2.65, -34.79], [x + w, 2.65, -34.79], 0.33))
    }
    this.mesh = group.mesh(scene, 'Lichterketten und Adventskränze', streets)
    this.buffer = new Uint32Array(group.idx)
    this.mesh.setIndices(this.buffer, null, true)
    this.installed = this.decor.slice()
    this.lights = this.decor.flatMap((d) => d.sparks)
    this.mesh.freezeWorldMatrix()
    this.mesh.setEnabled(false)
  }
  set(on: boolean, detail: number, game?: Game) {
    this.enabled = on
    omen.w = Number(on)
    setWinterLight(on)
    this.mesh.setEnabled(on)
    this.flakes.mesh.setEnabled(on)
    if (!on) this.flight.reset()
    for (const { object, summer, winter } of this.versions) {
      for (const m of object.meshes) {
        m.setEnabled(false)
        m.metadata = { broken: true }
      }
      const variant = on ? winter : summer
      if (object.walls !== variant.walls && !object.broken) {
        this.town.setSolid(object.walls, false)
        this.town.setSolid(variant.walls, true)
        game?.ragdolls.world.wall(object.walls, false)
        game?.ragdolls.world.wall(variant.walls, true)
        game?.crowd.changed([...object.walls, ...variant.walls])
      }
      Object.assign(object, variant)
      for (const m of object.meshes) {
        m.metadata = { broken: object.broken }
        m.setEnabled(!object.broken && detail >= Number(m.name.slice(-1)))
      }
    }
    this.version = -1
  }
  draw(g: Game) {
    if (!this.enabled) return
    if (this.version !== g.town.version) {
      const active = this.decor.filter((d) => d.owners.every((o) => !o.broken))
      if (active.length !== this.installed.length || active.some((d, i) => d !== this.installed[i])) {
        this.installed = active
        this.lights = active.flatMap((d) => d.sparks)
        let count = 0
        for (const d of active) {
          this.buffer.set(d.indices, count)
          count += d.indices.length
        }
        this.mesh.updateIndices(this.buffer)
        this.mesh.subMeshes[0].indexCount = count
      }
      this.version = g.town.version
    }
    this.flakes.draw(g.clock, g.world.detail)
    this.flight.draw(g)
    const eye = g.camera.position
    const a = cos(g.camera.rotation.y),
      b = sin(g.camera.rotation.y)
    const range = g.world.detail === 1 ? 196 : 841
    const width = Math.tan(g.camera.fov * 0.5) * g.scene.getEngine().getAspectRatio(g.camera) + 0.17
    const end = Math.min(g.fx.count + 760, 4100 - g.fx.particles.length)
    for (const {
      at: [x, y, z],
      color,
      r,
    } of this.lights) {
      const dx = x - eye.x,
        dz = z - eye.z
      if (g.fx.count >= end) break
      const forward = dx * b + dz * a
      if (forward < 0.2 || dx * dx + dz * dz > range || Math.abs(dx * a - dz * b) > width * forward + 1.6)
        continue
      const k = 0.706 + 0.13 * sin(x * 2.35 + z + y * 1.78 + g.clock * 2.6)
      g.fx.quad(x, y, z, [r * a, 0, -r * b], [0, r, 0], color, k, 5)
    }
  }
}
