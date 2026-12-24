import { nextHero, characterName, specials } from './heroes'
import { $, type Game } from './game'
import { clamp } from './geo'

export const coarse = () => matchMedia('(pointer: coarse)').matches
const label = (id: string, message: string) => {
  const el = $(id)
  if (el.textContent !== message) el.textContent = message
}
const show = (id: string, visible: boolean) => {
  const el = $(id)
  if (el.hidden === visible) el.hidden = !visible
}
type Finger = { role: 'move' | 'look' | 'throw' | 'combo'; x: number; y: number; radius: number }
// Pointer capture keeps a thumb on its original control even when it slides
// over another button. Look, movement and the action hand remain independent.
export class TouchControls {
  private fingers = new Map<number, Finger>()
  private stick = $('stick')
  private nub = $('nub')
  private primary = $('tapGrab')
  private pad = $('pad')
  private touch = coarse()
  get enabled() {
    return this.touch
  }
  constructor(
    private g: Game,
    canvas: HTMLCanvasElement,
    private playing: () => boolean,
    private sensitivity: () => number,
  ) {
    document.body.classList.toggle('touch', this.touch)
    window.addEventListener(
      'pointerdown',
      (e) => {
        if (!['touch', 'mouse'].includes(e.pointerType)) return
        const touch = e.pointerType === 'touch'
        if (touch === this.touch || this.fingers.size) return
        this.clear()
        this.touch = touch
        document.body.classList.toggle('touch', touch)
        if (touch && document.pointerLockElement) document.exitPointerLock()
        if (this.playing()) this.draw()
      },
      true,
    )
    this.pad.oncontextmenu = () => false
    this.stick.onpointerdown = (e) => this.take(e, 'move')
    canvas.addEventListener('pointerdown', (e) => {
      if (this.playing() && this.enabled && e.pointerType === 'touch' && g.smoke) {
        g.skip()
        return
      }
      this.take(e, 'look')
    })
    this.primary.onpointerdown = (e) => {
      if (!this.playing() || g.smoke || g.throws.aiming || this.has('throw')) return
      // Decide at press time. The same tap must never pick up AND throw.
      if (!g.holding) g.action()
      else if (this.take(e, 'throw')) g.throws.begin('Touch')
    }
    $('tapHit').onpointerdown = (e) => {
      if (!this.playing() || !this.take(e, 'combo')) return
      if (!g.holding) g.keys.add('TouchStrike')
      g.attack(1)
    }
    $('tapJump').onclick = () => g.jump()
    $('tapPower').onclick = () => (g.carried ? g.rollJoint() : g.attack(2))
    $('tapDrop').onclick = () => (g.holding ? g.action() : g.reign.push())
    $('tapSpecial').onclick = () => g.attack(3)
    $('tapMoon').onclick = () => g.attack(4)
    window.addEventListener('pointermove', (e) => this.move(e))
    window.addEventListener('pointerup', (e) => this.end(e.pointerId, true))
    window.addEventListener('pointercancel', (e) => this.end(e.pointerId, false))
    window.addEventListener('lostpointercapture', (e) => this.end(e.pointerId, false))
  }
  private has(role: Finger['role']) {
    for (const f of this.fingers.values()) if (f.role === role) return true
    return false
  }
  private take(e: PointerEvent, role: Finger['role']) {
    if (!this.playing() || !this.enabled || e.pointerType === 'mouse' || this.has(role)) return false
    e.preventDefault()
    const el = e.currentTarget as HTMLElement
    el.setPointerCapture(e.pointerId)
    const f = { role, x: e.clientX, y: e.clientY, radius: 1 }
    if (role === 'move') {
      const rect = this.stick.getBoundingClientRect()
      f.x = rect.x + rect.width / 2
      f.y = rect.y + rect.height / 2
      f.radius = rect.width * 0.375
    }
    this.fingers.set(e.pointerId, f)
    if (role === 'move') this.move(e)
    return true
  }
  private move(e: PointerEvent) {
    const f = this.fingers.get(e.pointerId)
    if (!f) return
    const dx = e.clientX - f.x,
      dy = e.clientY - f.y
    const g = this.g
    if (f.role === 'move') {
      const len = Math.hypot(dx, dy)
      const reach = clamp(len / f.radius)
      const k = clamp((reach - 0.11) / 0.89) / (len || 1)
      g.movement.stickX = dx * k
      g.movement.stickZ = -dy * k
      this.nub.style.transform = 'translate(' + dx * k * f.radius + 'px,' + dy * k * f.radius + 'px)'
      this.stick.classList.toggle('running', reach > 0.911)
    } else if (f.role !== 'combo') {
      // Drag the throw button itself to fine-tune aim with just two thumbs.
      f.x = e.clientX
      f.y = e.clientY
      if (g.smoke) return
      const rate =
        (this.sensitivity() * (f.role === 'throw' ? 1.26 : 2.55)) /
        Math.max(300, Math.min(innerWidth, innerHeight))
      g.yaw += dx * rate
      g.look = clamp(g.look + dy * rate * 0.86, -1.082, 1.135)
    }
  }
  private end(id: number, release: boolean) {
    const f = this.fingers.get(id)
    if (!f) return
    this.fingers.delete(id)
    const g = this.g
    if (f.role === 'move') {
      g.movement.stickX = g.movement.stickZ = 0
      this.nub.style.transform = ''
      this.stick.classList.remove('running')
    } else if (f.role === 'combo') g.keys.delete('TouchStrike')
    else if (f.role === 'throw') {
      if (release) g.throws.release('Touch')
      else g.throws.cancel()
    }
  }
  clear() {
    for (const id of this.fingers.keys()) this.end(id, false)
  }
  draw() {
    if (!this.enabled) return
    const g = this.g
    const busy = !!g.smoke || g.havoc.crushing
    this.pad.classList.toggle('busy', busy)
    label('tapSwap', '⇄ ' + characterName[nextHero(g.character)])
    if (busy) return
    label('tapGrab', g.holding ? 'Werfen' : 'Greifen')
    label(
      'tapPower',
      g.carried ? 'Rauchen' : (g.followUp?.action ?? (g.skillWait ? Math.ceil(g.skillWait) + ' s' : 'Magie')),
    )
    label('tapHit', g.carried ? 'Faust' : 'Kombo')
    label('tapJump', g.movement.canDive ? 'Stampf' : 'Sprung')
    label('tapDrop', !g.holding ? 'Stoß' : g.near && g.carried ? 'Füllen' : 'Ablegen')
    show('tapHit', !g.props.held)
    show('tapSpecial', !g.holding)
    const spinning = g.special.active?.kind === 'towel' && !g.special.active.released && g.towel
    label(
      'tapSpecial',
      spinning ? 'Los!' : g.special.wait ? Math.ceil(g.special.wait) + ' s' : specials[g.character].short,
    )
    show('tapMoon', g.havoc.rage >= 4)
    this.pad.classList.toggle('item', !!g.props.held)
    this.pad.classList.toggle('aiming', g.throws.aiming)
    if (g.throws.aiming) this.primary.style.setProperty('--charge', 360 * g.throws.power + 'deg')
  }
}
