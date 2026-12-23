import { Geo, shader, V, type Mesh, type P, cos, sin, tau, pi, clamp } from './geo'
import { Quaternion, Vector4 } from '@babylonjs/core/Maths/math.vector'
import type { Game } from './game'
import type { Guest } from './gameplayCrowd'
import { dist } from './physics'

const white = 'd8cfc0',
  red = 'c54b27',
  orange = 'bb572c'
function beachBall(r: number, variant: number) {
  const g = new Geo()
  g.bone = 1
  const panels = [variant ? '51848e' : 'bc4741', white, 'dda040', white, variant ? '9d4e4c' : '276d69', white]
  const n = 30,
    m = 14
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const offset = g.pos.length / 3
      for (const [x, y] of [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1],
      ]) {
        const theta = (x * tau) / n,
          t = (y * pi) / m
        const dir: P = [sin(theta) * sin(t), cos(t), cos(theta) * sin(t)]
        const R = r * (x % 5 === 0 ? 0.978 : 1)
        g.v([dir[0] * R, dir[1] * R, dir[2] * R], dir, panels[Math.floor(i / 5)], x / n, y / m)
      }
      g.idx.push(offset, offset + 1, offset + 2, offset + 2, offset + 3, offset)
    }
  g.bone = 2
  for (const s of [-1, 1]) {
    g.ball('ffeeb3', 0, s * r * 0.954, 0, r * 0.285, r * 0.058, r * 0.285, 16, 6)
    g.ball('e39547', 0, s * r * 1.011, 0, r * 0.081, r * 0.024, r * 0.081, 9, 5)
  }
  return g
}
function cone() {
  const g = new Geo()
  g.box('322437', 0, -0.335, 0, 0.546, 0.069, 0.546)
  g.box('503f58', 0, -0.297, 0, 0.487, 0.025, 0.487)
  g.bone = 2
  g.cyl('dc4433', 0, -0.269, 0, 0.231, 0.049, 0.216, 16)
  g.cyl(red, 0, -0.156, 0, 0.213, 0.186, 0.166, 16)
  g.cyl(white, 0, -0.021, 0, 0.166, 0.088, 0.143, 16)
  g.cyl(red, 0, 0.084, 0, 0.143, 0.122, 0.114, 16)
  g.cyl(white, 0, 0.184, 0, 0.114, 0.079, 0.094, 16)
  g.cyl(orange, 0, 0.289, 0, 0.094, 0.134, 0.061, 16)
  g.cyl(red, 0, 0.357, 0, 0.065, 0.028, 0.066, 16)
  g.cyl('732439', 0, 0.373, 0, 0.044, 0.008, 0.044, 16)
  for (const x of [-0.235, 0.235])
    for (const z of [-0.235, 0.235]) g.cyl('998477', x, -0.299, z, 0.017, 0.024, 0.017, 7)
  return g
}

