import { arena, beacon, pump } from './layout'
import type { Game } from './game'
import { bounds, type Town } from './physics'
import { sin, cos, pi, tau } from './geo'

const aqua = '#1a7785',
  glass = '#1a1434ed',
  cream = '#fff0c7',
  yellow = '#ffbd25',
  green = '#b5ff3e'
// The scenery layer is built once, then rotated and panned beneath the live
// symbols. Muted city blocks and water past the dashed edge are out of play.
const backdrops = new WeakMap<Town, HTMLCanvasElement>()
const extent = Math.ceil(Math.max(bounds.x, -bounds.z0, bounds.z1)) + 22
function chart(town: Town) {
  const existing = backdrops.get(town)
  if (existing) return existing
  const image = document.createElement('canvas'),
    resolution = 10
  image.width = image.height = extent * 2 * resolution
  const c = image.getContext('2d')!
  c.scale(resolution, resolution)
  c.translate(extent, extent)
  const { x, z0, z1 } = bounds
  const rect = (col: string, a: number, b: number, w: number, h: number) => {
    c.fillStyle = col
    c.fillRect(a, b, w, h)
  }
  const dot = (col: string, a: number, b: number, r: number) => {
    c.fillStyle = col
    c.beginPath()
    c.arc(a, b, r, 0, tau)
    c.fill()
  }
  rect('#26213f', -extent, -extent, extent * 2, extent * 2)
  const roofs = ['#584266', '#534565', '#634c67', '#493f63']
  for (let i = 0; i < 11; i++)
    for (let j = 0; j < 8; j++) {
      const a = -43 + i * 8.15,
        b = -42 + j * 7.9
      rect('#3d3352', a, b, 6.83, 6.46)
      const col = roofs[(3 * i + 7 * j) % roofs.length]
      rect(col, a + 0.46, b + 0.43, 3.54, 5.63)
      rect(col, a + 4.57, b + 0.43, 1.93, 2.4)
      rect('#514262', a + 4.57, b + 3.26, 1.93, 2.73)
    }
  rect('#64526e', -x, z0, 2 * x, z1 - z0)
  for (const a of [-13, 9.745]) {
    rect('#403453', a, z0, 3.37, 12.722 - z0)
    for (let b = z0; b < 11; b += 2.62) rect('#927987', a + 1.68, b, 0.19, 1.27)
    for (let b = 0; b < 5; b++) rect('#927c8c', a + 0.1 + b * 0.68, 2.34, 0.38, 1.35)
  }
  rect('#936b6c', -x, 12, 2 * x, z1 - 12)
  rect('#b08776', -x, 18.42, 2 * x, z1 - 18.42)
  rect(aqua, -extent, z1, extent * 2, extent - z1)
  rect('#299199', -extent, z1, extent * 2, 2.54)
  for (let row = 0; row < 5; row++)
    for (let i = -6; i < 6; i++) {
      const a = i * 7 + (row % 2) * 3.5,
        b = z1 + 1.43 + row * 3.23
      rect('#56abb0', a, b, 2.23, 0.18)
      rect('#40a2a3', a + 1.31, b + 0.54, 0.89, 0.16)
    }
  dot('#e1ae6e', arena.x, arena.z, arena.radius)
  dot('#642f3a', arena.x, arena.z, arena.radius - 0.33)
  dot('#a6754e', arena.x, arena.z, arena.radius - 1.24)
  dot('#422338', arena.x, arena.z, arena.radius - 1.57)
  for (const tower of [beacon, pump]) dot(tower === pump ? '#56abb0' : '#ee9263', tower.x, tower.z, 2.42)
  for (const o of town.objects) {
    if (o.kind === 'palm') {
      dot('#68b38c', o.x, o.z, 0.53)
      continue
    }
    if (o.kind === 'building') {
      const l = o.x - o.w,
        r = o.z - o.d
      rect('#28223e', l, r, 2 * o.w, 2 * o.d)
      rect('#493353', l + 0.34, r + 0.34, 2 * o.w - 0.68, 2 * o.d - 0.68)
      rect('#583e5f', l + 0.79, r + 0.79, 2 * o.w - 1.58, 2 * o.d - 1.58)
    } else if (o.w) {
      rect(o.kind === 'van' ? '#af7e85' : '#aa8997', o.x - o.w, o.z - o.d, 2 * o.w, 2 * o.d)
    } else if (o.kind !== 'bong' && o.r > 0.72) dot('#b58d83', o.x, o.z, o.r)
  }
  c.strokeStyle = '#e2b282'
  c.lineWidth = 0.27
  c.setLineDash([1.37, 0.96])
  c.strokeRect(-x, z0, 2 * x, z1 - z0)
  backdrops.set(town, image)
  return image
}
export function radar(game: Game, canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!,
    p = game.player
  c.clearRect(0, 0, canvas.width, canvas.height)
  c.save()
  c.scale(canvas.width / 288, canvas.height / 288)
  c.translate(144, 144)
  c.beginPath()
  c.arc(0, 0, 139, 0, tau)
  c.fillStyle = glass
  c.fill()
  c.lineWidth = 5
  c.strokeStyle = cream
  c.stroke()
  c.clip()
  c.scale(6.6, -6.6)
  c.rotate(game.yaw)
  c.translate(-p.x * 0.73, -p.z * 0.73)
  function dot(x: number, z: number, r: number, col: string) {
    c.fillStyle = col
    c.beginPath()
    c.arc(x, z, r, 0, tau)
    c.fill()
  }
  function star(x: number, z: number, r: number) {
    c.fillStyle = yellow
    c.beginPath()
    for (let i = 0; i < 10; i++) {
      let R = i % 2 ? r * 0.48 : r,
        a = (i * pi) / 5 + game.yaw
      c.lineTo(x + sin(a) * R, z + cos(a) * R)
    }
    c.closePath()
    c.lineWidth = 0.11
    c.strokeStyle = '#493136'
    c.stroke()
    c.fill()
  }
  c.drawImage(chart(game.town), -extent, -extent, 2 * extent, 2 * extent)
  if (game.wave > 0) {
    c.beginPath()
    c.arc(game.waveOrigin.x, game.waveOrigin.z, game.waveRadius, 0, tau)
    c.lineWidth = 0.25
    c.strokeStyle = '#ffea89b8'
    c.stroke()
  }
  // The actual interaction radius and facing cone make the radar actionable.
  const homeX = p.x * 0.73,
    homeZ = p.z * 0.73
  const toBowl = Math.hypot(homeX, 3 - homeZ)
  if (toBowl > 18) {
    const m = 18 / toBowl,
      u = homeX * (1 - m),
      v = homeZ + (3 - homeZ) * m
    dot(u, v, 1.96, '#2c1631')
    dot(u, v, 1.51, game.carried ? green : yellow)
    dot(u, v, 0.63, cream)
  }
  dot(0, 3, 3.92, game.carried ? '#eada4144' : '#ffc8352d')
  dot(0, 3, 1.66, game.carried ? green : yellow)
  dot(0, 3, 0.89, '#29223a')
  dot(0, 3, 0.57, cream)
  c.save()
  c.translate(p.x, p.z)
  c.rotate(-game.yaw)
  const glow = c.createLinearGradient(0, 1.2, 0, 7)
  glow.addColorStop(0, '#cbfb405e')
  glow.addColorStop(1, '#c6fb3b00')
  c.fillStyle = glow
  c.beginPath()
  c.moveTo(0, 0)
  c.lineTo(-5.4, 6.8)
  c.lineTo(5.4, 6.8)
  c.closePath()
  c.fill()
  c.restore()
  for (const n of game.guests)
    if (n.mode === 'free' || n.mode === 'ragdoll') {
      if (n === game.bountyTarget) continue
      if (n.personality === 'vip') star(n.x, n.z, 0.91)
      else dot(n.x, n.z, n.fear > 0.1 ? 0.465 : 0.395, n.fear > 0.1 ? '#ff8b6a' : '#fff4e3')
    }
  const target = game.bountyTarget
  if (target && !game.bountyCarried) {
    // Pin distant bounties just inside the rim with the same twin-star symbol
    // as the world marker, upright at every camera heading.
    const u = p.x * 0.73,
      v = p.z * 0.73,
      dx = target.x - u,
      dz = target.z - v
    const ratio = Math.min(1, 18.47 / Math.max(0.001, Math.hypot(dx, dz)))
    const x = u + ratio * dx,
      z = v + ratio * dz
    const pulse = 0.124 * sin(game.clock * 7)
    dot(x, z, 2.24 + pulse, '#fff688')
    dot(x, z, 2.01 + pulse, '#512144')
    for (const s of [-1, 1]) star(x + cos(game.yaw) * s * 0.92, z - sin(game.yaw) * s * 0.92, 1.131)
  }
  c.translate(p.x, p.z)
  c.rotate(-game.yaw)
  c.beginPath()
  c.moveTo(0, 1.74)
  c.lineTo(-1.16, -1.12)
  c.lineTo(0, -0.69)
  c.lineTo(1.16, -1.12)
  c.closePath()
  c.fillStyle = green
  c.strokeStyle = '#211631'
  c.lineWidth = 0.49
  c.stroke()
  c.fill()
  c.restore()
}

