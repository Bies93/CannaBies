import type { Guest } from './gameplayCrowd'
import type { Game } from './game'
import { Geo, clamp, cos, sin, tau, type Mesh, type ShaderMaterial } from './geo'
import { light } from './lighting'
import { gravity } from './gameplayMotion'

// Cut a lower limb out of this guest's own bind mesh, keeping their actual
// shoelaces, sleeve, skin and jewellery. Only the cut surface is procedural.
function remnant(n: Guest, mat: ShaderMaterial) {
  const mesh = n.mesh,
    leg = n.id % 3 !== 1,
    side = n.id % 2 === 0 ? -1 : 1
  const p = mesh.getVerticesData('position')!,
    normals = mesh.getVerticesData('normal')!
  const colors = mesh.getVerticesData('color')!,
    idx = mesh.getIndices()!
  const top = leg ? 0.266 : 0.678,
    y0 = leg ? 0.137 : 0.559,
    x0 = side * (leg ? 0.056 : n.rig.w + 0.017)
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
      geometry.pos.push(p[j] - x0, y - y0, p[j + 2])
      geometry.norm.push(normals[j], normals[j + 1], normals[j + 2])
      const wet = clamp(1 - (top - y) * 13 + 0.35 * sin(p[j] * 293 + y * 122))
      const q = 4 * k
      geometry.col.push(
        colors[q] * (1 - wet) + 0.39 * wet,
        colors[q + 1] * (1 - wet) + 0.025 * wet,
        colors[q + 2] * (1 - wet) + 0.036 * wet,
        0,
      )
      geometry.uv.push(0, y)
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
  geometry.rod('750b17', [0, h - 0.059, 0], [0, h + 0.016, 0], 0.024, leg ? 0.03 : 0.024, 10)
  geometry.rod('d1ac86', [0, h + 0.012, 0], [0.008, h + 0.047, 0.003], 0.012, 0.008, 8)
  for (let i = 0; i < 9; i++) {
    const a = (i * tau) / 9,
      r = leg ? 0.023 : 0.018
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
}
export class GuestDebris {
  private cache = new Map<number, Mesh>()
  private active: Piece[] = []
  constructor(
    private g: Game,
    private mat: ShaderMaterial,
  ) {}
  reset() {
    for (const p of this.active) p.mesh.setEnabled(false)
    this.active.length = 0
  }
  eject(n: Guest, x: number, y: number, z: number, vx: number, vz: number) {
    if (light.z < 2 || this.active.length >= (light.z === 3 ? 12 : 5)) return
    let mesh = this.cache.get(n.id)
    if (mesh?.isEnabled()) return
    if (!mesh) {
      mesh = remnant(n, this.mat)
      this.cache.set(n.id, mesh)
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
    })
  }
  draw(dt: number, land: (x: number, z: number, r: number) => void) {
    const { fx, town } = this.g
    for (let i = this.active.length - 1; i >= 0; i--) {
      const p = this.active[i],
        m = p.mesh
      p.age += dt
      if (p.age > 4.1) {
        m.setEnabled(false)
        this.active.splice(i, 1)
        continue
      }
      const scale = p.size * clamp((4.1 - p.age) * 2.1)
      m.rotation.z += dt * p.spin
      m.rotation.y += dt * p.spin * 0.61
      if (p.hit) {
        const flat = Math.PI * (0.5 + Math.round(m.rotation.z / Math.PI - 0.5))
        m.rotation.z += (flat - m.rotation.z) * clamp(dt * 13)
        m.rotation.x *= Math.exp(-dt * 13)
      }
      const floor = scale * (0.035 + 0.115 * Math.abs(cos(m.rotation.z)))
      p.x += dt * p.vx
      p.z += dt * p.vz
      p.y += dt * (p.vy - 0.5 * gravity * dt)
      p.vy -= dt * gravity
      if (Math.abs(p.vx) + Math.abs(p.vz) > 0.02) town.resolve(p, 0.056, p.y, p, 0.36)
      if (p.y <= floor) {
        if (p.vy < -0.95 && town.clear(p.x, p.z, 0.044)) land(p.x, p.z, p.hit ? 0.098 : 0.244)
        p.hit = true
        p.y = floor
        p.vy = p.vy < -1.46 ? -p.vy * 0.31 : 0
        p.vx *= 0.53
        p.vz *= 0.53
        p.spin *= 0.31
      }
      m.position.set(p.x, p.y, p.z)
      m.scaling.setAll(scale)
      if (p.y < 0.34)
        fx.quad(
          p.x,
          0.021,
          p.z,
          [0.137, 0, 0],
          [0, 0, 0.097],
          [0.061, 0.014, 0.026],
          0.7 * (1 - p.y / 0.34) * scale,
        )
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
