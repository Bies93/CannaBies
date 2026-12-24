import type { Guest } from './gameplayCrowd'
import type { Game } from './game'
import { Geo, clamp, cos, sin, tau, type Mesh, type ShaderMaterial } from './geo'
import { light } from './lighting'
import { gravity } from './gameplayMotion'

// Cut a limb out of this guest's own bind mesh, keeping their actual
// shoelaces, sleeve, skin and jewellery. Only the cut surface is procedural.
function remnant(n: Guest, mat: ShaderMaterial, leg: boolean, side: number) {
  const mesh = n.mesh
  const p = mesh.getVerticesData('position')!,
    normals = mesh.getVerticesData('normal')!
  const colors = mesh.getVerticesData('color')!,
    idx = mesh.getIndices()!
  const top = leg ? 0.484 : 0.813,
    y0 = leg ? 0.243 : 0.627,
    x0 = side * (leg ? 0.056 : n.rig.w + 0.011)
  const geometry = new Geo(),
    remap = new Map<number, number>()
  const inside = (k: number) => {
    const part = colors[k * 4 + 3] * side
    return (leg ? part === 1 || part === 2 : part === 3 || part === 7) && p[k * 3 + 1] <= top + 0.014
  }
  const insert = (k: number) => {
    let offset = remap.get(k)
    if (offset === undefined) {
      offset = geometry.pos.length / 3
      remap.set(k, offset)
      const j = k * 3,
        y = p[j + 1]
      // Bend the knee or elbow, keeping the distal mesh (including shoes
      // and fingers) rigid. The hinge blends only across the joint.
      const pivot = leg ? 0.317 : 0.713,
        bend = (leg ? 0.39 : -0.67) * clamp((pivot + 0.031 - y) / 0.062)
      const dy = y - pivot,
        z = p[j + 2],
        c = cos(bend),
        s = sin(bend)
      geometry.pos.push(p[j] - x0, pivot - y0 + dy * c - z * s, z * c + dy * s)
      geometry.norm.push(
        normals[j],
        normals[j + 1] * c - normals[j + 2] * s,
        normals[j + 2] * c + normals[j + 1] * s,
      )
      const wet = clamp(1 - (top - y) * 13 + 0.35 * sin(p[j] * 293 + y * 122))
      const q = 4 * k
      geometry.col.push(
        colors[q] * (1 - wet) + 0.39 * wet,
        colors[q + 1] * (1 - wet) + 0.025 * wet,
        colors[q + 2] * (1 - wet) + 0.036 * wet,
        0,
      )
      geometry.uv.push(1, wet)
    }
    geometry.idx.push(offset)
  }
  for (let i = n.nearStart; i < n.middleCount; i += 3) {
    const a = idx[i],
      b = idx[i + 1],
      c = idx[i + 2]
    if (inside(a) && inside(b) && inside(c)) {
      insert(a)
      insert(b)
      insert(c)
    }
  }
  const h = top - y0
  geometry.rod('500c19', [0, h - 0.054, 0], [0, h - 0.011, 0], leg ? 0.046 : 0.032, leg ? 0.05 : 0.034, 13)
  geometry.rod('750b17', [0, h - 0.059, 0], [0, h + 0.016, 0], 0.024, leg ? 0.03 : 0.024, 10)
  geometry.rod('d1ac86', [0, h + 0.012, 0], [0.008, h + 0.047, 0.003], 0.012, 0.008, 8)
  for (let i = 0; i < 13; i++) {
    const a = (i * tau) / 13,
      r = (leg ? 0.034 : 0.024) * (0.94 + 0.18 * cos(a * 3))
    geometry.ball(
      ['a21926', '68091c', 'be3030'][i % 3],
      r * cos(a),
      h + 0.009 * sin(2.4 * a),
      r * sin(a),
      0.013,
      0.018 + 0.009 * cos(a * 3),
      0.015,
      7,
      5,
    )
  }
  return geometry.mesh(mesh.getScene(), 'Aufprall · Gast', mat)
}

