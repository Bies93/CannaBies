import { heroes, powers, type Hero } from './heroes'
import { Scene, pi, sin, cos, rng, clamp, V, type P } from './geo'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { bowlLip, glassRadius } from './cityBong'
import type { World } from './world'
import { heroGeometry, actor } from './actors'
import { FX } from './fx'
import { Combat } from './combat'
import { Grip } from './grip'
import { Demolition } from './demolition'
import type Jolt from 'jolt-physics'
import { Special } from './special'
import { Havoc } from './havoc'
import { Reign } from './reign'
import { Ragdolls, type Flight } from './ragdoll'
import { Bowl, capacity } from './carrier'
import { dist } from './physics'
import type { Sound } from './sound'
import { Throws } from './throw'
import { Rolling } from './rolling'
import { Ritual, bongTime, smokeTime } from './ritual'
import { Crowd, type Guest } from './gameplayCrowd'
import { Movement, bodyRadius, comboWindow, maxCatch } from './gameplayMotion'
import { CameraRig, Tags, smooth } from './gameplayView'
import { LooseObjects } from './gameplayProps'
import { radar } from './gameplayMap'
export const $ = (s: string) => document.getElementById(s)!
export const fmt = (s: number) =>
  Math.floor(s / 60) +
  ':' +
  Math.floor(s % 60)
    .toString()
    .padStart(2, '0')
export const target = 12,
  rushSeconds = 90
export type RunMode = 'classic' | 'rush' | 'free'
const center = { x: 0, z: 3 }
const bountyBonus = 800,
  bountyWindow = 18
const angle = (a: number) => Math.atan2(sin(a), cos(a))

