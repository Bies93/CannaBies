import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector'
import { propGrip, assisted, palmDepth } from './propGrip'
import type { Game } from './game'
import { Vector4, type P, type Scene, shader, clamp, pi, tau, sin, cos, tone } from './geo'
import { bracer } from './ascension'
import { palm, fingers } from './heroArms'
import { HeroModel, material as M } from './heroModel'
import { heroTexture } from './heroTexture'
import { towelHand } from './towel'
import { heroes, type Hero } from './heroes'

// Both cameras use the same glove pattern and surface atlas. In first person
// the palm and knuckles have their own transforms under the camera.
function sleeve(g: HeroModel, s: number) {
  const leaf = g.leaf
  const material = leaf ? M.bark : M.leather
  const colour = leaf ? '4d5323' : '3c3028'
  const point = (u: number, t: number, lift = 0): P => {
    const a = tau * u
    const radius = leaf
      ? 0.048 + 0.012 * t + 0.0021 * cos(7 * a + t)
      : 0.066 + 0.026 * t + 0.0039 * sin(3 * a + 28 * t) + 0.0021 * cos(5 * a + 11 * t)
    const r = radius + lift
    return [
      s * (0.138 * t + 0.025 * t * t) + sin(a) * r,
      0.01 + 0.433 * t,
      0.179 * t + 0.115 * t * t + cos(a) * r,
    ]
  }
  g.surface(material, () => {
    g.grid(24, 22, point, (u, t) => tone(colour, 0.82 + 0.16 * sin(t * pi) + 0.059 * cos(u * 6 * tau)), 1, true)
    if (leaf) {
      for (let i = 0; i < 7; i++)
        g.line(i % 2 ? '464a25' : '65632e', (t) => point((i - 0.15 * t) / 7, t, 0.0006), 0.0019, 18, 4)
    } else {
      for (const u of [0.318, 0.687]) {
        g.line('2c241d', (t) => point(u, t, 0.0005), 0.004, 19)
        g.stitches('72593e', (t) => point(u + 0.019, t, 0.001), 22, 0.0016)
      }
      g.surface(M.lining, () =>
        g.grid(24, 4, (u, t) => point(u, 0.027 + 0.072 * t, 0.007 + 0.003 * sin(t * pi)), '261f1b', 1, true),
      )
      g.stitches('ac895f', (t) => point(t, 0.083, 0.0097), 36, 0.00125)
    }
  })
}

function orient(g: HeroModel, offset: number, scale: number) {
  for (let j = 0; j < g.pos.length; j += 3) {
    const y = g.pos[j + 1],
      ny = g.norm[j + 1]
    g.pos[j] *= scale
    g.pos[j + 1] = -g.pos[j + 2] * scale
    g.pos[j + 2] = -(y + offset) * scale
    g.norm[j + 1] = -g.norm[j + 2]
    g.norm[j + 2] = -ny
  }
}

