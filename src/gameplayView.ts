import type { Game } from './game'
import type { Guest } from './gameplayCrowd'
import { FirstPersonHands } from './heroHands'
import { Geo, Mesh, type P, shader, clamp, pi, tau, sin, cos } from './geo'
import { dist } from './physics'
export { FirstPersonHands }

const green = 'd3f257'
export const smooth = (x: number) => {
  x = clamp(x)
  return x * x * (3 - 2 * x)
}

function star(g = new Geo()) {
  const p = (j: number, r: number, z: number): P => [r * sin((j * pi) / 5), r * cos((j * pi) / 5), z]
  for (let j = 0; j < 10; j++) {
    const a = p(j, j % 2 ? 0.453 : 1, 0),
      b = p(j + 1, j % 2 ? 1 : 0.453, 0)
    for (const k of [-1, 1]) {
      const u = p(j, j % 2 ? 0.56 : 1.13, k * 0.028),
        v = p(j + 1, j % 2 ? 1.13 : 0.56, k * 0.028)
      g.face('773432', [[0, 0, 0], u, v], [0, 0.18, k])
      g.face(
        j % 2 ? 'ffca24' : 'fff890',
        [
          [0, 0, k * 0.475],
          [a[0], a[1], k * 0.032],
          [b[0], b[1], k * 0.032],
        ],
        [a[0] * 0.39, 0.31, k],
      )
    }
  }
  return g
}
function bountyBadge() {
  const g = new Geo()
  for (const s of [-1, 1]) g.at(s * 1.028, 0.01, 0, 0, () => star(g))
  g.ball('432446', 0, 0, 0.151, 2.31, 1.34, 0.097, 24, 10)
  const edge = (a: number): P => [2.34 * cos(a), 1.32 * sin(a), 0.045]
  for (let i = 0; i < 32; i++)
    g.rod(
      i < 16 ? 'fffa83' : 'ffae39',
      edge((i * tau) / 32),
      edge(((i + 1) * tau) / 32),
      0.097,
      0.097,
      7,
      false,
    )
  g.face(
    'ffce36',
    [
      [-0.44, -1.27, 0],
      [0.44, -1.27, 0],
      [0, -1.85, 0],
    ],
    [0, 0, -1],
  )
  return g
}
function alert() {
  const g = new Geo()
  g.cyl('741c37', 0, 0.337, 0, 0.161, 1.128, 0.311, 7)
  g.cyl('ffdd58', 0, 0.434, 0, 0.172, 0.998, 0.318, 7)
  g.ball('741c37', 0, -0.572, 0, 0.255, 0.248, 0.251)
  g.ball('fff472', 0, -0.542, 0, 0.266, 0.228, 0.255)
  return g
}
function locked() {
  const g = new Geo()
  for (let i = 0; i < 4; i++) {
    const angle = (a: number, r: number): P => [r * sin(a + i * pi * 0.5), 0, r * cos(a + i * pi * 0.5)]
    for (let j = 0; j < 5; j++) {
      const a = j * 0.193 - 0.48
      g.face(
        green,
        [angle(a, 0.452), angle(a, 0.493), angle(a + 0.194, 0.493), angle(a + 0.194, 0.452)],
        [0, 1, 0],
      )
    }
    g.face('ffef87', [angle(-0.093, 0.575), angle(0, 0.494), angle(0.093, 0.575)], [0, 1, 0])
  }
  return g
}
export class Tags {
  stars: Mesh[] = []
  panic: Mesh[] = []
  private highlighted?: Guest
  focused: Mesh
  bounty: Mesh
  constructor(private g: Game) {
    const signs = shader(g.scene, 'Markierungen')
    const starGeo = star(),
      alertGeo = alert()
    for (let j = 0; j < 4; j++) {
      this.stars.push(starGeo.mesh(g.scene, 'VIP', signs))
    }
    for (let i = 0; i < 7; i++) this.panic.push(alertGeo.mesh(g.scene, 'Alarm', signs))
    this.focused = locked().mesh(g.scene, 'Ziel', signs)
    this.bounty = bountyBadge().mesh(g.scene, 'Kopfgeld', signs)
  }
  draw(inMenu: boolean, focused: Guest | undefined) {
    const g = this.g
    let j = 0,
      k = 0
    this.bounty.setEnabled(false)
    if (!inMenu && !g.smoke && (!g.minimal || g.mode === 'rush'))
      for (const n of g.guests)
        if (n.mode === 'free' || n.mode === 'ragdoll') {
          if (n === g.bountyTarget && !g.bountyCarried) {
            const m = this.bounty,
              s = clamp(dist(g.player, n) * 0.012, 0.096, 0.235) * (1 + 0.076 * sin(g.clock * 7))
            m.setEnabled(true)
            m.position.set(n.x, 1.35 * n.size + 0.21 + 1.79 * s + n.lift + 0.05 * sin(g.clock * 4), n.z)
            m.scaling.setAll(s)
            m.rotation.set(-0.04, g.camera.rotation.y, 0.067 * sin(g.clock * 4))
          } else if (
            n.personality === 'vip' &&
            j < this.stars.length &&
            (g.time > 3.6 || g.first || g.mode !== 'classic')
          ) {
            const m = this.stars[j++],
              d = dist(g.player, n)
            m.setEnabled(true)
            m.position.set(n.x, 1.39 * n.size + 0.221 + 0.064 * sin(g.clock * 4 + n.id) + n.lift, n.z)
            m.scaling.setAll(clamp(d * 0.012, 0.069, 0.171))
            m.rotation.set(
              -0.09,
              g.camera.rotation.y + 0.53 * sin(g.clock * 3 + n.id),
              sin(g.clock * 2.1) * 0.172,
            )
          } else if (n.startle > 0.026 && k < this.panic.length && g.difficulty === 0 && g.time > 3.6) {
            const m = this.panic[k++],
              t = n.startle / 0.58
            m.setEnabled(true)
            m.position.set(n.x, 1.33 * n.size + n.lift + 0.28 + 0.16 * (1 - t), n.z)
            m.scaling.setAll(0.121 * clamp(t * 3) * clamp((1 - t) * 7))
            m.rotation.set(-0.061, g.camera.rotation.y, 0.23 * sin(t * 8))
          }
        }
    for (; j < this.stars.length; j++) this.stars[j].setEnabled(false)
    for (; k < this.panic.length; k++) this.panic[k].setEnabled(false)
    const next = inMenu || g.smoke ? undefined : focused
    if (next !== this.highlighted) {
      this.highlighted?.mat.setFloat('inReach', 0)
      next?.mat.setFloat('inReach', 1)
      this.highlighted = next
    }
    this.focused.setEnabled(!!next)

    if (focused) {
      if (g.ragdolls.airborne(focused)) {
        const r = 0.41 + 0.038 * sin(g.clock * 17)
        g.fx.quad(focused.x, 0.042, focused.z, [r, 0, 0], [0, 0, r], [1, 0.55, 0.09], 0.94, 8, 1)
      }
      this.focused.position.set(focused.x, 0.037, focused.z)
      this.focused.rotation.y = g.minimal ? g.yaw : g.clock * 1.45
      this.focused.scaling.setAll(
        g.minimal ? (dist(focused, g.player) > 3.2 ? 0.62 : 0.43) : 0.716 + 0.041 * cos(g.clock * 8.15),
      )
    }
  }
}