export class Game {
  camera: FreeCamera
  hero: ReturnType<typeof actor>[]
  fx: FX
  ritual: Ritual
  bowl: Bowl
  throws: Throws
  havoc = new Havoc(this)
  readonly special = new Special(this)
  reign: Reign
  roll: Rolling
  waveOrigin = center
  crowd: Crowd
  movement: Movement
  cam: CameraRig
  tags: Tags
  readonly demolition = new Demolition(this)
  ragdolls: Ragdolls
  props: LooseObjects
  guests: Guest[]
  carried?: Guest
  rng = rng(41)
  keys = new Set<string>()
  player = { x: 0, z: -7.8, y: 0, vy: 0, vx: 0, vz: 0 }
  mode: RunMode = 'free'
  minimal = true
  difficulty: 0 | 1 | 2 = 1
  motionScale = 1
  menuAngle = 0
  points = 0
  private comboGuests = new Set<number>()
  combo = 0
  bestCombo = 0
  comboLeft = 0
  comboMax = comboWindow
  bountyLeft = 0
  bountyTarget?: Guest
  bountyCarried = false
  bounties = 0
  wave = 0
  cooldown = 0
  gold = 0
  propHits = 0
  time = 0
  clock = 0
  count = 0
  step = 0
  run = 0
  lateral = 0
  landing = 0
  look = 0.15
  yaw = 0
  character: Hero = 'joint'
  get leaf() {
    return this.character === 'leaf'
  }
  get towel() {
    return this.character === 'towel'
  }
  get heroIndex() {
    return heroes.indexOf(this.character)
  }
  first = true
  finished = false
  readonly combat = new Combat()
  grip = new Grip()
  private bufferedGrab = 0
  grab = 0
  smoke = 0
  feedback = 0
  private bowlNoticeTime = 0
  puff = 0
  drag = false
  mapTick = 0
  boom = 1
  near = false
  private charge = 5
  private cancelSmoke = false
  private switchDelay = 0
  private lastHero: Hero = 'joint'
  get remaining() {
    return Math.max(0, rushSeconds - this.time)
  }
  get bongValue() {
    return this.pending + Math.round((this.carried?.worth ?? 0) * 0.5)
  }
  get pending() {
    return (this.carried?.worth ?? 0) + (this.bountyCarried ? bountyBonus : 0)
  }
  get waveRadius() {
    return this.wave * 10
  }
  get multiplier() {
    return Math.min(3, 1 + 0.25 * Math.max(0, this.combo - 1))
  }
  get abilityName() {
    return powers[this.character].name
  }
  get followUp() {
    const f = this.reign.field
    if (!f || f.age >= f.delay) return
    const hero: Hero = f.wave ? 'towel' : f.leaf ? 'leaf' : 'joint'
    return { hero, action: f.wave ? 'Brechen' : 'Zünden' }
  }
  get skillWait() {
    const field = this.reign.field
    return Math.max(this.cooldown, field ? Math.max(0, field.delay + 0.78 - field.age) : 0)
  }
  get cooldownMax() {
    return this.cooldown > 0 ? this.charge : (this.towel ? 6.5 : this.leaf ? 7 : 6) * this.reign.recovery
  }
  get hand() {
    return this.cam.handRig.hands[2 * this.heroIndex].base
  }
  onWin = () => {}
  get at() {
    return this.hero[this.heroIndex]
  }
  get town() {
    return this.world.town
  }
  constructor(
    public scene: Scene,
    public world: World,
    physics: typeof Jolt,
    readonly sound: Sound,
  ) {
    this.camera = new FreeCamera('Kamera', new V(0, 2, -13), scene)
    this.camera.inputs.clear()
    this.camera.minZ = 0.045
    this.camera.maxZ = 310
    this.camera.fov = 1.12
    scene.activeCamera = this.camera
    scene.skipPointerMovePicking = true
    this.fx = new FX(scene)
    this.ritual = new Ritual(scene)
    this.bowl = new Bowl(scene)
    this.hero = heroes.map((hero) => actor(scene, heroGeometry(hero), this.world.shade, true))
    for (const h of this.hero) {
      h.mat.setVector4('gripTarget', this.grip.target)
      h.mat.setVector4('strokePose', this.combat.pose)
      h.mat.setVector4('stains', this.combat.stains)
    }
    this.crowd = new Crowd(this)
    this.guests = this.crowd.guests
    this.props = new LooseObjects(this)
    this.movement = new Movement(this)
    this.ragdolls = new Ragdolls(this, physics)
    this.tags = new Tags(this)
    this.cam = new CameraRig(this)
    this.throws = new Throws(this)
    this.roll = new Rolling(this)
    this.reign = new Reign(this)
    this.reset()
  }
  private restorePhoto?: () => void
  // The photo camera renders a frozen frame, so switching to it must also
  // reveal the hero and carried guests hidden by a tight shoulder camera.
  photo(active: boolean) {
    if (!active) {
      this.restorePhoto?.()
      this.restorePhoto = undefined
      return
    }
    if (this.restorePhoto) return
    this.props.focused = undefined
    const hide = [
      this.tags.focused,
      ...this.tags.panic,
      ...this.tags.stars,
      this.tags.bounty,
      ...this.cam.handRig.hands.map((h) => h.base),
    ]
    const show = [this.at.mesh]
    const saved = [...hide, ...show].map((m) => ({
      mesh: m,
      enabled: m.isEnabled(),
      layer: m.layerMask,
    }))
    const b = this.props.held
    const savedProp = b && {
      position: b.mesh.position.clone(),
      rotation: b.mesh.rotationQuaternion!.clone(),
      scale: b.mesh.scaling.x,
      group: b.mesh.renderingGroupId,
      x: b.x,
      y: b.y,
      z: b.z,
    }
    this.restorePhoto = () => {
      if (b && savedProp) {
        b.mesh.position.copyFrom(savedProp.position)
        b.mesh.rotationQuaternion!.copyFrom(savedProp.rotation)
        b.mesh.scaling.setAll(savedProp.scale)
        b.mesh.renderingGroupId = savedProp.group
        b.x = savedProp.x
        b.y = savedProp.y
        b.z = savedProp.z
      }
      saved.forEach(({ mesh, enabled, layer }) => {
        mesh.layerMask = layer
        mesh.setEnabled(enabled)
      })
    }
    this.at.mesh.layerMask = this.camera.layerMask
    if (b) this.props.carry(this.grip.anchor(this), 1, true)
    for (const m of hide) m.setEnabled(false)
    for (const m of show) m.setEnabled(true)
  }
  reset() {
    this.photo(false)
    this.keys.clear()
    this.roll.close()
    this.roll.joints = 0
    this.combat.reset()
    this.bufferedGrab = 0
    this.bowl.empty()
    this.ragdolls.reset()
    this.demolition.reset()
    this.grip.clear()
    this.throws.reset()
    this.havoc.reset()
    this.waveOrigin = center
    this.carried = undefined
    this.finished = this.cancelSmoke = false
    this.time = this.smoke = this.count = this.yaw = this.grab = this.run = this.feedback = this.step = 0
    this.comboGuests.clear()
    this.points = this.combo = this.comboLeft = this.bestCombo = this.gold = this.propHits = 0
    this.cooldown = this.landing = this.lateral = this.switchDelay = 0
    this.comboMax = comboWindow
    this.bountyLeft = this.bounties = this.wave = 0
    this.bountyTarget = undefined
    this.bountyCarried = false
    this.puff = 0
    this.lastHero = this.character
    this.look = this.first ? 0.313 : 0.079
    this.fx.particles = []
    this.boom = 1
    this.player = { x: 0, y: 0, z: -7.8, vy: 0, vx: 0, vz: 0 }
    this.reign.reset()
    this.special.reset()
    this.sound.evolve(0, false)
    this.movement.reset()
    this.cam.reset()
    this.world.christmas.flight.reset()
    this.props.reset()
    this.crowd.reset()
    this.newBounty()
    $('feedback').textContent = ''
    this.bowlNoticeTime = 0
    $('bowlNotice').hidden = true
    this.ui()
    this.mapTick = 0
  }
  private newBounty() {
    if (this.mode !== 'rush' || this.bountyCarried) return
    const previous = this.bountyTarget
    // Prefer a different district each time. Assignment is allowed to be empty
    // briefly if every VIP is currently in transit or waiting to respawn.
    const options = this.guests.filter((n) => n.mode === 'free' && n.personality === 'vip')
    let best = -Infinity
    this.bountyTarget = undefined
    for (const n of options) {
      const otherSide = previous && previous.x * n.x < 0 ? 5 : 0
      const value =
        dist(n, center) + 0.46 * dist(n, this.player) + this.rng() * 6 + otherSide - (n === previous ? 100 : 0)
      if (value > best) {
        best = value
        this.bountyTarget = n
      }
    }
    this.bountyLeft = this.bountyTarget ? bountyWindow : 0
  }
  say(text: string, t = 1.48, essential = false) {
    $('feedback').classList.toggle('essential', essential)
    $('feedback').textContent = text
    this.feedback = t
  }
  attack(slot: number) {
    switch (slot) {
      case 1:
        return this.carried ? this.havoc.crush() : this.reign.attack()
      case 2:
        return this.ability()
      case 3:
        this.bufferedGrab = 0
        return this.special.start()
      case 4:
        return this.havoc.cast()
    }
  }
  jump() {
    if (!this.havoc.crushing) this.movement.jump()
  }
  move(dt: number) {
    this.movement.move(dt)
  }
  ability() {
    if (this.finished || this.smoke || this.havoc.crushing || this.throws.aiming || this.movement.diving) return
    this.bufferedGrab = 0
    if (this.reign.detonate()) return
    if (this.skillWait > 0 || this.reign.field) {
      this.say('Noch ' + Math.ceil(this.skillWait) + ' s', 0.52, true)
      return
    }
    this.charge = this.cooldown = this.cooldownMax
    this.reign.skill()
  }
  splat(
    n: Guest,
    x: number,
    z: number,
    vx: number,
    vz: number,
    speed: number,
    y = 0,
    normal: P = [0, 1, 0],
    magic?: P,
  ) {
    if (n.mode === 'splashed' || n.mode === 'gone' || n.mode === 'packed') return
    this.crowd.hats.release(n, x, Math.max(y, n.lift + 0.88 * n.size), z, vx, vz)
    const fade = magic && n.mode === 'free' && this.world.detail >= 2
    this.ragdolls.stop(n)
    n.mode = 'splashed'
    this.crowd.sound.hush(n)
    if (fade) {
      n.dissolve.set(...magic, 0.001)
      const k = 2.45 / Math.max(5, Math.hypot(vx, vz))
      n.vx = vx * k
      n.vz = vz * k
    } else n.mesh.setEnabled(false)
    n.respawn = 4 + this.rng() * 2
    if (this.bountyTarget === n) this.newBounty()
    this.throws.impacts.burst(n, x, z, vx, vz, speed, y, normal, magic)
    this.reign.eliminate()
  }
  // A captive only banks points when smoked. Releasing them forfeits the bounty.
  releaseGuest(n: Guest) {
    this.carried = undefined
    this.grip.clear()
    n.mode = 'thrown'
    n.worth = 0
    if (this.bountyTarget === n) {
      this.bountyCarried = false
      this.newBounty()
    }
  }
  get holding() {
    return !!(this.carried || this.props.held)
  }
  private get grabRange() {
    return maxCatch + (1 - this.difficulty) * 0.39
  }
  catch(n: Guest) {
    if (
      this.finished ||
      this.throws.aiming ||
      this.movement.diving ||
      this.holding ||
      this.smoke ||
      (n.mode !== 'free' && n.mode !== 'ragdoll')
    )
      return
    this.carried = n
    this.bufferedGrab = 0
    const range = dist(n, this.player)
    const pull = range > this.grabRange
    this.grip.airCatch = this.ragdolls.airborne(n)
    const chest = this.ragdolls.hold(n)
    this.grip.begin(n, pull, chest, range)
    if (pull) this.sound.play('dash', 0.54, 1.56)
    n.mode = 'caught'
    this.crowd.sound.call(n, 'catch')
    this.crowd.incident(n, 0.65)
    const vip = n.personality === 'vip'
    // Picking the same person up again neither builds nor extends a streak.
    if (!this.comboGuests.has(n.id)) {
      this.comboGuests.add(n.id)
      this.combo = this.comboGuests.size
      this.bestCombo = Math.max(this.combo, this.bestCombo)
      const minWindow = [comboWindow, 2.5, 2][this.difficulty]
      this.comboMax = Math.max(minWindow, comboWindow - 0.25 * Math.max(0, this.combo - 4)) + (vip ? 1 : 0)
      this.comboLeft = this.comboMax
    }
    const worth = Math.round((vip ? 200 : 100) * this.multiplier)
    const bounty = this.bountyTarget === n && this.bountyLeft > 0
    if (bounty) this.bountyCarried = true
    n.worth = worth
    this.grab = 0.33
    this.fx.burst(n.x, 0.49 + n.lift, n.z, vip ? 32 : 21, this.leaf)
    this.sound.play('pop', 0.852, 1.028)
    if (vip || (this.combo > 1 && this.combo % 4 === 0))
      this.sound.play('combo', 0.61, 1 + Math.min(0.3, this.combo * 0.019))
    if (this.grip.airCatch) {
      this.reign.art.flare(chest, [1, 0.67, 0.085], 0.74)
      this.sound.play('latch', 0.67, 1.43)
      this.say('Flugfang · Kraftwurf bereit!', 1.08, true)
    } else if (bounty) this.say('Kopfgeld!  +' + bountyBonus, 1.05)
    else if (vip) this.say('VIP!  +' + worth, 1)
    else this.say((this.combo > 1 ? this.combo + 'er-Kombo' : 'Erwischt!') + '  +' + worth, 0.758)
  }
  pick() {
    let best = Infinity,
      found: Guest | undefined
    const p = this.player,
      reach = this.grabRange + this.reign.extraReach,
      field = this.reign.field,
      fwdX = sin(this.yaw),
      fwdZ = cos(this.yaw)
    for (const n of this.guests) {
      if (n.mode !== 'free' && n.mode !== 'ragdoll') continue
      const dx = n.x - p.x,
        dz = n.z - p.z,
        dy = (p.y - n.lift) * 0.92
      const d = Math.hypot(dx, dz),
        r = Math.hypot(dx, dz, dy)
      // A deliberately cast field or a tumbling victim opens a longer grab.
      // Both still require line of sight from the actual hand.
      const falling = n.mode === 'ragdoll'
      const trapped =
        field &&
        field.age < field.delay &&
        r < 14 &&
        dist(field, n) <= field.radius &&
        this.town.sight(field, n, 0.86, n.lift + 0.49)
      if (!trapped && r > reach + (falling ? 2.45 : 0)) continue
      const dir = (dx * fwdX + dz * fwdZ) / (d || 1)
      if ((dir < 0.47 && d > 1.08) || dir < -0.05) continue
      const pitch = Math.atan2(p.y + 1.12 - n.lift, Math.max(d, 0.01))
      const miss = Math.abs(pitch - this.look)
      if (miss > 1.26 && d > 1.36) continue
      const right = dx * fwdZ - dz * fwdX - this.cam.aimOffset
      const forward = dir * d
      const aim = forward / (Math.hypot(right, forward) || 1)
      if (r > reach && aim < 0.84) continue
      const rank =
        Math.min(5, r) * 0.47 +
        (1 - aim) * 5.8 +
        miss * 0.54 -
        (falling && this.ragdolls.airborne(n) ? 1.24 : trapped ? 0.74 : falling ? 0.29 : 0) -
        (n.personality === 'vip' ? 0.073 : 0)
      if (rank >= best || !this.town.sight(p, n, 1.24 + p.y, n.size * 0.85 + n.lift)) continue
      best = rank
      found = n
    }
    return this.props.pick(best, this.grabRange) ?? found
  }
  private tryGrab() {
    const target = this.pick()
    if (!target) return false
    this.bufferedGrab = 0
    if ('mode' in target) this.catch(target)
    else this.props.grab(target)
    return true
  }
  get skipAfter() {
    return this.roll.active ? 1.98 : 2.68
  }
  get smokeDuration() {
    return this.roll.active ? smokeTime : bongTime
  }
  private get bowlFraction() {
    return this.bowl.count + '/' + capacity
  }
  // A throw can land during another action. Keep its confirmation separate
  // from combat messages and the controls for the guest currently in hand.
  private showBowlFill(shot = '') {
    const notice = $('bowlNotice')
    const left = capacity - this.bowl.count
    $('bowlFraction').textContent = this.bowlFraction
    $('bowlNext').textContent = left ? 'Noch ' + left + (left === 1 ? ' Gast' : ' Gäste') : 'Kopf voll!'
    $('bowlShot').textContent = shot
    notice.style.setProperty('--filled', (this.bowl.count / capacity) * 100 + '%')
    notice.hidden = false
    this.bowlNoticeTime = this.bowl.full ? 1.65 : 2.15
  }
  basket(n: Guest, flight: Flight) {
    this.bowl.put(n, flight.value, flight.bounty, true)
    this.throws.baskets++
    const bonus = 200 + 25 * Math.floor(flight.distance)
    this.points += bonus
    this.havoc.record('basket')
    this.sound.play('combo', 1, 1.35)
    this.fx.burst(...bowlLip, 38, true)
    this.showBowlFill('Volltreffer · ' + Math.floor(flight.distance) + ' m · +' + bonus + ' Pkt.')
    if (this.bowl.full && !this.smoke && !this.havoc.crushing) this.beginSmoke(false)
  }
  private deposit(n: Guest) {
    this.grip.clear()
    this.ragdolls.stop(n)
    this.bowl.put(n, this.bongValue, this.bountyCarried)
    this.carried = undefined
    this.grab = 0
    if (this.bountyCarried) {
      this.bountyCarried = false
      this.newBounty()
    }
    this.sound.play('latch', 0.67, 0.88 + this.bowl.count * 0.14)
    this.showBowlFill()
    if (this.bowl.full) this.beginSmoke(false)
    else this.fx.burst(...bowlLip, 10)
  }
  skip() {
    if (this.smoke >= this.skipAfter && !this.finished) this.cancelSmoke = true
  }
  rollJoint() {
    if (this.smoke || this.finished || this.throws.aiming || this.havoc.crushing) return
    if (!this.carried) return this.say('Fang zuerst einen Gast mit E!', 0.85)
    if (!this.movement.grounded) return this.say('Erst landen!', 0.67, true)
    this.beginSmoke(true)
  }
  private beginSmoke(joint: boolean) {
    if (joint ? !this.carried : !this.bowl.full) return
    this.throws.cancel()
    this.props.release()
    if (this.carried) this.crowd.sound.hush(this.carried)
    this.bufferedGrab = 0
    this.special.cancel()
    this.reign.interruptStrike()
    this.smoke = 0.001
    this.cancelSmoke = false
    this.grab = this.run = this.landing = this.lateral = 0
    this.player.vx = this.player.vz = this.player.vy = 0
    this.player.y = this.town.support(this.player, bodyRadius, this.player.y)
    this.movement.reset()
    this.feedback = 0
    $('feedback').textContent = ''
    this.grip.clear()
    if (joint) {
      this.ragdolls.stop(this.carried!)
      this.roll.start()
    } else this.fx.burst(...bowlLip, 21)
  }
  action() {
    if (this.finished || this.throws.aiming || this.havoc.crushing || this.movement.diving) return
    if (this.smoke) {
      this.skip()
      return
    }
    if (this.props.held) return this.props.release()
    if (this.carried) {
      if (dist(this.player, center) < 3.92) this.deposit(this.carried)
      else {
        const n = this.carried
        this.releaseGuest(n)
        this.ragdolls.release(n, this.player)
        this.say('Losgelassen', 0.51)
      }
      return
    }
    if (!this.tryGrab()) {
      this.grab = 0.238
      this.bufferedGrab = 0.135
      if (dist(this.player, center) < 3.92) this.say('Greif einen Gast und setz ihn hier in die Bong.', 2, true)
      else this.say('Näher ran!', 0.49)
    }
  }
  endFree() {
    if (this.mode !== 'free' || this.finished) return
    // A fourth long shot can land during a roll and queue a full bowl.
    // Both rituals have already been earned when the player ends the run.
    while (this.smoke) {
      this.cancelSmoke = true
      this.smoking(0)
    }
    this.finish()
  }
  private finish() {
    if (this.finished) return
    this.finished = true
    this.ui()
    this.onWin()
  }
  smoking(dt: number) {
    const joint = this.roll.active,
      before = this.smoke
    this.smoke += dt
    if (!joint) {
      if (before < 0.62 && this.smoke >= 0.62) this.sound.foley('ember', 1.57)
      if (before < 1.32 && this.smoke >= 1.32) this.sound.play('bubble', 1.13)
      if (this.smoke > 0.64 && this.smoke < 1.78 && this.rng() < dt * 12) this.fx.smoke(...bowlLip, 0.32)
      if (before < 2.74 && this.smoke >= 2.74) this.sound.play('wave', 0.52, 0.79)
    }
    if (this.smoke < this.smokeDuration && !this.cancelSmoke) return
    const portions = joint
      ? [{ n: this.carried!, value: this.pending, bounty: this.bountyCarried }]
      : this.bowl.empty()
    if (joint) {
      this.roll.joints++
      this.havoc.record('joint')
      this.roll.close()
    }
    this.waveOrigin = { x: this.player.x, z: this.player.z }
    let total = 0
    for (const { n, value, bounty } of portions) {
      total += value
      if (n.personality === 'vip') this.gold++
      if (bounty) this.bounties++
      n.mode = 'gone'
      n.mesh.setEnabled(false)
      n.respawn = 2.9 + this.rng() * 2.6
    }
    this.count += portions.length
    this.points += total
    this.reign.ritual(joint)
    this.wave = 0.001
    this.sound.play('wave', 0.568, 0.981)
    // A previous throw can fill the bowl after a second guest has been grabbed.
    // Only the rolling animation consumes the guest currently in the hand.
    if (joint) {
      this.carried = undefined
      if (this.bountyCarried) {
        this.bountyCarried = false
        this.newBounty()
      }
    }
    this.smoke = 0
    if (!joint && this.carried) this.grip.begin(this.carried)
    this.cancelSmoke = false
    if (this.minimal) {
      // Only a brief explanation for a power the player has just activated.
      const perk = joint
        ? 'Rauchgriff · Weiter greifen und schneller laufen'
        : 'Königszug · Kombo, Magie und Blutmond verstärkt'
      this.say(perk + (this.reign.bong && this.reign.joint ? ' · Kombo mit Kettenblitz' : ''), 2.35, true)
    } else {
      this.say(
        (joint ? 'Selbst gedreht!  +' : 'Vier auf einen Zug!  +') + total.toLocaleString('de-DE') + ' Punkte!',
        1.25,
      )
    }
    if (joint && this.bowl.full) {
      this.beginSmoke(false)
      return
    }
    if ((this.mode === 'classic' && this.count >= target) || (this.mode === 'rush' && this.remaining <= 0))
      this.finish()
  }
  private tick(dt: number) {
    this.time = this.mode === 'rush' ? Math.min(rushSeconds, this.time + dt) : this.time + dt
    if (this.wave > 0) this.wave = this.wave >= 0.85 ? 0 : Math.min(0.85, this.wave + dt)
    this.grab = Math.max(0, this.grab - dt)
    this.cooldown = Math.max(0, this.cooldown - dt)
    if (this.feedback > 0 && (this.feedback -= dt) <= 0) $('feedback').textContent = ''
    if (this.bowlNoticeTime > 0 && (this.bowlNoticeTime -= dt) <= 0) $('bowlNotice').hidden = true
    if (this.bowl.full && !this.smoke && !this.havoc.crushing) this.beginSmoke(false)
    this.throws.update(dt)
    if (this.smoke) {
      this.smoking(dt)
      return
    }
    if (this.mode === 'rush' && this.remaining <= 0) {
      this.finish()
      return
    }
    if (this.mode === 'rush' && !this.bountyCarried) {
      this.bountyLeft = Math.max(0, this.bountyLeft - dt)
      if (!this.bountyLeft) this.newBounty()
    }
    this.comboLeft = Math.max(0, this.comboLeft - dt)
    if (!this.comboLeft && this.combo) {
      this.comboGuests.clear()
      this.combo = 0
      this.comboMax = comboWindow
    }
    this.special.tick(dt)
    this.reign.tick(dt)
    this.move(dt)
    if (this.bufferedGrab > 0) {
      this.bufferedGrab -= dt
      if (!this.holding && !this.movement.diving) this.tryGrab()
    }
  }
  update(dt: number, menu: boolean) {
    if (!menu && !this.finished) dt = this.combat.advance(dt, this)
    this.clock += dt
    for (const mat of this.world.animated) mat.setFloat('clock', this.clock)
    if (!menu && !this.finished) this.tick(dt)
    this.crowd.update(dt, menu)
    const p = this.player
    this.props.update(dt, menu || this.finished)
    for (const n of this.guests) if (n.mode === 'free') this.crowd.draw(n, menu)
    this.grip.prepare(this, dt)
    this.throws.pose()
    if (this.props.held) this.grip.poseProp(this, this.props.held)
    if (!menu) this.combat.animate(this, this.reign.strike)
    this.drawHero(dt, menu)
    this.cameraView(menu, dt)
    if (!menu && !this.finished) {
      const hand = this.grip.anchor(this)
      this.props.carry(hand, dt)
      this.ragdolls.update(dt, hand)
      this.havoc.update(dt, hand)
    }
    this.demolition.draw(menu || this.finished ? 0 : dt)
    this.reign.draw(dt, menu)
    if (!menu && !this.finished && !this.smoke) this.special.draw()
    let focus: Guest | undefined
    if (!menu && !this.finished) {
      focus = this.ui()
      this.mapTick -= dt
      if (this.mapTick <= 0) {
        this.mapTick = 0.061
        if (!this.minimal) this.drawMap()
        this.sound.evolve(this.reign.tier, this.reign.bong > 0)
        this.sound.shore(p.z)
      }
    }
    this.tags.draw(menu, focus)
    this.world.christmas.draw(this)
    this.fx.render(dt, this.camera.rotation.y)
  }
  private drawHero(dt: number, menu: boolean) {
    const hero = this.at,
      h = hero.mesh,
      p = this.player
    this.hero.forEach((a, i) => a.mesh.setEnabled(i === this.heroIndex))
    h.subMeshes[0].indexCount = hero.tiers[menu ? 0 : this.reign.tier]
    // Hide the body from the eye camera but keep its full animated outline
    // in the directional shadow pass, even while the wearer is looking down.
    h.layerMask = menu || this.cam.firstMix < 0.71 || this.smoke > 0 ? this.camera.layerMask : 0
    if (this.lastHero !== this.character) {
      this.lastHero = this.character
      this.switchDelay = 0.26
    }
    this.switchDelay = Math.max(0, this.switchDelay - dt)
    const pop = (this.holding ? 0 : 0.096) * sin((pi * this.switchDelay) / 0.26)
    h.scaling.set(1 - pop, 1 + pop, 1 - pop)
    if (menu) {
      h.position.set(1.15, 0.016 + 0.017 * sin(this.clock * 2.26), -9.6)
      h.rotation.set(
        -0.026,
        (this.towel ? pi + 0.19 : 0.285) + this.menuAngle + 0.082 * sin(this.clock * 0.82),
        -0.014 + 0.017 * sin(this.clock * 1.9),
      )
      hero.pose.set(this.clock * 2.9, 0.067, 0, 0.053)
      hero.motion.set(0, 0, 0, this.clock)
    } else {
      h.position.set(p.x, p.y + 0.001, p.z)
      h.rotation.set(0, this.yaw + this.special.rotation, 0)
      hero.pose.set(
        this.step,
        this.run,
        p.vz * cos(this.yaw) + p.vx * sin(this.yaw) < -0.28 ? -1 : 1,
        this.smoke ? 0 : this.grip.weight || sin(pi * clamp(this.grab / 0.33)),
      )
      hero.motion.set(this.movement.jumpPose, this.movement.sprint, this.lateral, this.clock)
    }
    const ritualTime = this.roll.active ? 0 : this.smoke
    if (ritualTime) this.ritual.pose(this)
    const { heat, burn } = this.ritual.view(ritualTime, this.fx, this.leaf)
    this.bowl.draw(dt, this.clock, heat, burn)
    this.fx.shadow(h.position.x, h.position.z, 1.84 * h.scaling.y, ritualTime ? 0 : p.y)
    // Project the stance phase onto the pavement. Swing and airborne
    // feet fade independently, even during backward or sideways movement.
    if (!ritualTime && h.position.y < 0.24) {
      const run = menu || this.smoke ? 0 : this.run
      const angle = hero.pose.x,
        cycle = sin(angle),
        stride = cos(angle)
      const yaw = h.rotation.y + this.lateral * (hero.pose.z < -0.5 ? -1.423 : 1.423)
      const len = hero.rig.x - 0.195,
        boost = this.movement.sprint
      const forward =
        len * stride * run * (0.491 + 0.018 * boost) * (1 + (0.442 + 0.041 * boost) * (1 - stride * stride))
      const spread = 0.206 + (this.leaf ? 0.039 : 0.083) * (1 - smooth(run / 0.537))
      for (const s of [-1, 1]) {
        const turn = s * (this.leaf ? 0.853 - 0.733 * run : 0.971 - 0.838 * run)
        const lift =
          h.position.y +
          run * (Math.max(0, -cycle * s) * 0.338 + smooth((Math.abs(stride) - 0.347) / 0.617) * 0.158)
        this.fx.sole(
          h.position.x,
          h.position.z,
          yaw,
          s * spread + sin(turn) * 0.058,
          s * forward + cos(turn) * 0.058,
          0.201,
          0.361,
          lift,
          0.607,
          turn,
        )
      }
    }
    this.puff -= dt
    if (this.puff <= 0) {
      this.puff = 0.137
      if (this.character === 'joint' && !ritualTime && (menu || !this.first))
        this.fx.smoke(
          h.position.x + sin(h.rotation.y) * this.run * 0.14,
          h.position.y + 2.46,
          h.position.z + cos(h.rotation.y) * this.run * 0.14,
          0.185,
        )
    }
  }
  cameraView(menu: boolean, dt: number) {
    this.cam.view(menu, dt)
  }
  private carryPrompt(arrow: string) {
    const joint = this.movement.grounded ? '<span><kbd>F</kbd> Als Joint rauchen</span>' : ''
    if (this.near) {
      const action = this.bowl.count === capacity - 1 ? 'Bong füllen & rauchen' : 'Bong füllen'
      return `<span><kbd>E</kbd> ${action} · ${this.bowlFraction}</span>${joint}`
    }
    if (this.minimal)
      return `<span class="bongGuide">${arrow} Zur Bong bringen · ${this.bowlFraction}</span>${joint}`
    return `<span><kbd>E</kbd> Loslassen</span>${joint}`
  }
  private actionPrompt(focused: Guest | undefined, arrow: string) {
    if (this.smoke) {
      if (this.minimal || !this.roll.active || this.smoke >= this.skipAfter) return ''
      return this.smoke < 1.17 ? 'Tabak einstreuen …' : 'Joint drehen …'
    }
    if (this.havoc.crushing) return this.minimal ? '' : 'Blutfaust!'
    if (this.throws.aiming || this.movement.diving || this.props.held || this.props.focused) return ''
    if (!this.minimal && this.movement.canDive) return '<kbd>Leertaste</kbd> Stampfen'
    if (this.carried) return this.carryPrompt(arrow)
    if (this.minimal) return ''
    if (focused) {
      const tag = focused === this.bountyTarget ? ' · Kopfgeld' : focused.personality === 'vip' ? ' · VIP' : ''
      return '<kbd>E</kbd> Greifen' + tag
    }
    return this.mode !== 'free' && this.time < 6 && !this.reign.souls
      ? 'Mit E oder Linksklick einen Gast greifen'
      : ''
  }
  ui() {
    const p = this.player,
      d = dist(p, center),
      n = this.carried
    this.near = d < 3.92
    const delta = !this.minimal || n ? angle(Math.atan2(center.x - p.x, center.z - p.z) - this.yaw) : 0
    const arrow = Math.abs(delta) > 2.64 ? '↓' : Math.abs(delta) > 0.23 ? (delta < 0 ? '←' : '→') : '↑'
    // Show one small ground ring while pursuing a guest or lining up a follow-up.
    const preview =
      !this.minimal ||
      this.first ||
      this.run > 0.08 ||
      !!this.reign.field ||
      this.reign.joint > 0 ||
      this.ragdolls.active.size > 0
    const target =
      !this.finished && !this.smoke && !this.movement.diving && !this.throws.aiming && !this.holding
        ? this.pick()
        : undefined
    this.props.focused = target && !('mode' in target) ? target : undefined
    const focused = preview && target && 'mode' in target ? target : undefined
    const tip = $('cameraTip')
    if (!tip.hidden && (this.time >= 3.7 || this.smoke || this.holding || this.throws.aiming)) tip.hidden = true
    $('cross').classList.toggle('santa', this.throws.santaLocked)
    $('cross').classList.toggle('aim', !!focused || this.throws.locked || this.throws.santaLocked)
    $('hud').classList.toggle('carrying', !!n && !this.smoke)
    this.havoc.ui()
    this.reign.ui()
    $('actions').hidden = !n || !!this.smoke || this.havoc.crushing || (this.minimal && !this.throws.aiming)
    $('throwHelp').hidden = this.throws.aiming
    $('power').hidden = !this.throws.aiming
    if (this.throws.aiming) {
      $('powerFill').style.transform = 'scaleX(' + this.throws.power + ')'
      $('power').classList.toggle('santa', this.throws.santaLocked)
      $('power').classList.toggle('locked', this.throws.locked || this.throws.santaLocked)
      $('aimText').textContent = this.throws.santaLocked
        ? 'Schlitten erfasst · Loslassen!'
        : this.throws.locked
          ? 'Kopf im Visier · Loslassen!'
          : this.throws.power >= 1
            ? 'Kraftwurf · Loslassen!'
            : 'Halten zum Aufladen'
    }
    const prompt = this.actionPrompt(focused, arrow)
    const text = (id: string, s: string) => {
      if ($(id).textContent !== s) $(id).textContent = s
    }
    if ($('prompt').dataset.msg !== prompt) {
      $('prompt').innerHTML = prompt
      $('prompt').dataset.msg = prompt
    }
    text('score', String(this.mode === 'classic' ? this.count : this.reign.souls))
    $('cross').style.opacity = this.smoke || (!this.first && !this.throws.aiming) ? '0' : '1'
    if (this.minimal) {
      $('hud').classList.remove('opening')
      return focused
    }
    $('cargo').hidden = !n || !!this.smoke
    if (n) text('capacity', n.personality === 'vip' ? 'VIP in der Hand' : 'Gast in der Hand')
    text('bowlLevel', this.bowl.count * 25 + ' %')
    $('bowlBar').style.transform = 'scaleX(' + this.bowl.count / capacity + ')'
    text('bowlPoints', this.bowl.count ? '+' + this.bowl.value.toLocaleString('de-DE') : '')
    $('marker').style.left = 50 + 29 * clamp(delta / 1.3, -1, 1) + '%'
    $('marker').classList.toggle('on', !!n)
    $('marker').style.display = this.smoke || this.bowlNoticeTime > 0 ? 'none' : 'flex'
    text('distance', 'Bong · ' + Math.round(Math.max(0, d - glassRadius)) + ' m')
    text('arrow', arrow)
    $('hud').classList.toggle(
      'opening',
      !this.smoke &&
        !this.first &&
        this.time < 3.6 &&
        !focused &&
        !this.props.focused &&
        !this.props.held &&
        this.feedback <= 0 &&
        !this.movement.canDive &&
        !this.near &&
        !this.reign.souls &&
        !this.cooldown &&
        !n &&
        Math.hypot(p.z + 7.8, p.x) < 1.9,
    )
    $('meter').style.display = this.smoke ? 'block' : 'none'
    ;($('meter').firstElementChild as HTMLElement).style.width =
      clamp(this.smoke / this.smokeDuration) * 100 + '%'
    const tips = document.querySelector<HTMLElement>('.tips')
    if (tips)
      tips.style.opacity = this.smoke ? '0' : this.time < 15 && p.y < 0.078 && this.run < 0.79 ? '1' : '.32'
    return focused
  }
  drawMap() {
    radar(this, $('map') as HTMLCanvasElement)
  }
}
