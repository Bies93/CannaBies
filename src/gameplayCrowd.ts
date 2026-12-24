import { arena, bounds, rendezvous, pump } from './layout'
import { cadence, GuestStride } from './guestStride'
import { actor, tourist } from './actors'
import { clamp, cos, sin, pi, tau, Vector4 } from './geo'
import { dist, turn, wrap, type Point, type Town } from './physics'
import type { Game } from './game'
import { stage } from './ritual'
import { CrowdSound, GuestLife } from './guestLife'
import { guestPrints } from './guestPrints'
import { LostHats } from './guestHats'

export type Personality = 'vip' | 'runner' | 'tourist' | 'nervous'
export type Guest = ReturnType<typeof actor> &
  Pick<ReturnType<typeof tourist>, 'nearStart' | 'middleCount'> &
  Point & {
    life: GuestLife
    dissolve: Vector4
    feet: GuestStride
    id: number
    personality: Personality
    angle: number
    aim: number
    pace: number
    size: number
    delay: number
    wander: number
    destination: number
    depart: number
    fear: number
    cry: number
    step: number
    speed: number
    mode: 'free' | 'caught' | 'packed' | 'gone' | 'thrown' | 'splashed' | 'ragdoll'
    skin: number[]
    vx: number
    vz: number
    stun: number
    bump: number
    pause: number
    startle: number
    dodge: number
    respawn: number
    sidestep: number
    scan: number
    alert: boolean
    magnet: number
    lift: number
    gait: number
    bank: number
    glance: number
    cruise: number
    escape: number
    stride: number
    scatter: number
    waveSeen: number
  }
const personality: Personality[] = [
  'tourist',
  'runner',
  'nervous',
  'tourist',
  'nervous',
  'runner',
  'tourist',
  'vip',
  'runner',
  'nervous',
]
const onset: Record<Personality, number> = { tourist: 0.18, runner: 0.038, nervous: 0.125, vip: 0.04 }
const pace: Record<Personality, number> = { tourist: 2.55, runner: 3.88, nervous: 3.12, vip: 4.54 }
const distance: Record<Personality, number> = { tourist: 4.15, runner: 5.31, nervous: 5.93, vip: 6.14 }
const seedPositions = [
  [1.16, -5.82],
  [-1.302, -8.14],
  [1.711, -8.139],
  [-1.42, 0.19],
  [2.91, 1.26],
  [-6.97, 3.8],
  [5.9, 5.31],
  [8.93, 2.52],
  [-0.11, 12.1],
  [7.11, -7.32],
  [-7.52, -7.14],
  [-4.8, 14.74],
  [1.55, 13.43],
  [12.35, 8.85],
  [-6.45, -1.08],
  [9.28, -2.14],
  [-3.63, -15.73],
  [-9.04, 9.3],
  [-2.8, -5.58],
  [11.3, -10.51],
  [-2.03, -12.94],
  [-3.66, 10.48],
  [2.97, -5.58],
  [1.85, -15.88],
  [-12.09, 2.34],
  [-9.37, 16.79],
  [-1.3, 9.1],
  [-9.25, -10.42],
  [3.32, 14.15],
  [8.49, 6.53],
  [12.06, 15.24],
  [-5.995, -3.283],
  [-9.34, -3.48],
  [2.77, 6.21],
  [-11.46, 12.76],
  [-1.97, -3.25],
  [2.65, -3.97],
  [11.5, 12.9],
  [-1.52, -4.262],
  [1.32, -3.762],
  [6.56, -2.712],
  [-5.85, -0.45],
  [8.813, 0.108],
  [-6.91, -4.471],
  [3.265, 4.981],
  [-1.382, 6.41],
  // Inland ring and market. The open centre remains free of scenery.
  [-0.91, -21.24],
  [3.1, -21.17],
  [2.5, -25.5],
  [-2.8, -24.4],
  [5.3, -26.91],
  [-1.28, -28.63],
  [1.73, -32.1],
  [-13.4, -28.3],
  [11.28, -20.3],
  [-13.68, -17.21],
  [13.46, -30.89],
  [-6.34, -19.58],
  // East and west quays, behind the original row of stores.
  [-26.1, 10.48],
  [-24.61, 4.1],
  [-27.3, -5.34],
  [-22.4, -9.41],
  [-17.85, -6.14],
  [24.12, 12.64],
  [25.4, 1.63],
  [26.7, -8.63],
  [21.5, -11.82],
  [19.17, -6.19],
  [-21.2, -23.7],
  [-26.22, -29.3],
  [-28.77, -16.44],
  [-19.64, -30.61],
  [27.46, -25.62],
  [19.64, -22.72],
  [22.08, -30.11],
  [28.68, -16.51],
  [-18.16, 19.84],
  [18.54, 19.61],
  [-6.55, 20.44],
  [8.46, 19.65],
]

const startYaw: Record<number, number> = {
  0: -1.84,
  1: -1.611,
  2: 1.719,
  3: -1.56,
  4: 1.35,
  5: -1.33,
  6: 1.39,
  7: -1.32,
  8: 1.64,
  9: 0.81,
  10: -0.98,
  18: -1.7,
  22: 1.36,
  31: -1.32,
  35: -1.25,
  36: 1.71,
  38: -1.32,
  39: 1.05,
  40: -1.08,
  41: 1.9,
  42: -2.029,
  43: 1.211,
  44: -0.81,
  45: 1.405,
}
const stageBoundary = -7.38

// One shared geodesic distance field lets frightened guests choose streets around
// walls without a pathfinding search per guest, then local steering handles crowds.
const step = 0.62,
  half = Math.ceil(Math.max(bounds.x, -bounds.z0, bounds.z1) / step) + 1,
  size = half * 2 + 1
