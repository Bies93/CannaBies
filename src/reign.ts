import type { ContactKind } from './contactArt'
import { Dominion } from './dominion'
import type { Game } from './game'
import type { Guest } from './gameplayCrowd'
import { sin, cos, clamp, pi, type P } from './geo'
import { dist, type Point } from './physics'
import { SpellArt, amber, jade, violet, surf } from './spellArt'
import { front, type Strike } from './combat'
import { powerHUD } from './powerHUD'

export const milestones = [0, 3, 7, 13, 22]
const titles = [
  ['Funke', 'Glutträger', 'Höllenzigarre', 'Aschefürst', 'Die letzte Glut'],
  ['Keimling', 'Dornenträger', 'Henkerskraut', 'Wurzelkönig', 'Die letzte Ernte'],
  ['Frottee', 'Wellenreiter', 'Fleckenteufel', 'Flutkönig', 'Die letzte Wäsche'],
]
export const relics = [
  ['Zunder', 'Bis zu 28 % kürzere Schlagpausen'],
  ['Amboss', 'Würfe lösen ein Beben aus. Größerer Stampfradius'],
  ['Gewitter', 'Kombo trifft einen weiteren Gast'],
]
export const vulnerable = (n: Guest) => n.mode === 'free' || n.mode === 'ragdoll'
const point = (n: Guest): P => [n.x, n.lift + n.size * 0.63, n.z]
export type Gust = Point & { y: number; yaw: number; age: number; reach: number }
export type Field = Point & {
  age: number
  radius: number
  delay: number
  leaf: boolean
  wave?: { dx: number; dz: number; speed: number }
}
// Every final outcome passes through eliminate() or ritual(), never both.
// Inventory, ragdoll contacts, the bounty and timed objectives keep their own rules.
export class Reign {
  readonly art: SpellArt
  readonly dominion: Dominion
  slain = 0
  spellKills = 0
  clean = false
  combined = false
  tier = 0
  relic = 1
  joint = 0
  bong = 0
  wait = 0
  interval = 1
  private rising = 0
  private gustWait = 0
  private gust?: Gust
  strike?: Strike
  private nextBeat = 1
  private chainTime = 0
  private queued = 0
  private chainHero = -1
  field?: Field
  private lastReward = 0
  private announcement = 0
  private priority = 0
  message = ''
  sub = ''
  constructor(private g: Game) {
    this.art = new SpellArt(g)
    this.dominion = new Dominion(g)
  }
  get souls() {
    return this.g.count + this.slain
  }
  get title() {
    return titles[this.g.heroIndex][this.tier]
  }
  get attackName() {
    return this.g.towel ? 'Peitschenhieb' : this.g.leaf ? 'Dornenfächer' : 'Glutsichel'
  }
  get speed() {
    return 1 + 0.044 * this.tier + (this.joint > 0 ? 0.16 : 0)
  }
  get extraReach() {
    return this.joint > 0 ? 2.25 : 0
  }
  get recovery() {
    return 1 - this.tier * 0.098
  }
  get moonRadius() {
    return 6.1 + 0.61 * this.tier + (this.bong ? 2 : 0)
  }
  get castPose() {
    if (this.g.holding || this.g.smoke) return 0
    return Math.max(
      this.g.special.intensity,
      this.gust ? sin(pi * clamp(this.gust.age / 0.31)) : 0,
      this.strike ? sin(pi * clamp(this.strike.age / (this.strike.beat === 3 ? 0.64 : 0.46))) : 0,
      this.field ? sin(pi * clamp(this.field.age / 0.65)) : 0,
    )
  }
  get fury() {
    return this.relic === 2 && this.tier > 0
  }
  reset() {
    this.slain = this.spellKills = this.tier = this.wait = this.lastReward = 0
    this.rising = this.joint = this.bong = 0
    this.announcement = this.priority = 0
    this.message = this.sub = ''
    this.combined = this.clean = false
    this.field = undefined
    this.gust = undefined
    this.gustWait = 0
    this.relic = 1
    this.strike = undefined
    this.nextBeat = 1
    this.queued = this.chainTime = 0
    this.art.reset()
    this.dominion.reset()
  }
  announce(message: string, sub: string, priority = 1, duration = 2.45) {
    if (this.announcement > 0.29 && priority < this.priority) return
    this.message = message
    this.sub = sub
    this.announcement = duration
    this.priority = priority
  }
  choose(which: number) {
    if (this.g.finished || this.g.smoke) return
    if (!this.tier)
      return this.g.say(
        'Passiver Bonus ab Stufe II · Besiege noch ' +
          (milestones[1] - this.souls) +
          (milestones[1] - this.souls === 1 ? ' Gast' : ' Gäste'),
        1.65,
        true,
      )
    if (!relics[which - 1]) return
    this.relic = which
    if (this.g.minimal) this.g.say(relics[which - 1].join(' · '), 2.15, true)
    this.announce('Relikt · ' + relics[which - 1][0], relics[which - 1][1], 4)
    this.g.sound.play('latch', 0.6, 1.6)
  }
  private promote() {
    const g = this.g
    const before = this.tier
    while (this.souls >= milestones[this.tier + 1]) this.tier++
    if (before === this.tier) {
      // After the crown, keep rewarding an endless run without unbounded stat growth.
      if (this.tier === 4 && this.souls >= this.lastReward + 12) {
        this.lastReward += 12
        g.points += 1000
        g.havoc.refill()
        g.cooldown = this.wait = 0
        this.announce('Serie · +1.000', 'Blutmond und Magie wieder bereit')
      }
      return
    }
    this.lastReward = milestones[this.tier]
    this.rising = 1.52
    if (!this.strike) this.wait = 0
    g.cooldown = 0
    if (this.tier === 4) g.havoc.refill()
    this.announce(
      'Stufe ' + ['I', 'II', 'III', 'IV', 'V'][this.tier] + ' · ' + this.title,
      [
        '',
        'Zunder aktiv · Relikt in der Pause wechseln',
        g.leaf ? 'Stampfen zieht Gäste an' : 'Stampfen schleudert Gäste höher',
        g.towel
          ? 'Die Flutwelle bricht ein zweites Mal'
          : g.leaf
            ? 'Der Käfig lässt außen Fangranken wachsen'
            : 'Am Rand des Schlunds bricht Feuer aus',
        'Zweite Blutmondwelle · Alle 12 Siege laden Blutmond und Magie',
      ][this.tier],
      2,
      3,
    )
    g.sound.cue('rise')
  }
  eliminate() {
    this.slain++
    if (this.slain >= 12 && !this.g.count) this.clean = true
    this.promote()
  }
  // Smoke only modifies the next actions chosen by the player. There is
  // no timer that can pick a target or perform an attack on its own.
  ritual(joint: boolean) {
    const g = this.g
    this.promote()
    this.g.special.recharge()
    this.wait = g.cooldown = 0
    if (joint) {
      this.joint = Math.min(24, this.joint + 12)
      this.announce('Rauchgriff', 'Weiter greifen und schneller laufen', 3)
    } else {
      this.bong = Math.min(32, this.bong + 16)
      g.havoc.refill()
      this.announce('Königszug', 'Mehr Reichweite für deine Angriffe · Blutmond bereit', 3)
    }
    if (this.bong && this.joint) {
      this.combined = true
      this.announce('Doppelrausch', 'Der erste Kombotreffer löst einen Kettenblitz aus', 4)
    }
    g.sound.cue(joint ? 'spirit' : 'rise')
  }
  // A short, directional impulse independent of the hero's active field.
  // Positions, steering and sight are evaluated once, at the moment of contact.
  push() {
    const g = this.g,
      p = g.player
    if (
      this.gustWait > 0 ||
      g.finished ||
      g.smoke ||
      g.carried ||
      g.havoc.crushing ||
      g.throws.aiming ||
      g.movement.diving
    )
      return
    const yaw = g.yaw,
      dx = sin(yaw),
      dz = cos(yaw),
      reach = 4.8 + 0.21 * this.tier
    const force = (at: Point, y: number) => {
      const x = at.x - p.x,
        z = at.z - p.z,
        ahead = x * dx + z * dz,
        d = Math.hypot(x, z)
      if (
        ahead < 0 ||
        d > reach ||
        Math.abs(x * dz - z * dx) > 0.53 + ahead * 0.65 ||
        Math.abs(y - p.y - 0.95) > 1.9 ||
        !g.town.sight(p, at, p.y + 1.12, y)
      )
        return 0
      return 9.3 - (3.1 * d) / reach
    }
    let hits = 0
    for (const n of g.guests) {
      if (!vulnerable(n)) continue
      const k = force(n, n.lift + 0.53)
      if (!k) continue
      g.ragdolls.knock(n, k * dx, 3.8, k * dz)
      hits++
    }
    for (const b of g.props.bodies) {
      if (!g.props.loose(b)) continue
      const k = force(b, b.y)
      if (!k) continue
      b.vx = dx * k * 1.52
      b.vz = dz * k * 1.52
      b.vy = 2.4 + b.r
      b.angle = yaw
      b.spin = 14
      b.kicked = 2.4
      b.quiet = 0.26
      hits++
    }
    this.gustWait = 1.05
    this.gust = { x: p.x, y: p.y, z: p.z, yaw, age: 0, reach }
    g.cam.shake = Math.max(g.cam.shake, hits ? 0.087 : 0.043)
    g.sound.play('wave', 0.52, 1.63)
    if (hits) {
      g.combat.impact(Math.min(0.86, 0.5 + hits * 0.12))
      g.sound.play('impact', 0.61, 0.91)
    }
  }
  skill() {
    // Find a visible point along the ground, stopping in front of solid scenery.
    const g = this.g,
      p = g.player
    if (g.towel) {
      const dx = sin(g.yaw),
        dz = cos(g.yaw)
      this.field = {
        x: p.x,
        z: p.z,
        age: 0,
        delay: 1.55,
        leaf: false,
        radius: 2.24 + 0.295 * this.tier + (this.bong ? 0.84 : 0),
        wave: { dx, dz, speed: 6.14 },
      }
      g.cam.shake = 0.086
      g.sound.play('vortex', 0.76, 1.08)
      g.say('Flutwelle · Nochmals drücken zum Brechen', 1)
      return
    }
    let x = p.x,
      z = p.z
    const reach = clamp(6.75 - g.look * 4.85, 2.1, 9.45)
    for (let i = 0.19; i <= reach; i += 0.19) {
      const u = p.x + sin(g.yaw) * i,
        v = p.z + cos(g.yaw) * i
      if (!g.town.clear(u, v, 0.12, 0.43)) break
      x = u
      z = v
    }
    const leaf = g.leaf
    this.field = {
      x,
      z,
      age: 0,
      leaf,
      delay: leaf ? 1.86 : 1.13,
      radius: (leaf ? 4.6 : 4.15) + 0.36 * this.tier + (this.bong ? 1.25 : 0),
    }
    g.cam.shake = 0.11
    this.art.bolt([p.x, p.y + 1.31, p.z], [x, 0.087, z], leaf ? jade : amber)
    g.sound.play('vortex', 0.83, leaf ? 1.32 : 0.74)
    g.say(leaf ? 'Dornenkäfig · Greif dir einen Gast' : 'Höllenschlund!', 0.99)
  }
  detonate() {
    const f = this.field
    if (!f || f.age >= f.delay) return false
    // Buffer a fast double tap until the field is visible.
    f.delay = Math.min(f.delay, Math.max(0.27, f.age + 0.001))
    return true
  }
  private erupt(dt: number) {
    const f = this.field!,
      g = this.g
    const before = f.age
    const tide = f.wave
    if (tide && before < f.delay) {
      // Keep the crest and its hit volume together. A second press shortens
      // the lifetime without teleporting the wave to its original endpoint.
      const distance = tide.speed * Math.min(dt, f.delay - before)
      const x = f.x + tide.dx * distance,
        z = f.z + tide.dz * distance
      if (g.town.clear(x, z, 0.22, 0.46)) {
        f.x = x
        f.z = z
      } else f.delay = before + dt
    }
    const color = tide ? surf : f.leaf ? jade : amber
    f.age += dt
    if (before < f.delay && f.age >= f.delay) {
      let hits = 0
      for (const n of g.guests) {
        if (!vulnerable(n) || dist(f, n) > f.radius || !g.town.sight(f, n, 0.83, n.lift + 0.53)) continue
        this.destroy(n, color, f)
        hits++
      }
      for (const b of g.props.bodies) {
        if (!g.props.loose(b)) continue
        const d = dist(f, b)
        if (d > f.radius || !g.town.sight(f, b, 0.76, b.y)) continue
        b.vx += ((b.x - f.x) * 9) / Math.max(0.26, d)
        b.vz += ((b.z - f.z) * 9) / Math.max(0.26, d)
        b.vy = 6.6
        b.kicked = 1.98
      }
      g.demolition.hit(f, f.radius, 2.51)
      if (this.tier >= 3 && !tide) this.dominion.bloom(f, f.radius, f.leaf)
      this.art.flare([f.x, 0.6, f.z], color, 1.56)
      this.art.shock(f, f.radius, color)
      g.throws.impacts.rubble.emit(f.x, f.z, f.radius, color, 1.08)
      g.cam.shake = Math.max(g.cam.shake, 0.21)
      if (hits) g.combat.impact(Math.min(1, 0.77 + 0.074 * hits))
      if (tide) g.sound.play('impact', 0.8, 0.82)
      else g.sound.cue(f.leaf ? 'briar' : 'eclipse')
      if (hits)
        g.say(
          (tide ? 'Weggespült' : f.leaf ? 'Geerntet' : 'Gegrillt') + ' · ' + hits + ' Treffer  +' + hits * 110,
          1,
        )
    }
    if (tide && this.tier >= 3 && before < f.delay + 0.415 && f.age >= f.delay + 0.415) {
      const radius = f.radius * 1.52
      this.art.shock(f, radius, surf)
      for (const n of g.guests)
        if (vulnerable(n) && dist(f, n) < radius && g.town.sight(f, n, 0.67, n.lift + 0.53))
          this.destroy(n, surf, f)
    }
    if (f.age > f.delay + 0.78) this.field = undefined
  }
  interruptStrike() {
    this.strike = undefined
    this.queued = this.chainTime = 0
  }
  attack(buffer = true) {
    const g = this.g,
      p = g.player
    if (g.finished || g.smoke || g.holding || g.havoc.crushing || g.throws.aiming || g.movement.diving) return
    if (this.strike || this.wait > 0) {
      if (buffer && this.wait < 0.16) this.queued = 0.165
      return
    }
    const beat = this.chainTime > 0 && this.chainHero === g.heroIndex ? this.nextBeat : 1
    this.chainHero = g.heroIndex
    this.nextBeat = (beat % 3) + 1
    this.queued = 0
    const finisher = beat === 3
    const burst = this.tier && this.relic === 1
    const base = finisher ? 1.32 : beat === 1 ? 0.79 : 0.77
    this.interval = Math.max(finisher ? 0.67 : 0.465, base * (1 - this.tier * 0.04) * (burst ? 0.72 : 1))
    this.wait = this.interval
    this.chainTime = this.wait + 0.72
    const empowered = this.bong > 0
    this.strike = {
      x: p.x,
      y: p.y,
      z: p.z,
      age: 0,
      yaw: g.yaw,
      leaf: g.leaf,
      towel: g.towel,
      beat,
      length: (finisher ? 5.8 : g.towel ? 5.84 : g.leaf ? 7.7 : 6.7) + this.tier * 0.9 + (empowered ? 3 : 0),
      arc: finisher
        ? pi
        : (g.towel ? 0.965 : g.leaf ? 0.49 : 0.71) +
          this.tier * 0.055 +
          (empowered ? 0.17 : 0) +
          (beat === 2 ? 0.18 : 0),
      targets: finisher ? Infinity : (g.towel ? 5 : g.leaf ? 3 : 4) + this.tier + (empowered ? 3 : 0),
      hits: 0,
      empowered,
      jumps: (this.tier && this.relic === 3 ? 1 : 0) + (empowered && this.joint ? 2 : 0),
    }
    if (finisher) g.sound.play('vortex', 0.46, 1.52)
  }
  // Sweep the distance travelled since the last frame. Sample the hand's
  // origin on release so a sprint during the windup does not leave it behind.
  private sweep(dt: number) {
    const s = this.strike
    if (!s) return
    const g = this.g,
      before = front(s)
    s.age += dt
    const now = front(s),
      finish = s.beat === 3
    if (before < 0) {
      s.x = g.player.x
      s.z = g.player.z
      s.y = g.player.y
      s.yaw = g.yaw
      if (now >= 0) {
        g.sound.cue(s.leaf ? 'briar' : 'cut')
        if (finish) {
          g.sound.play('impact', 0.72, 0.52)
          this.art.shock(s, s.length, s.towel ? surf : s.leaf ? jade : amber)
        }
      }
    }
    if (now >= 0 && before < 1) {
      const start = clamp(before) * s.length,
        end = clamp(now) * s.length
      g.demolition.hit(s, end, finish ? 2.51 : 0.83 + 0.18 * this.tier, s, s.yaw, s.arc)
      const nearby: Guest[] = []
      for (const n of g.guests) {
        if (!vulnerable(n)) continue
        const d = dist(s, n)
        if (d > end + 0.32 || d < start - 0.32) continue
        const facing = (n.x - s.x) * sin(s.yaw) + (n.z - s.z) * cos(s.yaw)
        if (!finish && facing < d * cos(s.arc) - 0.23) continue
        if (g.town.sight(s, n, s.y + 1.12, n.lift + 0.42)) nearby.push(n)
      }
      nearby.sort((a, b) => dist(s, a) - dist(s, b))
      for (const n of nearby) {
        if (s.hits >= s.targets) break
        if (!vulnerable(n)) continue
        const az = Math.atan2(n.x - s.x, n.z - s.z)
        const side = s.beat === 2 ? -1 : 1
        this.destroy(n, s.towel ? surf : s.leaf ? jade : amber, s, 110, {
          kind: s.towel ? 'spray' : 'sweep',
          angle: az + side * (finish ? 0.47 : 0.79),
          tilt: side,
          speed: finish ? 17.4 : s.beat === 2 ? 13.8 : 11,
        })
        if (!s.hits && this.tier > 0) this.dominion.recoil(n, s.leaf, s.towel)
        if (!s.hits) {
          const power = finish ? 1 : s.beat === 2 ? 0.76 : 0.59
          g.combat.impact(power, finish ? 0.48 : s.beat === 1 ? -1 : 1)
          g.sound.play('impact', 0.31 + 0.29 * power, finish ? 0.74 : s.beat === 2 ? 0.93 : 1.09)
          // Kick a directional fan of powder off the actual contact,
          // once per stroke, regardless of how many guests were hit.
          const snow = g.world.christmas.enabled
          const dust: P = snow ? [0.81, 0.87, 0.96] : [0.56, 0.425, 0.32]
          const count = finish ? 12 : 6
          for (let j = 0; j < count; j++) {
            const angle = az + side * (j / (count - 1) - 0.5) * 1.95
            const speed = power * (2.68 + (j % 4) * 0.69)
            g.fx.spawn(
              1,
              n.x,
              0.063 + n.lift,
              n.z,
              sin(angle) * speed,
              0.59 + (j % 3) * 0.51,
              cos(angle) * speed,
              0.083 + 0.073 * power,
              dust,
              0.27 + 0.04 * (j % 4),
              0.53,
            )
          }
        }
        s.hits++
        if (s.jumps) {
          this.chain(n, s.jumps)
          s.jumps = 0
        }
      }
      for (const b of g.props.bodies) {
        if (!g.props.loose(b)) continue
        const d = dist(s, b)
        if (
          d > end ||
          d <= start ||
          (!finish && (b.x - s.x) * sin(s.yaw) + (b.z - s.z) * cos(s.yaw) < d * cos(s.arc))
        )
          continue
        if (!g.town.sight(s, b, s.y + 0.95, b.y)) continue
        const v = (finish ? 10 : 5) / Math.max(d, 0.2)
        b.vx += (b.x - s.x) * v
        b.vz += (b.z - s.z) * v
        b.vy = finish ? 5 : 2.4
        b.kicked = 1.6
      }
    }
    if (s.age >= (finish ? 0.64 : 0.46)) {
      if (s.hits > 1)
        g.say(
          (finish ? 'Rundschlag' : s.towel ? 'Peitschenhieb' : s.leaf ? 'Dornenfächer' : 'Glutsichel') +
            ' · ' +
            s.hits +
            ' auf einmal!',
          0.91,
        )
      this.strike = undefined
    }
  }
  destroy(
    n: Guest,
    color: P,
    from: Point = this.g.player,
    points = 110,
    hit?: { kind: ContactKind; angle: number; tilt: number; speed: number },
  ) {
    if (!vulnerable(n)) return
    const g = this.g,
      a = point(n)
    const d = Math.max(0.2, dist(n, from))
    this.art.flare(a, color, 0.46)
    const vx = hit ? sin(hit.angle) * hit.speed * 0.66 : ((n.x - from.x) * 8) / d
    const vz = hit ? cos(hit.angle) * hit.speed * 0.66 : ((n.z - from.z) * 8) / d
    if (hit) g.throws.impacts.contacts.add(hit.kind, a, hit.angle, hit.tilt)
    g.splat(n, n.x, n.z, vx, vz, hit?.speed ?? 13, a[1], [0, 1, 0], color)
    g.points += points
    g.havoc.record('spell')
    this.spellKills++
  }
  private nearest(from: Point, reach: number, height = 0.54) {
    let best: Guest | undefined
    for (const n of this.g.guests) {
      if (!vulnerable(n)) continue
      const d = dist(n, from)
      if (d >= reach || !this.g.town.sight(from, n, height, n.lift + 0.48)) continue
      best = n
      reach = d
    }
    return best
  }
  private chain(from: Point, jumps: number) {
    for (let i = 0; i < jumps; i++) {
      const other = this.nearest(from, 4.65)
      if (!other) break
      this.art.bolt([from.x, 0.68, from.z], point(other), violet)
      this.destroy(other, violet, from)
      from = other
    }
  }
  impact(x: number, z: number) {
    if (!this.fury) return
    const at = { x, z },
      radius = 2.63
    for (const n of this.g.guests)
      if (vulnerable(n) && dist(at, n) < radius && this.g.town.sight(at, n, 0.79, n.lift + 0.48))
        this.destroy(n, violet, at)
    this.art.shock(at, radius, violet)
  }
  tick(dt: number) {
    const g = this.g
    this.dominion.tick(dt)
    this.gustWait = Math.max(0, this.gustWait - dt)
    if (this.gust && (this.gust.age += dt) > 0.32) this.gust = undefined
    this.announcement -= dt
    if (this.announcement <= 0) {
      this.message = this.sub = ''
      this.priority = 0
    }
    this.rising = Math.max(0, this.rising - dt)
    this.joint = Math.max(0, this.joint - dt)
    this.bong = Math.max(0, this.bong - dt)
    this.wait = Math.max(0, this.wait - dt)
    this.chainTime -= dt
    this.sweep(dt)
    if (g.holding || g.movement.diving) this.queued = 0
    if (g.keys.has('Digit1') || g.keys.has('TouchStrike') || this.queued > 0) this.attack(false)
    this.queued = Math.max(0, this.queued - dt)
    if (this.field) this.erupt(dt)
  }
  draw(dt: number, menu: boolean) {
    const g = this.g
    this.art.environment(dt, menu)
    if (menu || g.finished) return
    if (g.smoke) {
      this.art.rift(undefined)
      return
    }
    this.dominion.draw()
    if (this.gust) this.art.wind(this.gust)
    if (this.strike) this.art.slash(this.strike)
    this.art.rift(this.field)
    this.art.aura(this.rising)
  }
  ui() {
    powerHUD(this.g)
  }
}
