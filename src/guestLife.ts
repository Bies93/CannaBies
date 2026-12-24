import type { Game } from './game'
import type { Guest } from './gameplayCrowd'
import type { Sound } from './sound'
import { clamp, cos, sin, Vector4 } from './geo'
import { dist, type Point } from './physics'

export class GuestLife {
  // Signed shielding arm, loss of balance, exertion, vocal envelope.
  readonly acting = new Vector4()
  // Stable wardrobe seed, transferred blood, local direction, road dust.
  readonly wear = new Vector4()
  readonly voice: string
  readonly pitch: number
  readonly rhythm: number
  readonly nerve: number
  readonly build: number
  danger = { x: 0, z: 0 }
  alarm = 0
  response = 0
  guard = 0
  trip = 0
  foot = 0
  footing = 0
  breath = 0
  shoe = 0
  look = 0
  gaze = 0
  grimace = 0
  friend?: Guest
  visit = 0
  last = ''
  constructor(id: number, female: boolean, build: number) {
    this.wear.x = id + 1
    this.voice = female ? 'F' : 'M'
    this.pitch = 0.89 + 0.112 * (1 + sin(id * 17.82))
    this.rhythm = 0.951 + 0.098 * (0.5 + 0.5 * cos(id * 219.48))
    this.nerve = 0.5 + 0.5 * sin(id * 3.761 + 1.93)
    this.build = build
  }
  reset() {
    this.wear.set(this.wear.x, 0, 0, 0)
    this.acting.setAll(0)
    this.alarm =
      this.response =
      this.guard =
      this.trip =
      this.footing =
      this.shoe =
      this.grimace =
      this.gaze =
        0
    this.friend = undefined
    this.visit = 1 + this.nerve * 5
    this.look = 0.5 + this.nerve
    this.foot = 0
    this.breath = 1 + this.nerve
    this.last = ''
  }
  // The closest incident wins. Delay different witnesses so a crowd
  // turns in a ripple, without recursively alarming the whole district.
  witness(n: Guest, at: Point, strength: number, delay: number) {
    if (this.alarm > strength) {
      if (this.response > 0) this.response = Math.min(this.response, delay)
      return
    }
    this.danger.x = at.x
    this.danger.z = at.z
    this.alarm = Math.max(this.alarm, strength)
    this.response = this.response > 0 ? Math.min(delay, this.response) : delay
    this.guard =
      (sin(n.angle) * (n.z - at.z) - cos(n.angle) * (n.x - at.x) < 0 ? -1 : 1) *
      (0.49 + 0.51 * (1 - this.nerve))
  }
  coat(n: Guest, at: Point, amount: number) {
    const w = this.wear
    if (amount > 0.46 * w.y) w.z = Math.atan2(at.x - n.x, at.z - n.z) - n.mesh.rotation.y
    w.y = clamp(w.y + amount)
    this.shoe = Math.max(this.shoe, amount * 0.68)
  }
  update(n: Guest, dt: number) {
    const a = this.acting
    n.cry = Math.max(0, n.cry - dt)
    this.footing = Math.max(0, this.footing - dt)
    this.grimace = Math.max(0, this.grimace - dt)
    this.trip = Math.max(0, this.trip - dt)
    this.visit -= dt
    this.breath -= dt
    this.wear.y = Math.max(0, this.wear.y - dt * 0.017)
    this.wear.w = Math.max(0, this.wear.w - dt * 0.023)
    if (n.mode !== 'free') {
      this.friend = undefined
      this.response = this.alarm = 0
      n.skin[130] = n.skin[131] = 0
    }
    const trapped = n.magnet > 0.02 || n.mode === 'caught'
    const exertion = trapped ? 1 : n.fear > 0 ? clamp(0.24 + n.speed * 0.18) : 0
    a.z += (exertion - a.z) * (1 - Math.exp(-dt * (exertion > a.z ? 3.5 : 0.48)))
    a.x += ((n.mode === 'free' ? this.guard * clamp(n.startle * 2.7) : 0) - a.x) * (1 - Math.exp(-dt * 13))
    a.y = n.mode === 'free' ? sin(Math.PI * clamp(this.trip / 0.55)) * n.sidestep : 0
    a.w = Math.max(a.w * Math.exp(-dt * 11), 0.47 * clamp(this.grimace * 4.3))
  }
}

type Call = 'alarm' | 'scream' | 'hit' | 'catch' | 'struggle' | 'throw' | 'winded'
type Vocal = { sound: NonNullable<ReturnType<Sound['play']>>; n: Guest; level: number; priority: number }