// Follow shoulder camera with damped extension, instant wall retraction and
// a first-person fallback only while a wall would hide the whole character.
// Two negative stops preserve stored distances for the five original views.
// Keep the final transition to the eye separate
// from wall avoidance so walking past a post never overwrites a chosen zoom.
export const widestStep = -2,
  eyeStep = 5
export class CameraRig {
  thirdStep = 0
  private zoom = 0
  private mantle = 0
  private carry = 0
  firstMix = 0
  wallMix = 0
  wallClose = false
  aimOffset = 0
  bob = 0
  bank = 0
  velocity = 0
  shake = 0
  rise = 0
  handRig: FirstPersonHands
  constructor(private g: Game) {
    this.handRig = new FirstPersonHands(g)
  }
  reset() {
    this.bob = this.bank = this.velocity = this.shake = this.rise = this.wallMix = this.aimOffset = 0
    this.wallClose = false
    this.firstMix = this.g.first ? 1 : 0
    this.zoom = this.thirdStep / (eyeStep - 1)
    this.carry = this.mantle = 0
  }
  view(menu: boolean, dt: number) {
    const g = this.g,
      c = g.camera,
      p = g.player
    if (!menu && g.roll.active) return g.roll.view(dt)
    if (menu || g.smoke) this.handRig.update(false, 0)
    this.shake = Math.max(0, this.shake - dt * 3.5)
    if (menu) {
      const aspect = g.scene.getEngine().getAspectRatio(c)
      const f = clamp(1.48 / aspect, 1, 1.63)
      c.fov = aspect < 1 ? 0.828 : g.leaf ? 0.92 : 0.894
      // In portrait the menu is below the character, so frame the showcase
      // above the buttons rather than leaving the hero off the right edge.
      if (aspect < 1) {
        c.position.set(1.15 - aspect * 1.14, 2.18 + 0.014 * cos(g.clock * 0.5), -17.72)
        c.rotation.set(0.289, -0.015, 0)
        return
      }
      const shoulder = (g.leaf ? 0.838 : 0.928) * clamp(aspect * f, 1.22, 2.52)
      c.position.set(
        1.15 - shoulder + 0.044 * sin(g.clock * 0.36),
        1.229 * f + 0.015 * cos(g.clock * 0.5),
        -9.6 - 4.341 * f,
      )
      c.rotation.set(0.044, -0.046, 0)
      return
    }
    if (g.smoke) return g.ritual.camera(g)
    const lag = 1 - Math.exp(-dt * 12.61)
    this.firstMix = clamp(this.firstMix + (g.first ? 1 : -1) * dt * 4.74)
    const fp = smooth(this.firstMix)
    this.zoom += (this.thirdStep / (eyeStep - 1) - this.zoom) * (1 - Math.exp(-dt * 17))
    this.mantle += (clamp((g.reign.tier - 1) / 2) - this.mantle) * (1 - Math.exp(-dt * 2.08))
    const nearShoulder = clamp(this.zoom)
    const wide = clamp((this.zoom * (eyeStep - 1)) / widestStep)
    // Keep a visible shoulder reference and the throwing path clear. The
    // extra elevation reveals the ground in front of the player at a sprint.
    const movement = clamp(Math.hypot(p.vx, p.vz) / 8.4)
    this.velocity += (movement - this.velocity) * lag
    const roll = g.lateral * 0.027
    this.bank += (roll - this.bank) * lag
    this.bob += (Math.cos(g.step * 2) * 0.023 * g.run - this.bob) * lag
    const shake = this.shake * g.motionScale
    const viewHeight = 1.636 + p.y + (this.bob * fp - 0.083 * g.landing) * g.motionScale
    // Keep the crosshair clear of the raised throwing hand, even for the
    // widest prop. Smooth the offset when changing hands or releasing a shot.
    const carry = g.props.held ? (g.leaf ? 1.21 : 0.81) : g.carried ? (g.leaf ? 0.87 : 0.34) : 0
    this.carry += (carry - this.carry) * (1 - Math.exp(-dt * (g.holding ? 9 : 5)))
    const aspect = g.scene.getEngine().getAspectRatio(c)
    const room = clamp((aspect - 0.65) / 0.88)
    const portrait = clamp((0.88 - aspect) * 2.3)
    const aside = this.carry * (0.49 + 0.51 * room) * (1 - 0.32 * nearShoulder)
    const shoulder =
      (g.leaf ? 0.858 : 0.993) + 0.417 * wide + 0.33 * this.velocity * (1 - 0.66 * nearShoulder) + aside
    const far = (g.leaf ? 3.84 : 4.93) + 0.52 * this.velocity + this.mantle * (g.leaf ? 1.57 : 1.16),
      extra = wide * (g.leaf ? 4.12 : 3.94),
      back = far + extra + ((g.leaf ? 1.94 : 1.72) - far) * nearShoulder,
      flat = cos(g.look) * back
    const dx = -sin(g.yaw) * flat + cos(g.yaw) * shoulder,
      dz = -cos(g.yaw) * flat - sin(g.yaw) * shoulder
    const normalY =
      sin(g.look) * back +
      wide * (2.15 - 0.37 * this.velocity) * cos(g.look) +
      (1 - 0.64 * nearShoulder) *
        ((g.leaf ? 0.241 : 0.343) + (g.leaf ? 0.855 : 0.753) * this.velocity + this.mantle * 0.53)
    const natural = fp > 0.999 ? 1 : g.town.boom(p.x, viewHeight, p.z, dx, normalY, dz)
    // Rise to clear low vehicles instead of repeatedly diving into their roof.
    const overhead =
      natural < 0.76 && g.look > -0.22 ? g.town.boom(p.x, viewHeight, p.z, dx, normalY + 1.296, dz) : 0
    const lift = overhead > natural + 0.14 ? 1.296 : 0
    this.rise += (lift - this.rise) * (1 - Math.exp(-dt * 9.67))
    const up = normalY + this.rise
    const hit = this.rise < 0.018 || fp > 0.999 ? natural : g.town.boom(p.x, viewHeight, p.z, dx, up, dz)
    g.boom = hit < g.boom ? hit : g.boom + (hit - g.boom) * (1 - Math.exp(-dt * 7.9))
    // Obstructions are tested on the full boom, but the transition to
    // hands depends on actual room, not a fraction of the longer boom.
    const relative = back / (back - extra)
    const space = clamp(g.boom * relative)
    const near = 1 - smooth((space - 0.21) / 0.332)
    // Hysteresis prevents shoulder / hands flicker when skimming a pole.
    // Once the hero no longer fits, actually move up to eye level.
    const threshold = g.leaf ? 0.594 : 0.495
    const clearance = space * (1 - near)
    this.wallClose = !g.first && clearance < threshold + (this.wallClose ? 0.075 : 0)
    this.wallMix = clamp(this.wallMix + (this.wallClose ? 1 : -1) * dt * 7.9)
    const follow = (1 - near) * (1 - fp) * (1 - smooth(this.wallMix))
    const offset = g.boom * follow
    this.aimOffset = shoulder * offset * 0.367
    const speedFov =
      0.045 * this.velocity ** 2 +
      0.027 * g.reign.castPose -
      0.055 * g.combat.kick -
      0.031 * g.combat.recoil -
      0.022 * Math.max(0, g.combat.pose.w) +
      0.027 * g.combat.landingRecoil -
      0.052 * g.throws.power +
      0.037 * g.throws.swing -
      0.042 * g.havoc.squeeze
    c.fov =
      0.98 +
      0.255 * fp +
      portrait * (g.leaf ? 0.24 : 0.156) +
      (0.069 * this.velocity + speedFov) * g.motionScale
    c.position.set(p.x + dx * offset, Math.max(0.314, viewHeight + up * offset), p.z + dz * offset)
    c.rotation.set(
      g.look +
        (0.056 + this.rise * 0.137 + 0.134 * this.velocity + wide * (0.149 - 0.083 * this.velocity)) * offset +
        0.016 * shake * sin(g.clock * 43.2) -
        (g.throws.aiming ? 0 : 0.014 * g.combat.recoil * g.motionScale),
      g.yaw -
        ((shoulder - aside * 1.27) * ((g.leaf ? 0.109 : 0.092) + 0.038 * nearShoulder) * offset) / relative +
        shake * 0.014 * cos(g.clock * 37.2),
      (this.bank + 0.014 * g.combat.pose.x + 0.028 * g.combat.side) * g.motionScale,
    )
    const tight = space * follow < threshold
    if (tight) g.at.mesh.layerMask = 0
    this.handRig.update(tight, smooth(0.215 + (threshold - space * follow) * 2.46))
  }
}