// Pause-only overview. It reuses the radar's obstacle raster and the current
// simulation state. No additional scene, cameras or render loops.
export function harbourGuide(g: Game) {
  const panel = document.getElementById('harbourMap')!
  const canvas = panel.querySelector('canvas')!,
    c = canvas.getContext('2d')!
  const pins = Array.from(panel.querySelectorAll<HTMLButtonElement>('.mapPin'))
  const status = document.getElementById('placeDetail')!
  const player = g.player
  const w = bounds.x * 2 + 8,
    top = bounds.z1 + 6,
    h = top - bounds.z0 + 2
  // The players' targets on the chart are the same free or fallen guests
  // they can pick up. Counts reflect the paused scene, not spawn totals.
  const available = g.guests.filter((n) => n.mode === 'free' || n.mode === 'ragdoll')
  const nearby = (place: { x: number; z: number }) => {
    const count = available.filter((n) => (n.x - place.x) ** 2 + (n.z - place.z) ** 2 <= 64).length
    return (count === 0 ? 'Keine Gäste' : count === 1 ? '1 Gast' : count + ' Gäste') + ' im Umkreis von 8 m.'
  }
  const spots = [
    {
      x: 0,
      z: 3,
      radius: 3.92,
      info: 'Kopf zu ' + 25 * g.bowl.count + ' % gefüllt. Jeder Gast füllt ein Viertel.',
    },
    { ...arena, radius: 8, info: 'Südmarkt · ' + nearby(arena) },
    { ...beacon, radius: 8, info: 'Westkai · ' + nearby(beacon) },
    { ...pump, radius: 8, info: 'Osthafen · ' + nearby(pump) },
  ]
  const range = (x: number, z: number) => Math.hypot(x - player.x, z - player.z)
  const distances = spots.map((s) => range(s.x, s.z))
  const draw = (selected: number) => {
    const target = spots[selected]
    const entry = pins[selected].textContent + ' · ' + Math.round(distances[selected]) + ' m'
    status.replaceChildren()
    const title = document.createElement('b')
    title.textContent = entry
    status.append(title, document.createTextNode(target.info))
    pins.forEach((b, i) => b.setAttribute('aria-pressed', String(i === selected)))
    c.save()
    c.scale(canvas.width / w, -canvas.height / h)
    c.translate(w * 0.5, -top)
    c.drawImage(chart(g.town), -extent, -extent, 2 * extent, 2 * extent)
    const shade = c.createRadialGradient(0, -6, 9, 0, -6, 45)
    shade.addColorStop(0, '#1b0e2333')
    shade.addColorStop(1, '#0c0a2099')
    c.fillStyle = shade
    c.fillRect(-w * 0.5, top - h, w, h)
    c.beginPath()
    for (let i = -35; i <= 35; i += 5) {
      c.moveTo(i, top)
      c.lineTo(i, top - h)
      c.moveTo(-w * 0.5, i)
      c.lineTo(w * 0.5, i)
    }
    c.lineWidth = 0.066
    c.strokeStyle = '#ffddb538'
    c.stroke()
    function mark(x: number, z: number, r: number, col: string, width: number, stroke: string) {
      c.beginPath()
      c.arc(x, z, r, 0, tau)
      c.fillStyle = col
      c.fill()
      c.strokeStyle = stroke
      c.lineWidth = width
      c.stroke()
    }
    for (const n of available) mark(n.x, n.z, 0.39, cream, 0.147, '#3b1c2499')
    for (const [i, s] of spots.entries()) {
      const color = selected === i ? '#ffe297' : i === 2 ? '#ffbf6a' : i === 3 ? '#7ce4ea' : '#ffc476'
      if (i === selected || i === 0)
        mark(
          s.x,
          s.z,
          s.radius,
          selected === i ? '#ffc02e27' : '#ffb93208',
          selected === i ? 0.271 : 0.14,
          color,
        )
      mark(s.x, s.z, 1.12, '#201220', 0.197, color)
      mark(s.x, s.z, 0.52, color, 0.08, '#fff9cf')
    }
    c.save()
    c.translate(player.x, player.z)
    c.rotate(-g.yaw)
    const cone = c.createLinearGradient(0, 0, 0, 11)
    cone.addColorStop(0, '#d7ff59b3')
    cone.addColorStop(1, '#d7ff5900')
    c.fillStyle = cone
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(-8.2, 11)
    c.lineTo(8.2, 11)
    c.fill()
    c.beginPath()
    c.moveTo(0, 2.4)
    c.lineTo(-1.69, -1.69)
    c.lineTo(0, -0.96)
    c.lineTo(1.69, -1.69)
    c.closePath()
    c.lineWidth = 0.77
    c.lineJoin = 'round'
    c.strokeStyle = '#1b1229'
    c.fillStyle = green
    c.stroke()
    c.fill()
    c.restore()
    c.restore()
    c.textAlign = 'center'
    c.fillStyle = '#ffefd5'
    c.font = 'italic 900 29px "Barlow Condensed"'
    c.fillText('▲  N', canvas.width / 2, 46)
    canvas.setAttribute('aria-label', 'Hafenplan. ' + entry + ' von deiner Position.')
  }
  pins.forEach((pin, i) => {
    const { x, z } = spots[i]
    pin.style.left = (0.5 + x / w) * 100 + '%'
    const below = Math.abs(x - player.x) < 12 && player.z - z > 0.35 && player.z - z < 10
    pin.style.top = ((top - z + (below ? 3.5 : -3.5)) / h) * 100 + '%'
    pin.dataset.below = String(below)
    pin.setAttribute('aria-label', pin.textContent + ' · ' + Math.round(distances[i]) + ' Meter')
    pin.onclick = () => draw(i)
  })
  draw(distances.indexOf(Math.min(...distances)))
}
