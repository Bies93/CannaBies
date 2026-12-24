import { Scene, V, Vector4, ShaderMaterial, clamp, sin, cos, tau, type P } from './geo'
import { bowlLip, bowlAxis } from './cityBong'
import { drawAngle, drawRig, heroRig } from './heroSkeleton'
import type { Game } from './game'
import type { FX } from './fx'

export const smokeTime = 4.04,
  bongTime = 4.29
export const stage = { x: 3.02, z: 3.42, yaw: -1.71 }
const ease = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t))
const rig = [drawRig(false), drawRig(true)]
const forward: P = [sin(stage.yaw), 0, cos(stage.yaw)]
const sizeAt = (t: number) => ease((t - 0.29) / 0.77) * (1 - ease((t - 3.65) / 0.64))
const bendAt = (t: number) => ease((t - 0.72) / 0.6) * (1 - ease((t - 2.55) / 0.54))

export class Ritual {
  private cycle = new Vector4(0, 0, 0, 0)
  private focus = new V()
  constructor(scene: Scene) {
    for (const mat of scene.materials)
      if (mat.metadata?.pass === 'GLASS') (mat as ShaderMaterial).setVector4('pose', this.cycle)
  }
  // The hero grows *before* leaning in. The pose at full reach puts the
  // open lip precisely on top of the actual ring on the permanent landmark.
  pose(g: Game) {
    const t = g.smoke,
      h = g.at
    const { scale, distance } = rig[+g.leaf]
    h.mesh.position.set(-forward[0] * distance, 0, 3 - forward[2] * distance)
    h.mesh.scaling.setAll(1 + (scale - 1) * sizeAt(t))
    h.mesh.rotation.set(0, stage.yaw, 0)
    h.pose.set(0, 0, 1, -0.79 * bendAt(t))
    h.motion.set(0, 0, 0, g.clock)
  }
  camera(g: Game) {
    const t = g.smoke,
      c = g.camera
    // First show the last guest settling into the same bowl. Then a side
    // angle keeps the lip, the two grips and the waterline in the same shot.
    if (t < 0.94) {
      const pan = ease(t / 0.94)
      c.fov = 1.052 - 0.127 * pan
      c.position.set(
        bowlLip[0] + 0.924 - 0.46 * pan,
        bowlLip[1] + 1.12 - 0.12 * pan,
        bowlLip[2] - 1.12 + 0.19 * pan,
      )
      this.focus.set(bowlLip[0], bowlLip[1] + 0.227 - 0.15 * pan, bowlLip[2])
    } else {
      // Keep the entire mouth, shoulder and water chamber inside the frame.
      // Ease back early enough for the torso to unfold before exhalation.
      const move = ease((t - 0.94) / 1.42),
        out = ease((t - 2.27) / 1.05)
      const portrait = clamp(1.39 - g.scene.getEngine().getAspectRatio(c))
      const pull = 1 + portrait * 0.085
      c.fov = 1.243 - 0.225 * move + 0.575 * out + 0.315 * portrait
      c.position.set(
        -1.42 + 0.59 * move - 0.85 * out,
        3.52 + 1.36 * move - 0.06 * out,
        3 - (6.43 - 0.78 * move + 0.89 * out) * pull,
      )
      this.focus.set(
        1.16 - 0.37 * move + 0.41 * out,
        3.68 + 0.88 * move + 1.23 * out - 3.52 * ease((t - 3.55) / 0.74),
        3,
      )
    }
    c.setTarget(this.focus)
  }
  view(t: number, fx: FX, leaf = false) {
    const fire = ease((t - 0.57) / 0.31) * (1 - ease((t - 1.91) / 0.45))
    const heat = fire * (0.834 + 0.091 * sin(t * 24) + 0.052 * sin(t * 41) + 0.073 * sin(t * 9.67))
    const draw = ease((t - 1.27) / 0.32) * (1 - ease((t - 2.31) / 0.32))
    const burn = ease((t - 1.33) / 1.14)
    this.cycle.set(burn, Math.max(0, t - 0.65), draw, 0)
    if (heat > 0) {
      const [x, y, z] = bowlLip
      fx.quad(x, y + 0.094, z - 0.038, [0.57, 0, 0], [0, 0.41, 0], [1, 0.36, 0.065], 0.78 * heat, 5)
      // Sparks lift at ignition, then follow the pressure drop into the bowl.
      for (let j = 0; j < 12; j++) {
        const a = tau * j * 0.381966,
          u = (j * 0.61 + 1.6 * t) % 1
        const reach = (0.28 + 0.061 * sin(j * 6.66)) * (1 - u * draw)
        const r = 0.082 + 0.145 * u
        fx.quad(
          x + cos(a) * reach,
          y + 0.051 + u * (0.52 - 0.41 * draw),
          z + sin(a) * reach,
          [r, 0, 0],
          [0, r * 1.47, 0],
          [0.59, 0.53, 0.42],
          heat * 0.45 * sin(u * Math.PI),
          1,
          u,
          j,
        )
      }
      for (let j = 0; j < 27; j++) {
        const a = tau * (j * 0.381966 + t * 0.19),
          p = (j * 0.724 + t * 1.83) % 1
        const r = (0.217 + 0.085 * sin(7 * a)) * (1 - p) + 0.052
        fx.quad(
          x + sin(a) * r + bowlAxis[0] * 0.1,
          y + 0.072 + p * (0.68 - 0.52 * draw),
          z + cos(a) * r + bowlAxis[2] * 0.1,
          [0.032, 0, 0],
          [0, 0.071, 0],
          [1, 0.57, 0.047],
          heat * (1 - p),
          2,
        )
      }
    }
    if (t < 2.73 || t > 4.28) return { heat, burn }
    // Rings travel from the moving mouth after it leaves the glass. Freeze
    // the launch position per ring so it keeps drifting as the hero shrinks.
    const { scale, distance } = rig[+leaf],
      hip = heroRig(leaf)[0]
    // Integrate each puff from the lip position at its release (not the
    // current animated pivot), making a continuous stream as the head lifts.
    for (let i = 0; i < 24; i++) {
      const when = 2.74 + i * 0.026,
        age = t - when
      if (age <= 0 || age > 1.12) continue
      const angle = drawAngle * bendAt(when),
        speed = 3.63 + 0.38 * sin(i * 1.41)
      const d = ((1.399 - hip) * sin(angle) + 0.336 * cos(angle)) * scale - distance + age * speed
      const y = (hip + (1.399 - hip) * cos(angle) - 0.336 * sin(angle)) * scale + age * 0.24 + age * age * 1.04
      const r = 0.136 + 0.54 * age
      const arc = 0.21 * age * sin(i * 2.39 + age * 7)
      fx.quad(
        forward[0] * d + forward[2] * arc,
        y + arc * 0.58,
        3 + forward[2] * d - forward[0] * arc,
        [r * 0.86, 0, -r * 0.52],
        [0, r, 0],
        [0.775, 0.838, 0.842],
        0.38 * clamp((1.12 - age) * 1.6) * clamp((24 - i) * 0.16),
        1,
        age,
        i,
      )
    }
    for (let i = 0; i < 2; i++) {
      const when = 2.84 + i * 0.285,
        age = t - when
      if (age <= 0 || age >= 1.13) continue
      const angle = drawAngle * bendAt(when)
      const reach = ((1.399 - hip) * sin(angle) + 0.336 * cos(angle)) * scale
      const d = reach - distance + 3.95 * age
      const y = (hip + (1.399 - hip) * cos(angle) - 0.336 * sin(angle)) * scale + age * 0.71 + age * age * 1.21
      const radius = 0.195 + age * 0.794
      const fade = clamp((1.13 - age) * 3.76) * clamp(age * 14)
      // Billows roll off each expanding ring instead of a stationary puff.
      for (let j = 0; j < 17; j++) {
        const a = (tau * j) / 17 + age * 0.967 + i
        const reach = d + 0.082 * cos(a * 3 + age * 7)
        const r = radius * (0.268 + 0.203 * age)
        fx.quad(
          forward[0] * reach + forward[2] * radius * cos(a),
          y + radius * sin(a),
          3 + forward[2] * reach - forward[0] * radius * cos(a),
          [r * 0.86, 0, -r * 0.52],
          [0, r, 0],
          [0.84, 0.92, 0.89],
          0.47 * fade,
          1,
          age,
          3.8 * i + j,
        )
      }
      fx.quad(
        forward[0] * d,
        y,
        3 + forward[2] * d,
        [radius * forward[2], 0, -radius * forward[0]],
        [0.16 * radius, radius, 0],
        [0.85, 0.94, 0.85],
        fade * 0.22,
        7,
        age,
        i,
      )
    }
    return { heat, burn }
  }
}