const locations = [
  // Beach balls between the parasols and at the edges of the promenade.
  [-2.27, -12.365],
  [3.17, -11.54],
  [7.06, 11.62],
  [-3.29, 11.419],
  [7.51, 13.43],
  [-9.61, 17.12],
  [1.73, 15.46],
  [-11.47, -2.16],
  [-24.12, 17.92],
  [26.4, 17.1],
  [18.07, -17.21],
  [-16.21, -25.6],
  // Cones mark a short slalom along either road.
  [-6.91, -8.44],
  [-6.93, -12.51],
  [-7.04, -10.58],
  [6.68, -11.46],
  [7.28, -10.18],
  [7.88, -9.01],
  [10.47, -11.45],
  [10.45, -12.77],
  [-17.2, -12.52],
  [-18.32, -12.61],
  [-19.55, -12.81],
  [19.08, -25.92],
  [20.41, -24.83],
  [21.7, -23.98],
]
type Body = {
  mesh: Mesh
  ball: boolean
  r: number
  homeX: number
  homeZ: number
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  lean: number
  tilt: number
  spin: number
  angle: number
  kicked: number
  hit: number
  quiet: number
  idle: number
  waveSeen: number
}
export class LooseObjects {
  bodies: Body[] = []
  private scored = new Set<number>()
  private axis = new V()
  private rotation = new Quaternion()
  constructor(private g: Game) {
    const material = shader(g.scene, 'Strandgut', 'PROP')
    // Fade a prop only as it crosses the shoulder camera's line of sight.
    // The obstacle, its trajectory and the separate shadow pass stay solid.
    const focus = new Vector4()
    material.setVector4('pose', focus)
    g.scene.onBeforeRenderObservable.add(() => {
      const p = g.player
      focus.set(p.x, p.y + 1.21, p.z, g.at.mesh.layerMask && !g.smoke ? 1 : 0)
    })
    locations.forEach(([x, z], i) => {
      const ball = i < 12,
        r = ball ? 0.347 : 0.267
      const mesh = (ball ? beachBall(r, i % 2) : cone()).mesh(g.scene, ball ? 'Wasserball' : 'Pylon', material)
      mesh.rotationQuaternion = Quaternion.Identity()
      this.bodies.push({
        mesh,
        ball,
        r,
        homeX: x,
        homeZ: z,
        x,
        y: 0,
        z,
        vx: 0,
        vy: 0,
        vz: 0,
        lean: 0,
        tilt: 0,
        spin: 0,
        angle: 0,
        kicked: 0,
        hit: 0,
        quiet: 0,
        idle: 0,
        waveSeen: 0,
      })
    })
  }
  reset() {
    this.scored.clear()
    this.bodies.forEach((b, i) => {
      b.x = b.homeX
      b.z = b.homeZ
      this.g.town.resolve(b, b.r + 0.034)
      b.y = b.ball ? b.r : 0.37
      b.vx = b.vy = b.vz = b.kicked = b.hit = b.quiet = b.idle = b.waveSeen = b.lean = b.tilt = b.spin = 0
      b.angle = i * 0.581
      b.mesh.rotationQuaternion!.copyFrom(Quaternion.RotationYawPitchRoll(b.angle, b.ball ? i * 0.649 : 0, 0))
      b.mesh.position.set(b.x, b.y, b.z)
    })
  }
  private rotate(b: Body, dt: number) {
    const m = b.mesh,
      s = Math.hypot(b.vx, b.vz)
    if (b.ball) {
      if (s > 0.023) {
        this.axis.set(b.vz / s, 0, -b.vx / s)
        Quaternion.RotationAxisToRef(this.axis, (dt * s) / b.r, this.rotation)
        this.rotation.multiplyToRef(m.rotationQuaternion!, m.rotationQuaternion!)
        m.rotationQuaternion!.normalize()
      }
    } else {
      b.lean += dt * b.spin
      b.spin += dt * ((b.tilt - b.lean) * 73 - b.spin * 10)
      if (s < 0.08 && b.idle > 9.6) b.tilt = 0
      Quaternion.RotationYawPitchRollToRef(b.angle, b.lean, 0, m.rotationQuaternion!)
    }
    m.position.set(b.x, b.y, b.z)
  }
  private kick(b: Body) {
    const { player: p } = this.g
    const d = dist(b, p)
    if (d > b.r + 0.51 || Math.abs(b.y - p.y - 0.51) > 0.83 || b.quiet > 0.01) return
    let x = b.x - p.x,
      z = b.z - p.z
    const nx = d > 0.001 ? x / d : 0,
      nz = d > 0.001 ? z / d : 1
    const active = this.g.reign.tier >= 2
    const force = Math.max(0, p.vx * nx + p.vz * nz)
    const power = clamp((force + 1.9) * (b.ball ? 1.34 : 1.04), 2.1, active ? 19 : 13.9)
    const facing = nx * sin(this.g.yaw) + nz * cos(this.g.yaw)
    const a = power > 6 && facing > 0.38 ? 0.51 : 0
    b.vx = power * (nx * (1 - a) + sin(this.g.yaw) * a)
    b.vz = power * (nz * (1 - a) + cos(this.g.yaw) * a)
    b.vy = b.ball ? Math.min(power * 0.34, 5.25) : Math.min(power * 0.31, 4.24)
    b.angle = Math.atan2(nx, nz)
    b.tilt = 1.77
    b.spin = Math.min(18, power * 2.7)
    b.quiet = 0.27
    b.kicked = 2.8
    if (power > 4.5) {
      this.g.sound.play(b.ball ? 'ball' : 'impact', b.ball ? 0.56 : 0.52, 1.09)
      this.g.fx.burst(b.x, b.y, b.z, 4)
    }
  }
  private collides(b: Body, n: Guest) {
    if (n.mode !== 'free' || b.y > 1.17 + n.lift + b.r || n.lift > b.y + b.r) return
    const dx = n.x - b.x,
      dz = n.z - b.z,
      r = b.r + 0.222,
      dd = dx * dx + dz * dz
    if (dd >= r * r) return
    const d = Math.max(0.0001, Math.sqrt(dd)),
      nx = dx / d,
      nz = dz / d
    const hit = (b.vx - n.vx) * nx + (b.vz - n.vz) * nz
    b.x -= nx * (r - d)
    b.z -= nz * (r - d)
    if (hit <= 0) return
    if (hit > 3.64 && b.kicked > 0 && n.stun <= 0 && b.hit <= 0) {
      b.hit = 0.24
      n.stun = 0.69
      n.fear = 1.34
      n.startle = 0.47
      n.pause = 0
      this.g.ragdolls.knock(
        n,
        nx * hit * 0.68,
        Math.abs(b.vy) * 0.38 + 0.52,
        nz * hit * 0.68,
        (b.y - n.lift) / n.size,
      )
      this.g.sound.play('impact', 0.61, 1.31)
      this.g.fx.burst(n.x, 0.86, n.z, 13)
      if (!this.scored.has(n.id)) {
        this.scored.add(n.id)
        this.g.propHits++
        this.g.points += 50
        this.g.say('Volltreffer!  +50', 0.76)
      }
    }
    b.vx -= nx * hit * (b.ball ? 1.37 : 1.03)
    b.vz -= nz * hit * (b.ball ? 1.37 : 1.03)
    if (hit > 1.3) {
      b.tilt = 1.76
      b.angle = Math.atan2(b.vx, b.vz)
      b.vy = Math.max(hit * 0.19, b.vy)
    }
  }
  private move(b: Body, dt: number) {
    const t = this.g.town
    const extent = b.ball ? b.r : 0.37 - 0.122 * clamp(Math.abs(b.lean) / 1.77)
    const floor = t.support(b, b.r * 0.73, b.y - extent + 0.028, true) + extent
    b.vy -= 13.6 * dt
    b.y += b.vy * dt
    const surface = b.y <= floor + 0.012
    if (surface) {
      b.y = floor
      if (b.vy < -0.92) b.vy *= -1 * (b.ball ? 0.64 : 0.29)
      else b.vy = 0
    }
    const ceil = t.ceiling(b, b.r)
    if (b.y + extent > ceil && b.y < ceil + 0.3) {
      b.y = ceil - extent
      b.vy = -Math.abs(b.vy) * 0.73
    }
    const friction = Math.exp(-dt * (surface ? (b.ball ? 1.61 : 4.7) : 0.55))
    b.vx *= friction
    b.vz *= friction
    b.x += b.vx * dt
    b.z += b.vz * dt
    const hit = t.resolve(b, b.r, Math.max(0, b.y - extent + 0.004), b, b.ball ? 0.71 : 0.29)
    if (hit > 4.76 && b.hit <= 0 && b.kicked > 0) {
      b.hit = 0.25
      this.g.sound.play(b.ball ? 'ball' : 'impact', 0.22, 1.26)
    }
    for (const n of this.g.guests) this.collides(b, n)
  }
  private pair(a: Body, b: Body) {
    const dx = a.x - b.x,
      dz = a.z - b.z,
      r = a.r + b.r
    if (dx * dx + dz * dz >= r * r || Math.abs(a.y - b.y) > r) return
    const d = Math.max(0.00001, Math.hypot(dx, dz)),
      nx = dx / d,
      nz = dz / d
    const v = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz
    a.x += nx * (r - d) * 0.5
    a.z += nz * (r - d) * 0.5
    b.x -= nx * (r - d) * 0.5
    b.z -= nz * (r - d) * 0.5
    if (v <= 0) return
    const transfer = v * (a.ball || b.ball ? 0.77 : 0.56)
    a.vx += nx * transfer
    a.vz += nz * transfer
    b.vx -= nx * transfer
    b.vz -= nz * transfer
    if (v > 1.28) {
      a.tilt = b.tilt = 1.76
      a.angle = Math.atan2(a.vx, a.vz)
      b.angle = Math.atan2(b.vx, b.vz)
      a.kicked = b.kicked = Math.max(a.kicked, b.kicked)
    }
  }
  update(dt: number, menu: boolean) {
    const g = this.g
    if (!menu) {
      for (const b of this.bodies) {
        b.quiet -= dt
        b.kicked -= dt
        b.hit -= dt
        if (g.wave > 0 && b.waveSeen !== g.count) {
          const dx = b.x - g.waveOrigin.x,
            dz = b.z - g.waveOrigin.z,
            r = Math.hypot(dx, dz)
          if (r <= g.waveRadius) {
            b.waveSeen = g.count
            const blast = (b.ball ? 2.45 : 0.73) * clamp(1.34 - r / 10)
            b.vx += (dx * blast) / Math.max(r, 0.01)
            b.vz += (dz * blast) / Math.max(r, 0.01)
            b.vy = Math.max(b.vy, blast * 0.54)
            if (!b.ball) {
              b.angle = Math.atan2(dx, dz)
              b.spin += blast * 3
            }
          }
        }
        if (!g.smoke) this.kick(b)
        const field = g.reign.field
        if (!g.smoke && field && !field.leaf && field.age < field.delay) {
          const d = dist(b, field)
          if (d > 0.45 && d < field.radius && g.town.sight(b, field, b.y, 0.86)) {
            const a = Math.atan2(field.x - b.x, field.z - b.z) + 0.68
            b.vx += dt * 13.8 * sin(a)
            b.vz += dt * 13.8 * cos(a)
            b.vy += dt * 17.7
            b.kicked = 1.85
          }
        }
        if (
          b.idle > 0.74 &&
          dist(b, g.player) > 17 &&
          !b.vy &&
          b.kicked <= 0 &&
          Math.abs(b.vx) + Math.abs(b.vz) < 0.011
        )
          continue
        const steps = Math.max(1, Math.ceil((dt * Math.hypot(b.vx, b.vz)) / 0.184))
        for (let i = 0; i < steps; i++) this.move(b, dt / steps)
        b.idle = Math.hypot(b.vx, b.vz) < 0.08 ? b.idle + dt : 0
      }
      for (let i = 0; i < this.bodies.length; i++)
        for (let j = 0; j < i; j++) this.pair(this.bodies[i], this.bodies[j])
    }
    for (const b of this.bodies) {
      g.town.resolve(b, b.r, b.y - b.r + 0.01, b, 0.23)
      this.rotate(b, dt)
      g.fx.shadow(b.x, b.z, 0.84, Math.max(0, b.y - b.r))
    }
  }
}
