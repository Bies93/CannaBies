import type { Game } from './game'
import type { Guest, Personality } from './gameplayCrowd'
import { V } from './geo'

const jokes: Record<Personality, string[]> = {
  tourist: [
    'Ich bin Nichtraucher!',
    'Ich wollte nur ein Eis!',
    'Ich schmeck nach Sonnencreme!',
    'Wo ist der Reiseleiter?!',
    'Das stand nicht im Prospekt!',
    'Nicht mit Sandalen!',
  ],
  runner: [
    'Ich hab heute Ruhetag!',
    'Das zählt als Cardio!',
    'Wer hat mein Rad?!',
    'Das ist kein Staffellauf!',
    'Meine Bestzeit!',
  ],
  nervous: [
    'Das Gras läuft!',
    'Ich bin nur Deko!',
    'Ich bin doch schon high!',
    'Das glaubt mir keiner!',
    'Nicht die guten Schuhe!',
    'Ich bin noch roh!',
  ],
  vip: [
    'Mein Anwalt kommt!',
    'Nimm meinen Bodyguard!',
    'Weißt du, wer ich bin?!',
    'Keine Fotos!',
    'Ich steh auf der Liste!',
  ],
}
const sorcery = [
  'Ich dachte, das sei eine Palme!',
  'Das war mein letzter Strandtag!',
  'Ich wollte nur ein Feuerzeug!',
  'Mein Handtuch liegt da noch!',
]
const stunned = ['Falsche Sportart!', 'Elfmeter!', 'Das gibt Gelb!', 'Wer war das?!']

// Pick a single visible speaker away from the reticle. The bubble follows a
// world position and disappears as soon as the guest leaves the camera view.
export class Banter {
  enabled = true
  private speaker?: Guest
  private ends = 0
  private next = 0
  private index = 0
  private pos = new V()
  private clip = new V()
  private el = document.getElementById('speech')!
  constructor(private g: Game) {}
  reset() {
    this.next = 0.8
    this.ends = 0
    this.clear()
  }
  private clear() {
    this.el.hidden = true
    this.speaker = undefined
  }
  private visible(n: Guest) {
    const g = this.g,
      p = g.camera.position
    const dx = n.x - p.x,
      dz = n.z - p.z,
      ds = dx * dx + dz * dz
    if (ds < 2.1 || ds > 113 || n.mode !== 'free') return false
    this.pos.set(n.x, 1.49 * n.size + n.lift + 0.18 + (n.personality === 'vip' ? 0.25 : 0), n.z)
    V.TransformCoordinatesToRef(this.pos, g.scene.getTransformMatrix(), this.clip)
    const { x, y, z } = this.clip
    if (z < 0 || z >= 1 || Math.abs(x) > (this.speaker ? 0.8 : 0.669) || y > 0.51 || y < -0.32) return false
    if (Math.abs(x) < 0.123 && y < 0.066 && !this.speaker) return false
    if (y > 0.317 && Math.abs(x) > 0.554) return false
    return g.town.sight(p, n, p.y, this.pos.y)
  }
  draw() {
    const g = this.g
    if (!this.enabled || g.smoke || g.finished || (g.time < this.next && !this.speaker)) {
      if (this.speaker) this.clear()
      return
    }
    if (this.speaker) {
      if (g.time > this.ends) {
        this.clear()
        return
      }
      if (!this.visible(this.speaker)) {
        if (this.ends - g.time > 1.17) {
          this.next = g.time + 0.38
          this.clear()
        } else this.clear()
        return
      }
    } else {
      const n = g.guests.find((n) => (n.startle > 0.18 || n.stun > 0.2) && this.visible(n))
      if (!n) return
      this.speaker = n
      this.ends = g.time + 1.62
      this.next = g.time + 6.11 + Math.random() * 1.7
      const words = n.stun > 0.05 ? stunned : g.reign.field || g.reign.bong ? sorcery : jokes[n.personality]
      this.el.textContent = words[(n.id + this.index++) % words.length]
      this.el.hidden = false
    }
    this.el.style.left = (this.clip.x + 1) * 50 + '%'
    this.el.style.top = (1 - this.clip.y) * 50 + '%'
  }
}