function makeHand(scene: Scene, s: number, hero: Hero) {
  const leaf = hero === 'leaf'
  const g = new HeroModel(leaf, hero === 'towel'),
    digit = new HeroModel(leaf, hero === 'towel'),
    scale = 0.696
  if (hero === 'towel') {
    g.surface(37, () =>
      g.line(
        'fbf5eb',
        (u) => [0, 0.83 - 0.868 * u, 0],
        (u) => 0.061 - 0.015 * u,
        24,
        16,
      ),
    )
    towelHand(g, digit, s)
    g.surface(32, () => g.cyl('909ae9', 0, 0.116, 0, 0.074, 0.177, 0.067, 20))
    // The wristband carries the skill seal and the four Blood Moon charges.
    for (let i = 0; i < 4; i++) {
      const a = (i - 1.5) * 0.371,
        x = 0.075 * sin(a),
        z = -0.075 * cos(a)
      g.surface(M.brass, () => g.ball('ca9955', x, 0.115, z, 0.013, 0.013, 0.011, 9, 6))
      g.surface(M.garnet + i, () => g.ball('981229', x, 0.115, z - 0.007, 0.01, 0.01, 0.009, 9, 6))
    }
    g.surface(M.seal, () => g.ball('3baebc', 0, 0.062, -0.074, 0.016, 0.025, 0.009, 12, 8))
    for (const y of [0.15, 0.18]) g.surface(37, () => g.cyl('fffaf0', 0, y, 0, 0.076, 0.012, 0.076, 20))
  } else {
    sleeve(g, s)
    palm(g, s)
    fingers(digit, s)
  }
  const tiers = bracer(g, s)
  orient(g, 0, scale)
  orient(digit, 0.147, scale)
  const mat = shader(scene, 'Handschuh', 'HAND')
  const pose = new Vector4(0, 0, 1, 0),
    motion = new Vector4(0, 0, 0, 0)
  const sleeveGoal = new Vector4()
  mat.setVector4('gripTarget', sleeveGoal)
  const digits = new Vector4()
  mat.setVector4('strokePose', digits)
  const heldPose = { time: -10, at: new Vector3(), turn: new Vector3(), curl: 0 }
  mat.setVector4('pose', pose)
  mat.setVector4('motion', motion)
  mat.setTexture('heroMap', heroTexture(scene))
  const base = g.mesh(scene, hero === 'towel' ? 'Frotteeband' : 'Lederhandschuh', mat)
  const knuckles = digit.mesh(scene, 'Finger', mat)
  knuckles.parent = base
  knuckles.position.z = 0.147 * scale
  for (const m of [base, knuckles]) {
    m.alwaysSelectAsActiveMesh = true
    m.renderingGroupId = 1
  }
  return { base, knuckles, s, hero, mat, pose, motion, tiers, sleeveGoal, digits, heldPose }
}