// Keep local voices intelligible. A throw follows the physical body across
// the stereo field and a capture replaces a distant cry if all slots are full.
export class CrowdSound {
  private voices: Vocal[] = []
  private silence = 0
  private footWait = 0
  private last = ''
  constructor(private g: Game) {}
  reset() {
    for (const v of this.voices) v.sound.fade()
    this.voices.length = this.silence = this.footWait = 0
    this.last = ''
  }
  hush(n: Guest) {
    for (const v of this.voices) if (v.n === n) v.sound.fade()
  }
  private pan(n: Guest, d: number) {
    const { player: p, yaw } = this.g
    return (0.87 * ((n.x - p.x) * cos(yaw) - (n.z - p.z) * sin(yaw))) / Math.max(0.92, d)
  }
  private volume(n: Guest, d: number, level: number) {
    const { town, player: p } = this.g
    return (level / (1 + 0.049 * d * d)) * (d < 2 || town.sight(p, n, p.y + 1.3, n.lift + 0.53) ? 1 : 0.23)
  }
  step(n: Guest, hard: boolean) {
    const g = this.g,
      d = dist(n, g.player)
    if (this.footWait > 0 || d > 5.1 || g.smoke || g.finished) return
    const base = hard ? 0.36 : n.fear ? 0.135 : 0.058
    g.sound.play(
      (n.z > 12.84 ? 'wood' : 'step') + Math.floor(g.rng() * 3),
      base / (1 + d * 0.35),
      n.life.pitch * (hard ? 0.78 : 1.28),
      this.pan(n, d),
    )
    this.footWait = hard ? 0.09 : 0.062
  }
  call(n: Guest, kind: Call) {
    const g = this.g,
      l = n.life
    const urgent = kind === 'throw' || kind === 'catch'
    const loud = kind === 'scream' || kind === 'throw'
    const near = urgent || kind === 'struggle'
    const d = dist(n, g.player)
    const priority = urgent ? 4 : near ? 3 : kind === 'hit' ? 2 : loud ? 1 : 0
    if (g.finished || g.smoke || d > 12 || (!near && (this.silence > 0 || n.cry > 0))) return
    const previous = this.voices.find((v) => v.n === n && !v.sound.done)
    if (previous && !urgent) return
    if (previous) previous.sound.fade()
    const active = this.voices.filter((v) => !v.sound.done)
    if (active.length >= 4) {
      const quiet = active.reduce((a, b) => (a.priority < b.priority ? a : b))
      if (quiet.priority >= priority) return
      quiet.sound.fade()
    }
    const f = l.voice === 'F'
    const choices = loud
      ? ['scream' + l.voice, f ? 'panic3' : 'panic1', f ? 'panic2' : 'screamM']
      : kind === 'hit'
        ? ['gasp' + l.voice, 'startle' + l.voice]
        : kind === 'winded' || kind === 'struggle'
          ? ['struggle' + l.voice]
          : kind === 'catch'
            ? ['scream' + l.voice, 'startle' + l.voice, f ? 'panic4' : 'panic0']
            : ['startle' + l.voice, 'gasp' + l.voice, f ? 'panic4' : 'panic0']
    const fresh = choices.filter((s) => s !== l.last && s !== this.last)
    const bank = fresh.length ? fresh : choices
    const name = bank[Math.floor(g.rng() * bank.length)]
    this.last = l.last = name
    const level =
      (urgent ? 0.69 : near ? 0.46 : kind === 'winded' ? 0.29 : 0.52) * (name.startsWith('panic') ? 0.52 : 1)
    const rate = l.pitch * (0.966 + 0.068 * g.rng()) * (kind === 'throw' ? 1.04 : 1)
    n.cry = near ? 0.92 : 1.85 + 1.84 * g.rng()
    this.silence = near ? 0.17 : loud ? 0.38 : 0.23
    l.grimace = loud ? 0.76 : 0.25
    const sound = g.sound.play(name, this.volume(n, d, level), rate, this.pan(n, d), true)
    if (sound) this.voices.push({ n, level, priority, sound })
  }
  update(dt: number) {
    this.silence -= dt
    this.footWait -= dt
    for (let i = this.voices.length - 1; i >= 0; i--) {
      const { sound, n, level } = this.voices[i]
      if (sound.done || n.mode === 'gone' || n.mode === 'splashed' || n.mode === 'packed') {
        if (!sound.done) sound.fade()
        this.voices.splice(i, 1)
        continue
      }
      const d = dist(n, this.g.player)
      sound.move(this.volume(n, d, level), this.pan(n, d))
      n.life.acting.w = Math.max(n.life.acting.w, sound.jaw)
    }
  }
}