const offsets = [1, -1, size, -size, 1 + size, 1 - size, size - 1, -1 - size]
const node = (x: number, z: number) => Math.round(x / step) + half + (Math.round(z / step) + half) * size
class EscapeFlow {
  open: Uint8Array
  field = new Int16Array(size * size)
  queue: Uint16Array
  tick = 0
  last = -1
  constructor(town: Town, existing?: EscapeFlow) {
    this.open = existing?.open ?? new Uint8Array(size * size)
    this.queue = existing?.queue ?? new Uint16Array(size * size)
    if (existing) return
    for (let i = 1; i < size - 1; i++)
      for (let j = 1; j < size - 1; j++) {
        const x = (i - half) * step,
          z = (j - half) * step
        this.open[i + j * size] = town.clear(x, z, 0.321) ? 1 : 0
      }
  }
  refresh(origin: Point, dt: number) {
    this.tick -= dt
    if (this.tick > 0) return
    this.tick = 0.18
    let cell = node(origin.x, origin.z)
    if (this.last === cell) return
    this.last = cell
    if (!this.open[cell]) cell += offsets.find((d) => this.open[cell + d]) || 0
    this.field.fill(-1)
    this.field[cell] = 0
    this.queue[0] = cell
    let count = 1
    for (let i = 0; i < count; i++) {
      const a = this.queue[i]
      for (let j = 0; j < 4; j++) {
        const b = a + offsets[j]
        if (!this.open[b] || this.field[b] !== -1) continue
        this.field[b] = this.field[a] + 1
        this.queue[count++] = b
      }
    }
  }
  desired(p: Point, angle: number, last: number, direction = 1) {
    const c = node(p.x, p.z)
    let best = -1e8,
      goal = angle
    for (let i = 0; i < 8; i++) {
      const b = c + offsets[i]
      if (this.field[b] === -1) continue
      const x = ((b % size) - half) * step - p.x,
        z = (Math.floor(b / size) - half) * step - p.z
      const a = Math.atan2(x, z)
      const score = direction * this.field[b] + 1.19 * cos(a - angle) + 0.72 * cos(a - last)
      if (score > best) {
        best = score
        goal = a
      }
    }
    return goal
  }
}

// Some residents return to their own neighbourhood after a scare. Without
// this, trajectories between random points converge on the centre and the
// outer streets become deserted. These are waypoints, never movement bounds.
const districts = [
  rendezvous,
  { x: pump.x - 0.51, z: pump.z - 3.68 },
  arena,
  { x: -21.38, z: -20.71 },
  { x: 21.38, z: -20.71 },
  { x: -4.8, z: 14.74 },
  { x: 8.46, z: 19.65 },
  { x: -3.63, z: -15.73 },
  { x: 5.9, z: 5.31 },
  { x: -5.85, z: -0.45 },
]
const homeDistrict = seedPositions.map(([x, z]) => {
  if (z < -16.3) return Math.abs(x) < 14.15 ? 2 : x < 0 ? 3 : 4
  if (Math.abs(x) > 17.36) return x < 0 ? 0 : 1
  return -1
})