export class FirstPersonHands {
  private twist = new Quaternion()
  private end = new Vector3()
  hands: ReturnType<typeof makeHand>[] = []
  constructor(private g: Game) {
    for (const hero of heroes)
      for (const s of [-1, 1]) {
        const h = makeHand(g.scene, s, hero)
        h.mat.setVector4('stains', g.combat.stains)
        h.base.parent = g.camera
        h.base.setEnabled(false)
        this.hands.push(h)
      }
  }
  update(visible: boolean, amount: number) {
    const g = this.g
    const catchPhase = 1 - clamp(g.grab / 0.33),
      sway = g.run * g.motionScale
    const drop = Math.min(1, Math.abs(g.player.vy) * 0.156) * g.motionScale
    const lead = g.grip.weight > 0 ? Math.sign(g.grip.target.w) : 1
    const pull = g.leaf ? g.reign.castPose : 0,
      rush = g.leaf ? 0 : g.reign.castPose
    for (const { base, knuckles, s, hero, pose, motion, tiers, sleeveGoal, digits, heldPose } of this.hands) {
      const on = visible && hero === g.character
      base.setEnabled(on)
      if (!on) {
        heldPose.time = -10
        continue
      }
      base.subMeshes[0].indexCount = tiers[g.reign.tier]
      pose.set(pull, rush, 1 - g.cooldown / g.cooldownMax, 0)
      motion.set(drop, rush, s, g.clock)
      const t = g.clock,
        arm = s * sin(g.step),
        front = 0.5 + 0.5 * arm
      const grab = (g.grip.weight || sin(pi * catchPhase)) * (s === lead ? 1 : 0.377)
      const reach = clamp(grab + 0.71 * pull + 0.413 * rush)
      const breathe = sin(t * 2.013 + s * 0.612) * g.motionScale
      const x = 0.359 - 0.139 * reach - 0.033 * sway * front + 0.031 * drop
      const y = -0.24 + 0.009 * breathe + 0.042 * arm * sway + 0.047 * reach + 0.013 * drop
      const z = 0.389 + 0.064 * arm * sway + 0.104 * reach + 0.031 * drop
      base.position.set(s * x, y - (1 - amount) * 0.29, z)
      base.rotation.set(
        -0.109 + 0.082 * arm * sway - 0.137 * reach + 0.023 * breathe,
        -s * (0.537 - 0.203 * reach),
        s * (0.48 + 0.131 * arm * sway + 0.211 * reach),
      )
      const stroke = g.combat.pose
      const drive = s > 0 ? stroke.y : stroke.z
      const draw = Math.max(0, -drive),
        slash = Math.max(0, drive)
      // Recoil only affects a free wrist. The captive and the throw
      // preview both depend on an unperturbed grip anchor.
      const recoil = g.holding
        ? 0
        : (g.combat.kick + 0.82 * g.combat.recoil) * g.motionScale * (0.3 + 0.7 * slash)
      base.position.x += s * (0.116 * draw - 0.31 * slash)
      base.position.y += 0.117 * draw + 0.094 * slash - 0.068 * stroke.w
      base.position.z += 0.32 * slash - 0.086 * draw - 0.046 * recoil
      base.rotation.y += s * (0.31 * draw - 0.62 * slash)
      base.rotation.z += s * (0.73 * draw - 1.24 * slash)
      base.rotation.x -= 0.31 * draw + 0.18 * slash + 0.094 * recoil
      // The wrists lag behind the landing. Leave the throwing hand aligned
      // with its target when the player drops onto a group with a guest.
      if (!g.holding) {
        const spring = g.combat.landingRecoil * g.motionScale
        base.position.y -= 0.063 * spring
        base.rotation.x += 0.234 * spring
      }
      if (s > 0) {
        const wind = g.throws.winding,
          swing = g.throws.swing
        base.position.x += wind * 0.057 - swing * 0.055
        base.position.y += g.havoc.squeeze * 0.123 + wind * 0.062 + swing * 0.087
        base.position.z += swing * 0.176 - wind * 0.056
        base.rotation.x -= wind * 0.41 + swing * 0.24
        base.rotation.z -= g.havoc.squeeze * 0.64
      }
      const cast = g.special.active
      if (cast && !g.holding && cast.kind === g.character) {
        const power = g.special.intensity
        if (cast.kind === 'joint') {
          base.position.x -= s * 0.034 * power
          base.position.y += 0.087 * power
          base.rotation.z += s * 0.91 * power
          base.rotation.y += s * 0.22 * power
        } else if (cast.kind === 'leaf') {
          const unfurl = clamp((cast.age - 0.13) * 5)
          base.position.x += s * power * (0.31 * unfurl - 0.12)
          base.position.z += 0.13 * power
          base.rotation.z -= s * 1.2 * power
        } else {
          const rhythm = sin(cast.age * 12) * power
          base.position.x += 0.134 * rhythm
          base.position.y += 0.097 * s * rhythm
          base.rotation.z += 0.63 * rhythm
        }
      }
      // The fingers anticipate contact and close as the hand is withdrawn.
      const close = clamp((catchPhase - 0.529) * 4.84) * grab
      knuckles.rotation.x = -0.089 + 0.077 * breathe - 0.879 * reach + 1.197 * close
      // In camera space a positive rotation curls the fingertips into
      // the palm. Squeeze on impact and open immediately on release.
      knuckles.rotation.x += (g.reign.field ? -0.61 : 0.49) * slash - 0.39 * draw
      if (s > 0) knuckles.rotation.x += 0.86 * g.havoc.squeeze + 0.14 * g.throws.winding - 0.51 * g.throws.swing
      knuckles.rotation.y = s * 0.107 * reach
      const item = g.props.held
      const two = item && assisted(item)
      const carrying = item && (s > 0 || two) && !g.smoke
      const pressure = g.grip.contact
      let grip = carrying ? g.grip.weight : 0
      const at = base.position,
        turn = base.rotation
      // Separate flexion at the first and second knuckles, thumb opposition,
      // and the amount of fan. Their neutral positions vary by finger.
      const holdingGuest = s > 0 && g.carried && !g.smoke
      const lock = holdingGuest ? pressure : 0
      digits.set(
        0.12 + 0.19 * sway + 0.34 * slash + 0.42 * lock + 0.31 * g.havoc.squeeze,
        0.075 + 0.27 * slash + 0.36 * lock,
        0.08 + 0.58 * lock + 0.31 * g.havoc.squeeze,
        0.07 + 0.11 * reach - 0.09 * lock,
      )
      if (carrying) {
        const { anchor, rotation, curl, neck } = propGrip[item.kind]
        const pull = g.throws.winding,
          release = g.throws.extension
        const yaw = rotation[1] * s + (two ? 0 : 0.092 * pull)
        const pitch = rotation[0] - 0.083 * pull + 0.06 * release + 0.021 * sway * arm
        const roll = s * rotation[2] + (two ? 0 : 0.057 * pull) + 0.023 * breathe
        // Both palms are solved from one shared centre so they cannot
        // drift apart as the view bobs, pitches or winds up a throw.
        const dst = this.end
        if (two) {
          Quaternion.RotationYawPitchRollToRef(yaw, pitch, roll, this.twist)
          if (item.round) dst.set(0, -palmDepth(item), 0.092).rotateByQuaternionToRef(this.twist, dst)
          else dst.set(-s * palmDepth(item), 0.083, 0.207)
          dst.set(g.grip.centre.x - dst.x, g.grip.centre.y - dst.y, g.grip.centre.z - dst.z)
        } else
          dst.set(
            anchor[0] + pull * 0.041 - 0.041 * release,
            anchor[1] + 0.049 * pull + 0.012 * arm * sway + 0.006 * breathe + 0.032 * release,
            anchor[2] - 0.064 * pull + 0.012 * front * sway + 0.133 * release,
          )
        at.x += (dst.x - at.x) * grip
        at.y += (dst.y - at.y) * grip
        at.z += (dst.z - at.z) * grip
        turn.x += (pitch - turn.x) * grip
        turn.y += (yaw - turn.y) * grip
        turn.z += Math.atan2(sin(roll - turn.z), cos(roll - turn.z)) * grip
        const close = pressure * (1 - 0.18 * release)
        knuckles.rotation.x += (-0.22 + (0.22 + curl) * close - knuckles.rotation.x) * grip
        knuckles.rotation.y *= 1 - grip
        const flex = neck ? clamp(0.042 / palmDepth(item), 0.39, 0.68) : item.round ? 0.108 : 0.038
        digits.set(
          flex * close,
          (neck ? 0.32 : 0.044) * close,
          (neck ? 0.72 : item.round ? 0.43 : 0.19) * close,
          neck ? 0.025 : 0.145 - 0.061 * close,
        )
        heldPose.time = t
        heldPose.at.copyFrom(at)
        heldPose.turn.copyFrom(turn)
        heldPose.curl = knuckles.rotation.x
      } else if (!g.holding && !g.smoke && t - heldPose.time < 0.19) {
        const u = clamp((t - heldPose.time) / 0.19)
        grip = 1 - u * u * (3 - 2 * u)
        Vector3.LerpToRef(at, heldPose.at, grip, at)
        turn.x += (heldPose.turn.x - turn.x) * grip
        turn.y += (heldPose.turn.y - turn.y) * grip
        const delta = heldPose.turn.z - turn.z
        turn.z += Math.atan2(sin(delta), cos(delta)) * grip
        knuckles.rotation.x += grip * (heldPose.curl - knuckles.rotation.x - 0.33 * sin(u * pi))
        digits.w += 0.175 * sin(u * pi)
      }
      if (g.smoke) {
        digits.set(0, 0, 0, 0)
        heldPose.time = -10
      }
      const bend = Math.max(grip, cast?.kind === hero && !g.holding ? g.special.intensity : 0)
      sleeveGoal.w = 0
      if (bend > 0) {
        const { x, y, z } = base.rotation
        Quaternion.RotationYawPitchRollToRef(y, x, z, this.twist)
        this.twist.conjugateInPlace()
        const wrist = base.position
        const dst = this.end.set(s * 0.48 - wrist.x, -0.465 - wrist.y, -0.034 - wrist.z)
        dst.rotateByQuaternionToRef(this.twist, dst)
        const towel = hero === 'towel'
        sleeveGoal.set(
          (dst.x - (towel ? 0 : s * 0.113)) * bend,
          (dst.y + (towel ? 0 : 0.205)) * bend,
          (dst.z + (towel ? 0.578 : 0.308)) * bend,
          towel ? 1.868 : 3.774,
        )
      }
    }
  }
}