type Piece = {
  mesh: Mesh
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  spin: number
  age: number
  size: number
  hit: boolean
  rest: number
  long: boolean
  duration: number
}
export class GuestDebris {
  private cache = new Map<number, Mesh>()
  private active: Piece[] = []
  private emitted = 0
  constructor(
    private g: Game,
    private mat: ShaderMaterial,
  ) {}
  reset() {
    for (const p of this.active) p.mesh.setEnabled(false)
    this.active.length = this.emitted = 0
  }
  eject(n: Guest, x: number, y: number, z: number, vx: number, vz: number) {
    const cap = light.z >= 3 ? 16 : light.z === 2 ? 9 : 4
    if (this.active.length >= cap) return
    const leg = this.emitted++ % 2 === 0,
      side = n.id % 2 === 0 ? -1 : 1
    const key = 2 * n.id + Number(leg)
    let mesh = this.cache.get(key)
    if (mesh?.isEnabled()) return
    if (!mesh) {
      // Evict only idle meshes. Avoid filling memory with every possible
      // wardrobe combination in endless play.
      if (this.cache.size >= 34) {
        for (const [id, m] of this.cache)
          if (!m.isEnabled()) {
            this.cache.delete(id)
            m.dispose()
            break
          }
      }
      mesh = remnant(n, this.mat, leg, side)
      this.cache.set(key, mesh)
    }
    const a = n.id * 2.39 + this.g.clock * 2.16
    mesh.rotation.set(a, 0.42 * a, a * 0.61)
    mesh.position.set(x, Math.max(0.16, y), z)
    mesh.scaling.setAll(n.size)
    mesh.setEnabled(true)
    this.active.push({
      mesh,
      x,
      y: Math.max(0.16, y),
      z,
      vx: vx * 0.18 + 2.42 * cos(a),
      vz: vz * 0.18 + 2.42 * sin(a),
      vy: 2.81 + 1.23 * sin(1.37 * a),
      spin: 11 + 4 * sin(a),
      age: 0,
      size: n.size,
      hit: false,
      rest: 0,
      long: leg,
      duration: 14 + 7 * Math.abs(sin(a * 1.41)),
    })
  }
  draw(dt: number, land: (x: number, z: number, r: number) => void) {
    const { fx, town } = this.g
    for (let i = this.active.length - 1; i >= 0; i--) {
      const p = this.active[i],
        m = p.mesh
      p.age += dt
      if (p.age > p.duration) {
        m.setEnabled(false)
        this.active.splice(i, 1)
        continue
      }
      const scale = p.size * clamp((p.duration - p.age) * 1.71)
      m.rotation.z += dt * p.spin
      m.rotation.y += dt * p.spin * 0.61
      if (p.hit) {
        const flat = Math.PI * (0.5 + Math.round(m.rotation.z / Math.PI - 0.5))
        m.rotation.z += (flat - m.rotation.z) * clamp(dt * 13)
        m.rotation.x *= Math.exp(-dt * 13)
      }
      const foot = scale * ((p.long ? 0.047 : 0.033) + (p.long ? 0.216 : 0.171) * Math.abs(cos(m.rotation.z)))
      const lastHeight = p.y
      p.x += dt * p.vx
      p.z += dt * p.vz
      p.y += dt * (p.vy - 0.5 * gravity * dt)
      p.vy -= dt * gravity
      if (Math.abs(p.vx) + Math.abs(p.vz) > 0.02) town.resolve(p, 0.056, p.y, p, 0.36)
      const surface = town.support(p, 0.039, lastHeight + 0.01, true)
      const floor = surface + foot
      if (p.y <= floor) {
        if (surface < 0.01 && p.vy < -0.95 && town.clear(p.x, p.z, 0.044)) land(p.x, p.z, p.hit ? 0.081 : 0.209)
        if (
          surface < 0.01 &&
          p.hit &&
          p.rest < 0.36 &&
          Math.hypot(p.vx, p.vz) > 0.51 &&
          Math.floor(p.age * 16) !== Math.floor((p.age - dt) * 16)
        )
          land(p.x, p.z, 0.092)
        p.rest += dt
        p.hit = true
        p.y = floor
        p.vy = p.vy < -1.46 ? -p.vy * 0.31 : 0
        p.vx *= p.vy > 0 ? 0.61 : Math.exp(-dt * 12)
        p.vz *= p.vy > 0 ? 0.61 : Math.exp(-dt * 12)
        p.spin *= 0.31
      }
      m.position.set(p.x, p.y, p.z)
      m.scaling.setAll(scale)
      if (p.y - surface < 0.34) {
        const half = (p.long ? 0.35 : 0.289) * scale,
          a = m.rotation.y
        fx.quad(
          p.x,
          surface + 0.014,
          p.z,
          [half * cos(a), 0, -half * sin(a)],
          [0.081 * sin(a), 0, 0.081 * cos(a)],
          [0.054, 0.019, 0.022],
          0.87 * (1 - (p.y - surface) / 0.34) * clamp(scale * 2.6),
        )
      }
      if (!p.hit && p.age < 0.42 && Math.floor(p.age * 25) !== Math.floor((p.age - dt) * 25)) {
        fx.spawn(
          11,
          p.x,
          p.y,
          p.z,
          p.vx * 0.48,
          -1.69,
          p.vz * 0.48,
          0.029,
          [0.55, 0.014, 0.026],
          Math.min(0.33, p.y * 0.46),
        )
      }
    }
  }
}