export class Crowd {
  guests: Guest[] = []
  nav: EscapeFlow
  private routes: EscapeFlow[]
  readonly sound: CrowdSound
  readonly hats: LostHats
  constructor(private game: Game) {
    this.sound = new CrowdSound(game)
    this.hats = new LostHats(game)
    const prints = guestPrints(game.scene)
    this.nav = new EscapeFlow(game.town)
    // One static reverse route per district. All routes share walkability
    // and a temporary queue with the dynamic escape field.
    this.routes = districts.map((place) => {
      const flow = new EscapeFlow(game.town, this.nav)
      flow.refresh(place, 0)
      return flow
    })
    for (let i = 0; i < seedPositions.length; i++) {
      const figure = tourist(i),
        person = actor(game.scene, figure, game.world.shade)
      const feet = new GuestStride()
      const skin = new Array<number>(33 * 4).fill(0)
      const dissolve = new Vector4(0, 0, 0, 0)
      const life = new GuestLife(i, figure.outfit.female, figure.outfit.width * figure.outfit.deep)
      person.mat.setTexture('prints', prints)
      person.mat.setVector4('acting', life.acting)
      person.mat.setVector4('wear', life.wear)
      person.mat.setVector4('dissolve', dissolve)
      person.mat.setArray4('doll', skin)
      person.mat.setVector4('leftLeg', feet.left.angles)
      person.mat.setVector4('rightLeg', feet.right.angles)
      person.mat.setVector4('stepMix', feet.body)
      person.rig.w = figure.shoulder
      person.rig.z = 0.9
      const style = personality[i % 10]
      this.guests.push({
        ...person,
        life,
        dissolve,
        skin,
        feet,
        nearStart: figure.nearStart,
        middleCount: figure.middleCount,
        id: i,
        personality: style,
        size: 0.573 + game.rng() * 0.112,
        pace: pace[style] * (0.93 + game.rng() * 0.15),
        x: 0,
        z: 0,
        angle: 0,
        aim: 0,
        delay: 0,
        wander: 0,
        destination: -1,
        depart: 0,
        fear: 0,
        cry: 0,
        step: 0,
        speed: 0,
        mode: 'gone',
        vx: 0,
        vz: 0,
        stun: 0,
        bump: 0,
        pause: 0,
        startle: 0,
        dodge: 0,
        respawn: 0,
        sidestep: 0,
        scan: 0,
        alert: false,
        magnet: 0,
        lift: 0,
        gait: 0,
        bank: 0,
        glance: 0,
        cruise: 0,
        escape: 0,
        stride: 0,
        scatter: 0,
        waveSeen: 0,
      })
    }
  }
  // Reopen just the cells affected by a collapse. The district fields
  // share this mask and rebuild together after the dust settles.
  private reroute = 0
  changed(walls: import('./physics').Obstacle[]) {
    const town = this.game.town
    for (const o of walls) {
      if (o.kind === 'roof') continue
      const x0 = Math.max(1, Math.floor((o.x - o.r - o.w - 0.5) / step) + half)
      const z0 = Math.max(1, Math.floor((o.z - o.r - o.d - 0.5) / step) + half)
      for (let z = z0; z < size - 1 && (z - half) * step < o.z + o.d + o.r + 0.5; z++)
        for (let x = x0; x < size - 1 && (x - half) * step < o.x + o.w + o.r + 0.5; x++)
          this.nav.open[x + z * size] = Number(town.clear((x - half) * step, (z - half) * step, 0.321))
    }
    this.nav.last = -1
    this.reroute = 0.24
  }
  reset() {
    this.sound.reset()
    this.hats.reset()
    this.nav.last = -1
    this.nav.tick = 0
    for (const n of this.guests) n.mode = 'gone'
    for (const n of this.guests) this.spawn(n, true)
  }
  spawn(n: Guest, start = false) {
    const g = this.game,
      rand = g.rng,
      p = g.player
    let x = 0,
      z = 0,
      placement = false
    for (let tries = 0; tries < 160; tries++) {
      if (start && tries < 5) {
        const [u, v] = seedPositions[n.id]
        // Keep the opening grab within reach and vary the rest of the
        // crowd independently of the seeded wardrobe and level layout.
        const r = tries === 4 || n.id <= 2 || n.id === 18 || n.id === 22 ? 0 : Math.random() * 2.75
        const a = tau * Math.random()
        x = u + sin(a) * r
        z = v + cos(a) * r
      } else if (!start && tries < 42) {
        // Replenish the district being played in, outside the camera view.
        const yaw = g.yaw + pi + 2.42 * (rand() - 0.5)
        const r = 10.6 + rand() * 8.4
        x = p.x + sin(yaw) * r
        z = p.z + cos(yaw) * r
      } else {
        const [u, v] = seedPositions[Math.floor(rand() * seedPositions.length)]
        x = u + rand() * 6.4 - 3.2
        z = v + rand() * 6.4 - 3.2
      }
      if (
        !g.town.clear(x, z, 0.516) ||
        this.guests.some((b) => b.mode === 'free' && (x - b.x) ** 2 + (z - b.z) ** 2 < 1.38)
      )
        continue
      const dx = x - p.x,
        dz = z - p.z
      placement = start
        ? (!tries && (n.id <= 2 || n.id === 18 || n.id === 22)) || Math.hypot(dx, dz) > 3.78
        : Math.hypot(dx, dz) > 10.5 && (tries > 65 || dx * sin(g.yaw) + dz * cos(g.yaw) < -1.6)
      if (placement) break
    }
    if (!placement) {
      n.respawn = 0.32
      return
    }
    n.x = x
    n.z = z
    n.mode = 'free'
    n.life.reset()
    // Some tourists are already looking for company when the round opens.
    if (start && n.id % 5 === 4) n.life.visit = 0
    n.skin[129] = n.skin[130] = n.skin[131] = 0
    n.dissolve.w = 0
    n.step = n.id === 2 ? 2.45 : n.id * 2.15
    n.stride = n.aim = n.angle = start ? (startYaw[n.id] ?? rand() * tau) : rand() * tau
    n.speed =
      n.fear =
      n.cry =
      n.vx =
      n.vz =
      n.stun =
      n.bump =
      n.pause =
      n.startle =
      n.dodge =
      n.magnet =
      n.lift =
      n.escape =
        0
    n.wander = rand() * 3 + 0.65
    n.destination = -1
    n.depart = g.time + 0.4 + rand() * 5.6
    n.sidestep = rand() < 0.5 ? 1 : -1
    n.scan = rand() * 0.1
    n.delay = rand() * 0.18
    n.alert = false
    n.cruise = n.personality === 'runner' ? 1.91 + rand() * 0.31 : 0.71 + rand() * 0.61
    if (!start && n.life.nerve < 0.32) n.pause = 0.56 + rand() * 1.34
    n.speed = n.cruise
    n.vx = sin(n.angle) * n.speed
    n.vz = cos(n.angle) * n.speed
    n.gait = n.speed / n.size
    n.bank = n.glance = 0
    n.scatter = 0
    n.waveSeen = g.count
    n.mesh.setEnabled(true)
    n.mesh.scaling.setAll(n.size)
    n.mesh.rotation.set(0, n.angle, 0)
    n.mesh.position.set(x, 0, z)
    n.pose.set(n.step, 1, 0, n.gait)
    n.motion.set(0, 0, 0, g.clock)
  }
  // A crash in another part of the plaza is a local threat. Guests should
  // flee away from what they witnessed, even when the player was far away.
  incident(at: Point, intensity: number, bloody = false) {
    const g = this.game
    const radius = 3.15 + intensity * 4.08
    for (const n of this.guests) {
      if (n.mode !== 'free' && n.mode !== 'ragdoll') continue
      const d = dist(at, n)
      if (d >= radius || !g.town.sight(at, n, 0.69, n.lift + 0.53)) continue
      const force = 1 - d / radius
      if (bloody && d < 2.82) n.life.coat(n, at, clamp(1 - d / 2.82) * intensity)
      if (n.mode !== 'free') continue
      const toward = ((at.x - n.x) * sin(n.angle) + (at.z - n.z) * cos(n.angle)) / Math.max(0.05, d)
      const delay = 0.035 + 0.031 * d + (toward < -0.1 ? 0.159 : 0) + 0.09 * n.life.nerve
      n.life.witness(n, at, (0.52 + force) * intensity, delay)
    }
  }
  private flinch(n: Guest, strength: number, dir: number, fall = false, pushX = 0, pushZ = 0) {
    const l = n.life,
      g = this.game
    if (l.footing > 0 || n.mode !== 'free' || n.magnet > 0.03 || g.smoke) return
    n.sidestep = dir < 0 ? -1 : 1
    n.fear = Math.max(1.46, n.fear)
    n.delay = 0
    n.pause = 0
    l.footing = 1.14 + 0.68 * l.nerve
    l.wear.w = clamp(l.wear.w + (fall ? 0.64 : 0.2))
    this.sound.step(n, true)
    this.sound.call(n, 'hit')
    if (fall && g.ragdolls.active.size < 16) {
      const vx = n.vx,
        vz = n.vz
      if (pushX || pushZ) g.ragdolls.knock(n, pushX, 0.49, pushZ, 0.81)
      else g.ragdolls.knock(n, -vx * 0.56 + dir * 0.53, 0.31, -vz * 0.56, 0.37)
      return
    }
    l.trip = 0.55
    n.bump = 0.266
    const drag = clamp(1 - strength * 0.054, 0.49, 0.87)
    n.vx *= drag
    n.vz *= drag
  }
  private trouble(n: Guest, dt: number) {
    const l = n.life,
      g = this.game
    if (l.response > 0) {
      l.response -= dt
      if (l.response <= 0) {
        if (!n.fear) n.pause = 0.062 + 0.17 * (1 - l.nerve)
        n.startle = Math.max(n.startle, 0.46 + 0.12 * clamp(l.alarm))
        n.fear = Math.max(n.fear, 1.28 + l.alarm)
        n.delay = 0
        n.dodge = 0
        this.sound.call(n, l.alarm > 0.8 ? 'scream' : 'alarm')
      }
    } else l.alarm = Math.max(0, l.alarm - dt * 0.72)
    if (l.breath < 0 && n.fear <= 0.24 && l.acting.z > 0.51) {
      l.breath = 3.73 + g.rng() * 2.9
      if (dist(n, g.player) < 6.6) this.sound.call(n, 'winded')
    }
    if (n.fear <= 0 || n.magnet > 0 || l.footing > 0 || n.speed < 1.6 || g.smoke) return
    // A fallen guest obstructs the runner's shins. Never trip on somebody
    // still flying overhead, behind a wall, or already getting back up.
    for (const a of g.ragdolls.active.values()) {
      const b = a.n
      if (b.mode !== 'ragdoll' || a.stand > 0 || a.age < 0.12 || b.lift > 0.13) continue
      const x = b.x - n.x,
        z = b.z - n.z,
        proj = x * n.vx + z * n.vz
      if (proj <= 0 || x * x + z * z > 0.245 || !g.town.sight(n, b, 0.18)) continue
      this.flinch(n, n.speed, x * n.vz - z * n.vx > 0 ? -1 : 1, n.speed > 2.56 + l.nerve)
      break
    }
  }
  private sense(n: Guest, d: number, dt: number) {
    const g = this.game,
      p = g.player,
      town = g.town
    n.scatter = Math.max(0, n.scatter - dt)
    if (g.wave > 0 && n.waveSeen !== g.count) {
      const dx = n.x - g.waveOrigin.x,
        dz = n.z - g.waveOrigin.z,
        r = Math.hypot(dx, dz)
      if (r <= g.waveRadius) {
        n.waveSeen = g.count
        n.scatter = [0.5, 1.1, 1.65][g.difficulty]
        n.fear = Math.max(n.scatter, n.fear)
        n.startle = 0.58
        n.pause = n.delay = n.dodge = 0
        const impulse = (1.61 + g.difficulty * 0.86) / Math.max(0.1, r)
        n.vx = n.vx * 0.48 + dx * impulse
        n.vz = n.vz * 0.48 + dz * impulse
        this.sound.call(n, 'scream')
      }
    }
    n.scan -= dt
    if (n.scan <= 0) {
      const noise = g.reign.castPose * 0.96 + g.run * 0.46 + 0.15 * g.reign.tier
      const trigger = distance[n.personality] + noise + (g.difficulty - 1) * 0.84
      n.alert =
        !g.smoke &&
        d < trigger &&
        (g.run > 0.15 ||
          (d < 2.1 + g.reign.tier * 0.12 && g.time > 0.47) ||
          n.fear > 0.22 ||
          !!g.reign.field ||
          g.reign.castPose > 0.08 ||
          g.grab > 0.08) &&
        town.sight(n, p, 1, p.y + 1.24)
      n.scan = 0.065 + g.rng() * 0.058
    }
    if (n.alert && !g.smoke) {
      if (n.fear <= 0.25) {
        n.life.guard =
          (sin(n.angle) * (n.z - p.z) - cos(n.angle) * (n.x - p.x) < 0 ? -1 : 1) *
          (0.51 + 0.49 * (1 - n.life.nerve))
        n.pause = onset[n.personality] * (g.difficulty === 0 ? 1.31 : g.difficulty === 2 ? 0.62 : 1)
        n.startle = 0.58
        n.delay = 0
        n.sidestep = g.rng() < 0.5 ? 1 : -1
        this.sound.call(n, d < 3.6 || g.reign.castPose > 0 ? 'scream' : 'alarm')
      }
      n.fear = Math.max(n.fear, n.personality === 'nervous' ? 2.2 : 1.55)
    }
    if (g.smoke && !g.roll.active && (dist(stage, n) < 2.13 || Math.hypot(n.x, n.z - 1.33) < 1.76)) {
      n.fear = 1.1
      n.pause = 0
    }
  }
  private plan(n: Guest, d: number) {
    const g = this.game,
      p = g.player
    let anxious = n.fear > 0
    // A rotating subset walks complete routes between districts instead
    // of abandoning a heading after a few steps. Reuse shared flow fields.
    const touring = n.id % 3 === 0 || n.personality === 'runner'
    if (touring && !anxious && !n.life.friend && n.escape <= 0 && g.time >= n.depart) {
      const size = districts.length
      const start = Math.floor(g.rng() * size)
      for (let j = 0; j < size; j++) {
        const next = (start + j) % size
        const d = dist(n, districts[next])
        if (d < 10 || d > 39 || next === n.destination || this.routes[next].field[node(n.x, n.z)] < 0) continue
        n.destination = next
        n.depart = g.time + Math.min(33, 6 + d * 0.86)
        break
      }
      if (n.depart <= g.time) n.depart = g.time + 2
    }
    const district = n.destination >= 0 ? n.destination : homeDistrict[n.id],
      home = districts[district]
    const homeDistance = home ? Math.hypot(n.x - home.x, n.z - home.z) : 0
    let pushX = 0,
      pushZ = 0
    // Predict near misses. Neighbours who have just screamed spread a brief
    // alarm, so a group has a visible chain reaction rather than one frame snap.
    for (const b of this.guests)
      if (b !== n && b.mode === 'free') {
        const dx = n.x - b.x,
          dz = n.z - b.z,
          r2 = dx * dx + dz * dz
        if (r2 > 5.34) continue
        if (
          !anxious &&
          n.personality !== 'vip' &&
          b.startle > 0.23 &&
          n.life.response <= 0 &&
          (d < 8.7 || b.life.alarm > 0.47) &&
          r2 < 3.51 &&
          g.town.sight(n, b, 1)
        ) {
          anxious = true
          n.fear = 1.06
          n.life.danger.x = b.x
          n.life.danger.z = b.z
          n.life.alarm = 0.34
          n.life.guard = n.sidestep * 0.57
          n.startle = 0.22
          n.pause = 0.069
          n.delay = 0.036
        }
        const xx = dx + (n.vx - b.vx) * 0.21,
          zz = dz + (n.vz - b.vz) * 0.21,
          dd = xx * xx + zz * zz
        if (dd < 1.75) {
          const w =
            ((1.75 - dd) * (anxious ? 0.16 + 0.22 * n.life.nerve : 0.49)) / Math.max(0.18, Math.sqrt(dd))
          pushX += xx * w
          pushZ += zz * w
        }
      }
    if (anxious) {
      const ahead = 0.21 + g.difficulty * 0.071
      const tx = g.smoke && !g.roll.active ? stage.x : p.x + p.vx * ahead,
        tz = g.smoke && !g.roll.active ? stage.z : p.z + p.vz * ahead
      let away =
        n.scatter > 0 ? Math.atan2(n.x - g.waveOrigin.x, n.z - g.waveOrigin.z) : Math.atan2(n.x - tx, n.z - tz)
      if (n.life.response <= 0 && n.life.alarm > 0) {
        const awayFromScene = Math.atan2(n.x - n.life.danger.x, n.z - n.life.danger.z)
        away = turn(away, awayFromScene, clamp(n.life.alarm * (d < 2.3 ? 0.39 : d < 5 ? 0.8 : 2.99)))
      }
      const clever = n.personality === 'runner' || n.personality === 'vip'
      if (n.scatter <= 0 && clever && d < 3.62 && n.dodge <= 0 && n.stun <= 0 && g.difficulty > 0) {
        n.dodge = 1.27 + g.rng() * 0.6
        if (g.rng() > 0.57) n.sidestep = -n.sidestep
      }
      if (n.dodge > 0.91) away += n.sidestep * (n.personality === 'vip' ? 1.04 : 0.795)
      if (n.personality === 'nervous') away += 0.57 * sin(g.clock * 5.7 + n.id)
      const route = this.nav.desired(n, away, n.angle)
      const obstruction = !g.town.clear(n.x + 1.47 * sin(away), n.z + 1.47 * cos(away), 0.255)
      n.aim = turn(away, route, obstruction ? 0.78 : clever ? 0.33 : 0.21)
    } else if (
      home &&
      homeDistance > (n.destination >= 0 ? 2.36 + 0.56 * (n.id % 4) : 7.3 + 1.85 * (n.id % 3)) &&
      n.escape <= 0
    ) {
      const bearing = Math.atan2(home.x - n.x, home.z - n.z)
      n.aim = this.routes[district].desired(n, bearing, n.angle, -2.36)
      n.wander = 0.34
      n.cruise = n.personality === 'runner' ? 2.34 : 1.28 + 0.57 * n.life.nerve
    } else if (n.wander <= 0 || n.escape > 0) {
      n.wander = 1.7 + g.rng() * 3.77
      if (n.escape > 0) n.aim += pi + 0.33 * sin(n.step)
      else {
        if (n.destination >= 0) n.depart = Math.min(n.depart, g.time + 2 + g.rng() * 3)
        // Most visitors walk between nearby points. Runners also take
        // cross-town routes, keeping the open avenues busy even when the player is still.
        let target = seedPositions[Math.floor(g.rng() * seedPositions.length)]
        if (home) {
          const bearing = g.rng() * tau,
            radius = 1.6 + g.rng() * 6.17
          target = [home.x + sin(bearing) * radius, home.z + cos(bearing) * radius]
        } else if (n.personality !== 'runner' && g.rng() < 0.78) {
          for (let k = 0; k < 6; k++) {
            const [x, z] = target
            const d = (x - n.x) ** 2 + (z - n.z) ** 2
            if (d > 4 && d < 15 ** 2) break
            target = seedPositions[Math.floor(g.rng() * seedPositions.length)]
          }
        }
        n.aim = Math.atan2(target[0] - n.x, target[1] - n.z)
        const jogging = n.personality === 'runner' || g.rng() > 0.76
        n.cruise = jogging ? 1.48 + g.rng() * 0.76 : 0.81 + g.rng() * 0.47
        if (!jogging && g.rng() < 0.21) n.pause = 0.63 + g.rng() * 1.04
      }
    }
    const a = Math.atan2(sin(n.aim) + pushX, cos(n.aim) + pushZ)
    n.stride = g.town.steer(n, a, n.angle, p, anxious)
    n.delay = (anxious ? 0.078 : d > 22 ? 0.38 : 0.199) + g.rng() * 0.082
  }
  private idle(n: Guest, dt: number, d: number) {
    const l = n.life,
      g = this.game
    // Meet nearby pedestrians, turn toward them and take turns gesturing.
    // Nobody waits for a partner once either of them notices danger.
    const safe = !n.fear && !n.alert && l.response <= 0 && !n.stun && n.escape <= 0 && d > 2.25
    if (
      l.friend &&
      (!safe || l.friend.mode !== 'free' || l.friend.fear || l.friend.life.friend !== n || n.pause <= 0)
    ) {
      l.friend = undefined
      n.pause = n.startle > 0 ? Math.min(0.16, n.pause) : 0
      n.delay = 0
      n.wander = 0
    }
    if (safe && d > 3.5 && !l.friend && l.visit <= 0 && n.personality !== 'runner') {
      l.visit = 6 + g.rng() * 11
      for (const b of this.guests) {
        if (
          b === n ||
          b.mode !== 'free' ||
          b.personality === 'runner' ||
          b.life.friend ||
          b.fear ||
          b.alert ||
          b.life.response > 0 ||
          b.escape > 0 ||
          b.stun ||
          b.life.visit > 6
        )
          continue
        const range = dist(n, b)
        if (range < 0.68 || range > 1.63 || dist(b, g.player) < 3.5 || !g.town.sight(n, b, 0.49)) continue
        b.life.friend = n
        l.friend = b
        b.life.visit = l.visit
        b.pause = n.pause = 2.57 + g.rng() * 2.13
        break
      }
      if (!l.friend && l.nerve < 0.33) n.pause = 1.36 + g.rng() * 1.41
    }
    if (l.friend) {
      n.stride = Math.atan2(l.friend.x - n.x, l.friend.z - n.z)
      n.delay = 0.14
    }
    const chatting = l.friend
      ? 0.5 + (l.friend.id < n.id ? 0.5 : -0.5) * sin(3.84 * g.clock + Math.min(n.id, l.friend.id) * 1.71)
      : 0
    const gesture = safe && n.pause > 0.12 ? (l.friend ? chatting : -0.84) : 0
    n.skin[130] += (gesture - n.skin[130]) * (1 - Math.exp(-dt * 6.4))
  }
  private move(n: Guest, dt: number, menu: boolean) {
    const g = this.game,
      p = g.player,
      d = dist(n, p)
    n.fear = Math.max(0, n.fear - dt)
    n.delay -= dt
    n.wander -= dt
    n.stun = Math.max(0, n.stun - dt)
    n.startle = Math.max(0, n.startle - dt)
    n.dodge -= dt
    n.pause -= dt
    n.escape -= dt
    if (!menu) {
      this.trouble(n, dt)
      if (n.mode !== 'free') return
      this.sense(n, d, dt)
      this.idle(n, dt, d)
    }
    if (n.delay <= 0) this.plan(n, d)
    // The title camera looks past a stationary model. Curve the passing
    // runners away from that foreground before they reach the crop.
    if (menu && n.z < -5.44 && cos(n.stride) < 0.3) {
      n.stride = (sin(n.stride) < 0 ? -1 : 1) * (1.18 - 0.64 * clamp(-5.44 - n.z))
    }
    const oldYaw = n.angle
    n.angle = turn(n.angle, n.stride, 1 - Math.exp(-dt * (n.fear > 0 ? 16 : 6.2)))
    let speed =
      n.pause > 0
        ? 0
        : n.fear > 0
          ? n.pace * (0.77 + 0.23 * g.difficulty) * (n.dodge > 0.91 ? 1.18 : 1)
          : n.cruise
    const rave = g.pier.dance(n)
    speed *= 1 - 0.91 * rave
    if (n.life.trip > 0) speed *= 1 - 0.69 * Math.abs(n.life.acting.y)
    if (n.fear > 0) speed *= 1 - 0.17 * clamp(Math.abs(wrap(n.stride - n.angle)) / 1.8)
    let fx = sin(n.angle) * speed,
      fz = cos(n.angle) * speed,
      response = 1 - Math.exp(-dt * (n.fear > 0 ? 11 : 6.6))
    const field = g.reign.field
    const trapped =
      field &&
      !menu &&
      field.age < field.delay &&
      dist(field, n) < field.radius &&
      g.town.sight(field, n, 0.89, n.lift + 0.51)
    n.magnet = clamp(n.magnet + (trapped && !field.leaf ? dt * 4.85 : -dt * 3.09))
    n.skin[131] += (Number(!!trapped) - n.skin[131]) * (1 - Math.exp(-dt * 10))
    if (trapped) {
      const r = dist(field, n)
      const spiral = Math.atan2(field.x - n.x, field.z - n.z) + 0.68
      const speed = field.leaf ? 0 : Math.min(7.5, r * 4.9)
      if (field.wave) {
        const { dx, dz, speed } = field.wave
        // Carry the crowd along the moving crest with a little lateral drift.
        fx = dx * speed + (field.x - n.x) * 3.94 + dz * sin(n.id + field.age * 8)
        fz = dz * speed + (field.z - n.z) * 3.94 - dx * sin(n.id + field.age * 8)
      } else {
        fx = sin(spiral) * speed
        fz = cos(spiral) * speed
      }
      response = 1 - Math.exp(-dt * 21)
      n.fear = 1.98
      n.stun = 0
    }
    if (n.stun > 0) {
      fx = fz = 0
      response = 1 - Math.exp(-dt * 6.4)
    }
    n.vx += (fx - n.vx) * response
    n.vz += (fz - n.vz) * response
    const oldX = n.x,
      oldZ = n.z
    n.x += n.vx * dt
    n.z += n.vz * dt
    const bump = g.town.resolve(n, 0.237, 0, n, 0.056)
    if (bump > 1.82 && n.stun <= 0) {
      if (!menu && n.fear > 0 && !trapped && bump > 2.55) this.flinch(n, bump, n.sidestep, bump > 4.91)
      if (n.mode !== 'free') return
      n.delay = 0
      n.escape = 0.36
    }
    n.speed = Math.hypot(n.x - oldX, n.z - oldZ) / Math.max(dt, 0.001)
    if (n.speed < 0.126 && speed > 0.39 && n.pause <= 0 && n.stun <= 0) {
      n.escape = 0.51
      n.wander = 0
      n.delay = 0
    }
    const panic = clamp(n.fear * 2.72)
    // Ease toward the actual velocity after a contact. Turn lean and short
    // glances back at the pursuer are independent of the footstep clock.
    const blend = 1 - Math.exp(-dt * 13)
    n.gait += (Math.min(11.25, n.speed / n.size) - n.gait) * blend
    n.step +=
      dt * pi * cadence(n.gait) * n.life.rhythm * clamp(n.gait * 2.35) * (1 + 0.23 * Math.abs(n.life.acting.y))
    n.bank +=
      (clamp(wrap(n.angle - oldYaw) / Math.max(0.0001, dt * 5.91), -1, 1) * clamp(n.speed * 0.75) - n.bank) *
      blend
    const l = n.life
    l.look -= dt
    const target = l.alarm > 0.31 && l.response <= 0 ? l.danger : p
    if (l.look <= 0) {
      l.look = (panic ? 0.58 : 1.75) + g.rng() * (panic ? 0.96 : 2.43)
      const bearing = wrap(Math.atan2(target.x - n.x, target.z - n.z) - n.angle)
      l.gaze = panic ? clamp(bearing, -1.23, 1.23) : (0.5 - g.rng()) * 1.12
    }
    const turnHead = l.gaze * clamp(1.47 * (sin(g.clock * 0.97 + n.id) + 0.72)) * (panic ? 0.96 : 0.71)
    const focus = n.startle > 0.23 ? target : l.friend
    const glance = focus
      ? clamp(wrap(Math.atan2(focus.x - n.x, focus.z - n.z) - n.angle), -1, 1) +
        (l.friend ? turnHead * 0.19 : 0)
      : turnHead
    n.glance += (glance - n.glance) * (1 - Math.exp(-dt * 8.73))
    n.mesh.rotation.y = turn(
      n.mesh.rotation.y,
      trapped && !field.leaf ? n.angle + g.clock * 6 : n.angle,
      1 - Math.exp(-dt * (panic ? 13 : 7)),
    )
    n.bump = Math.max(0, n.bump - dt)
    const hop = n.startle > 0 ? 0.043 * Math.max(0, sin((0.58 - n.startle) * 9.11)) : 0
    n.lift = hop + 0.048 * sin((pi * n.bump) / 0.266) + n.magnet * (0.546 + 0.165 * sin(g.clock * 9 + n.id))
    n.pose.set(n.step, clamp(n.gait * 1.62), panic, n.gait)
    n.motion.set(hop / 0.043, n.bank, n.glance, g.clock)
    if (rave && !n.magnet && !n.stun) {
      const phase = g.clock * 7.16 + (n.id % 3) * 0.32
      n.lift += 0.19 * rave * Math.abs(sin(phase))
      n.pose.x = phase
      n.pose.y = 0.84 * rave
      n.motion.x = rave * (0.6 + 0.4 * cos(phase * 2))
      n.motion.y = rave * sin(phase)
      n.mesh.rotation.y += 0.49 * rave * sin(phase) * dt * 7
    }
  }
  private separate(menu: boolean) {
    const g = this.guests
    for (let i = 0; i < g.length; i++) {
      const a = g[i]
      if (a.mode !== 'free') continue
      for (let j = 0; j < i; j++) {
        const b = g[j]
        if (b.mode !== 'free') continue
        let dx = a.x - b.x,
          dz = a.z - b.z,
          d2 = dx * dx + dz * dz
        if (d2 >= 0.239) continue
        let d = Math.sqrt(d2)
        if (d === 0) {
          dx = 0.001
          d = 0.001
        }
        const nx = dx / d,
          nz = dz / d,
          overlap = (0.49 - d) * 0.5
        a.x += nx * overlap
        a.z += nz * overlap
        b.x -= nx * overlap
        b.z -= nz * overlap
        const hit = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz
        if (hit > 0) {
          const massA = a.life.build * a.size ** 3,
            massB = b.life.build * b.size ** 3
          const impulse = (hit * 1.08) / (massA + massB)
          const intoA = Math.max(0, -a.vx * nx - a.vz * nz)
          const intoB = Math.max(0, b.vx * nx + b.vz * nz)
          a.vx += nx * impulse * massB
          a.vz += nz * impulse * massB
          b.vx -= nx * impulse * massA
          b.vz -= nz * impulse * massA
          if (hit > 1.92) {
            a.delay = b.delay = 0
            a.bump = b.bump = 0.266
            if (!menu && !this.game.smoke && (a.fear > 0 || b.fear > 0) && !a.magnet && !b.magnet) {
              // A shoulder check unbalances the lighter runner. Only a
              // sufficiently hard, head-on impact drops both people.
              const both = hit > 5.28 && Math.min(intoA, intoB) > 1.65
              const balanceA = massA * (0.7 + a.life.nerve * 0.4) * (0.78 + intoA * 0.18)
              const balanceB = massB * (0.7 + b.life.nerve * 0.4) * (0.78 + intoB * 0.18)
              const side = nx * cos(a.angle) - nz * sin(a.angle) > 0 ? 1 : -1
              this.flinch(
                a,
                hit,
                side,
                both || (hit > 3.32 && balanceA < balanceB),
                nx * hit * 0.29,
                nz * hit * 0.29,
              )
              this.flinch(
                b,
                hit,
                -side,
                both || (hit > 3.32 && balanceB <= balanceA),
                -nx * hit * 0.29,
                -nz * hit * 0.29,
              )
              if (a.mode !== 'free') break
              if (b.mode !== 'free') continue
            }
          }
        }
        this.game.town.resolve(a, 0.237)
        this.game.town.resolve(b, 0.237)
      }
    }
  }
  update(dt: number, menu: boolean) {
    if (!menu) this.nav.refresh(this.game.player, dt)
    if (this.reroute > 0 && (this.reroute -= dt) <= 0)
      this.routes.forEach((flow, i) => {
        flow.last = -1
        flow.tick = 0
        flow.refresh(districts[i], 0)
      })
    for (const n of this.guests) {
      if (!menu && (n.mode === 'splashed' || n.mode === 'gone') && (n.respawn -= dt) <= 0) this.spawn(n)
      if (n.mode === 'splashed' && n.dissolve.w && n.mesh.isEnabled()) {
        // Freeze the last animation pose while its material flakes off.
        const recoil = dt * (1 - n.dissolve.w)
        n.mesh.position.x += n.vx * recoil
        n.mesh.position.z += n.vz * recoil
        n.mesh.position.y += recoil * 0.87
        n.dissolve.w += dt * 3.17
        if (n.dissolve.w >= 1) n.mesh.setEnabled(false)
      }
      if (n.mode === 'free' || n.mode === 'caught' || n.mode === 'ragdoll' || n.mode === 'thrown')
        n.life.update(n, dt)
      if (n.mode !== 'free') continue
      if (!menu || n.z >= stageBoundary) this.move(n, dt, menu)
    }
    this.separate(menu)
    if (!menu) {
      this.sound.update(dt)
      this.hats.update(dt)
    }
  }
  draw(n: Guest, menu: boolean) {
    const g = this.game,
      p = g.player,
      d = dist(n, p)
    // The title camera sits behind the spawn point. Keep scenery alive behind
    // the hero but never let a random spawn block their silhouette.
    const onStage = menu && n.z < stageBoundary
    n.mesh.setEnabled(!onStage)
    if (onStage) return
    if (!menu && !g.smoke && p.y < 1.06 && d < 0.682) {
      const nx = d > 0.001 ? (n.x - p.x) / d : sin(g.yaw),
        nz = d > 0.001 ? (n.z - p.z) / d : cos(g.yaw)
      n.x += nx * (0.682 - d)
      n.z += nz * (0.682 - d)
      const impact = (p.vx - n.vx) * nx + (p.vz - n.vz) * nz
      if (impact > 3.7) {
        // The local hit adds torque and the rest of the impulse moves the rig.
        g.ragdolls.knock(n, nx * impact, 0.71, nz * impact)
        return
      }
      if (impact > 0.1) {
        n.vx += nx * impact * 0.98
        n.vz += nz * impact * 0.98
      }
      g.town.resolve(n, 0.237)
    }
    const topple = sin(clamp(n.stun / 0.73) * pi)
    n.mesh.rotation.x = -0.89 * topple + 0.14 * n.magnet
    n.mesh.rotation.z =
      n.magnet * 0.47 * sin(g.clock * 9 + n.id) +
      (topple * 0.44 + 0.23 * sin((pi * n.bump) / 0.266)) * n.sidestep
    n.mesh.position.set(n.x, 0.0007 + n.lift + topple * 0.045, n.z)
    n.mesh.scaling.setAll(n.size)
    if (d > 30 && !menu) return
    g.fx.shadow(n.x, n.z, n.size, n.lift)
    n.feet.update(n.pose, n.motion.x, n.rig, n.life.acting.y, n.life.rhythm)
    const foot = n.feet.left.contact ? -1 : n.feet.right.contact ? 1 : 0
    if (!menu && n.lift < 0.041 && foot && foot !== n.life.foot && n.speed > 0.58) {
      this.sound.step(n, false)
      const heel = foot < 0 ? n.feet.left : n.feet.right
      const c = cos(n.mesh.rotation.y),
        s = sin(n.mesh.rotation.y)
      const offset = foot * 0.044 * n.size
      g.throws.impacts.footprint(
        n,
        n.x + c * offset + s * heel.sole * n.size,
        n.z - s * offset + c * heel.sole * n.size,
        foot,
      )
    }
    n.life.foot = foot
    if (d < 17 && n.lift < 0.105 && topple < 0.34) {
      const yaw = n.mesh.rotation.y
      for (const side of [-1, 1]) {
        const shoe = side < 0 ? n.feet.left : n.feet.right
        const local = side * (0.056 - 0.021 * n.pose.y) + 0.023 * n.motion.y
        const gap = n.lift + shoe.angles.w * n.size
        g.fx.sole(n.x, n.z, yaw, local * n.size, shoe.sole * n.size, 0.081 * n.size, 0.137 * n.size, gap, 0.431)
      }
    }
  }
}
