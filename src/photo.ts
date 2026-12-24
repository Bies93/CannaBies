import { $, type Game } from './game'
import { V, clamp, sin, cos } from './geo'

// Pause the simulation and orbit the actual 3D subject. No HUD is baked into PNGs.
export class PhotoMode {
  active = false
  private focus = new V()
  private center = new V()
  private original = new V()
  private angles = new V()
  private fov = 1
  private distance = 4
  private azimuth = 0
  private elevation = 0.1
  private zoom = 0.85
  private dragging = false
  private toast = 0
  private capture = false
  private motion = 0
  private showTip = 0
  constructor(
    private game: Game,
    private canvas: HTMLCanvasElement,
  ) {
    let tap: { id: number; x: number; y: number } | undefined
    const clean = () => $('photoUi').classList.contains('clean')
    canvas.addEventListener('pointerup', (e) => {
      if (this.active && tap?.id === e.pointerId && clean()) this.hide()
      tap = undefined
    })
    canvas.addEventListener('pointerdown', (e) => {
      if (!this.active) return
      tap = clean() ? { id: e.pointerId, x: e.clientX, y: e.clientY } : undefined
      this.dragging = true
      canvas.setPointerCapture(e.pointerId)
    })
    canvas.addEventListener('pointermove', (e) => {
      if (!this.active || !this.dragging) return
      if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 8) tap = undefined
      this.azimuth += e.movementX * 0.007
      this.elevation = clamp(this.elevation + e.movementY * 0.006, -0.73, 1.44)
    })
    canvas.addEventListener('lostpointercapture', () => (this.dragging = false))
    canvas.addEventListener(
      'wheel',
      (e) => {
        if (!this.active) return
        e.preventDefault()
        this.distance = clamp(this.distance * Math.exp(clamp(e.deltaY, -150, 150) * 0.00124), 1.24, 15)
      },
      { passive: false },
    )
    $('snap').onclick = () => (this.capture = true)
    $('hideUi').onclick = () => this.hide()
  }
  enter() {
    const g = this.game,
      c = g.camera
    this.original.copyFrom(c.position)
    this.angles.copyFrom(c.rotation)
    this.fov = c.fov
    const p = g.at.mesh.position
    this.center.set(p.x, p.y + 1.24, p.z)
    this.focus.copyFrom(this.center)
    this.motion = g.motionScale
    g.motionScale = 0
    g.photo(true)
    // Centre a frozen draw on the hero and the glass rim.
    this.azimuth = g.smoke ? 0.452 : g.yaw - 0.22
    this.elevation = g.smoke ? 0.247 : 0.123
    this.distance = g.smoke ? 6.83 : 4.6
    if (g.smoke && !g.roll.active) {
      this.focus.set(0.8, 4.23, 3)
      this.center.copyFrom(this.focus)
      this.distance = 10
    }
    // At a wall a naive 180 degree turn can put the lens inside the sleeve.
    // Choose the closest open view before revealing the frozen frame.
    const goal = this.azimuth
    let best = -1
    for (const elevation of [this.elevation, 0.453, 0.844]) {
      for (let j = 0; j <= 24; j++) {
        const angle = goal + (Math.ceil(j / 2) * (j % 2 ? -1 : 1) * Math.PI) / 12
        const radius = this.clearance(angle, elevation)
        const rating = radius - j * 0.023 - Math.abs(elevation - this.elevation) * 0.13
        if (rating > best) {
          best = rating
          this.azimuth = angle
          this.elevation = elevation
        }
        if (best > 0.994) break
      }
      if (best > 0.994) break
    }
    this.zoom = 0.839
    this.active = true
    this.capture = false
    this.dragging = false
    this.showTip = performance.now()
    $('photoNotice').textContent = ''
    $('photoUi').classList.remove('clean')
  }
  exit() {
    const g = this.game,
      c = g.camera
    this.active = false
    g.photo(false)
    g.motionScale = this.motion
    c.position.copyFrom(this.original)
    c.rotation.copyFrom(this.angles)
    c.fov = this.fov
    this.dragging = false
  }
  private flash(t: string) {
    $('photoNotice').textContent = t
    window.clearTimeout(this.toast)
    this.toast = window.setTimeout(() => ($('photoNotice').textContent = ''), 2060)
  }
  hide() {
    const hidden = $('photoUi').classList.toggle('clean')
    if (hidden) {
      this.canvas.focus()
      this.flash(
        document.body.classList.contains('touch')
          ? 'Tippe ins Bild für die Anzeige'
          : 'H für die Anzeige · Enter für ein Foto',
      )
    } else {
      window.clearTimeout(this.toast)
      $('photoNotice').textContent = ''
    }
  }
  key(k: string) {
    if (k === 'KeyH') this.hide()
    if (k === 'Enter' && !(document.activeElement instanceof HTMLButtonElement)) this.capture = true
  }
  private clearance(yaw: number, elevation: number) {
    const f = this.focus,
      d = this.distance * cos(elevation)
    return this.game.town.boom(f.x, f.y, f.z, -sin(yaw) * d, this.distance * sin(elevation), -cos(yaw) * d)
  }
  update(dt: number) {
    const g = this.game,
      c = g.camera,
      f = this.focus
    const held = (s: string) => +g.keys.has(s)
    this.azimuth += (held('ArrowRight') - held('ArrowLeft')) * dt * 1.63
    this.elevation = clamp(this.elevation + (held('ArrowUp') - held('ArrowDown')) * dt * 0.94, -0.73, 1.44)
    f.y = clamp(f.y + (held('KeyW') - held('KeyS')) * dt * 2, this.center.y - 0.94, this.center.y + 3.16)
    this.distance = clamp(this.distance + (held('Minus') - held('Equal')) * dt * 4, 1.24, 15)
    let angle = this.azimuth
    let a = this.clearance(angle, this.elevation)
    if (a * this.distance < 1.104) {
      for (let j = 1; j <= 32; j++) {
        const next = this.azimuth + (Math.ceil(j / 2) * (j % 2 ? -1 : 1) * Math.PI) / 16
        const distance = this.clearance(next, this.elevation)
        if (distance > a) {
          a = distance
          angle = next
        }
        if (a * this.distance >= Math.min(1.46, this.distance)) break
      }
    }
    const d = this.distance * cos(this.elevation)
    const dx = -sin(angle) * d,
      dz = -cos(angle) * d,
      dy = this.distance * sin(this.elevation)
    c.position.set(f.x + dx * a, Math.max(0.26, f.y + dy * a), f.z + dz * a)
    c.fov = this.zoom
    c.setTarget(f)
    if ((a < 0.88 || angle !== this.azimuth) && performance.now() - this.showTip > 1500) {
      this.flash('Hindernis · Kamera weiterdrehen')
      this.showTip = performance.now() + 4000
    }
  }
  afterRender() {
    if (!this.capture) return
    this.capture = false
    this.canvas.toBlob((blob) => {
      if (!blob) {
        this.flash('Bild konnte nicht gespeichert werden')
        return
      }
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = 'CannaBies-' + new Date().toISOString().replaceAll(':', '-') + '.png'
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(link.href), 4000)
      this.flash('Foto aufgenommen')
    }, 'image/png')
  }
}
