import { $, type Game } from './game'
import { read, save } from './preferences'
import { arena, beacon, pump } from './layout'
import { dist } from './physics'
import { sleighAt } from './santaFlight'

// Never queue instructions. A tip is useful only while the matching action is available.
export class Discovery {
  enabled = true
  private panel = $('discovery')
  private seen = new Set(read('tipsSeen').split(',').filter(Boolean))
  private remaining = 3
  private next = 6
  private until = 0
  private elapsed = 0
  private active = ''
  private intro = false
  private attackUntil = 0

  start(first: boolean) {
    this.clear()
    this.intro = this.enabled
    this.attackUntil = 0
    $('cameraDest').textContent = first ? 'Zur 3. Person' : 'Zur 1. Person'
    $('cameraTip').hidden = !this.intro
    $('attackTip').hidden = true
  }

  // Use active play time so pausing or opening help cannot consume a tip.
  private opening(g: Game) {
    const camera = $('cameraTip')
    const attack = $('attackTip')
    const busy = g.holding || g.smoke || g.havoc.crushing || g.throws.aiming || !$('bowlNotice').hidden
    if (!camera.hidden) {
      if (this.enabled && !busy && g.played < 3) return
      camera.hidden = true
    }
    // With a guest in hand the attack buttons have different actions.
    // Wait briefly for free hands, but never replay the intro later in the round.
    if (this.enabled && !this.attackUntil && g.played < 8) {
      if (busy) return
      attack.hidden = false
      this.attackUntil = g.played + 5
    }
    if (this.enabled && !busy && g.played < this.attackUntil) return
    attack.hidden = true
    this.intro = false
    this.next = Math.max(this.next, this.elapsed + 4)
  }

  clear() {
    this.panel.hidden = true
    this.active = ''
  }
  private offer(id: string, key: string, action: string) {
    if (this.seen.has(id)) return false
    this.panel.firstElementChild!.textContent = key
    this.panel.lastElementChild!.textContent = action
    this.panel.hidden = false
    this.active = id
    this.until = this.elapsed + 4
    this.next = this.elapsed + 30
    this.remaining--
    this.seen.add(id)
    save('tipsSeen', [...this.seen].join(','))
    return true
  }
  update(g: Game, touch: boolean, elapsed: number) {
    this.elapsed += elapsed
    if (this.intro) {
      this.opening(g)
      if (this.intro) return
    }
    if (!this.enabled || (!this.active && (!this.remaining || this.elapsed < this.next))) return
    const blocked =
      g.smoke ||
      g.havoc.crushing ||
      g.throws.aiming ||
      !$('bowlNotice').hidden ||
      (g.feedback > 0 && (!g.minimal || $('feedback').classList.contains('essential'))) ||
      (!g.minimal && !!g.reign.message)
    if (this.active) {
      if (
        blocked ||
        this.elapsed >= this.until ||
        (this.active === 'grab' && (g.holding || !g.tags.focused.isEnabled())) ||
        (this.active === 'throw' && !g.holding) ||
        (this.active === 'moon' && g.havoc.rage < 4) ||
        (this.active === 'sleigh' && !g.carried) ||
        (this.active === 'stamp' && !g.movement.canDive) ||
        (this.active === 'magic' && !g.followUp)
      )
        this.clear()
      return
    }
    if (blocked) return
    this.next = this.elapsed + 0.15
    if (g.carried && g.world.christmas.enabled && g.player.z > 10 && !this.seen.has('sleigh')) {
      const s = sleighAt(g.clock),
        camera = g.camera
      const dx = s.x - camera.position.x,
        dz = s.z - camera.position.z
      if (
        Math.abs(s.x) < 25 &&
        g.world.christmas.flight.available(s.pass) &&
        dx * Math.sin(camera.rotation.y) + dz * Math.cos(camera.rotation.y) > 0.94 * Math.hypot(dx, dz) &&
        this.offer(
          'sleigh',
          touch ? 'Werfen' : 'Linksklick',
          'Auf den Schlitten zielen. Beim türkisen Ring loslassen.',
        )
      )
        return
    }
    if (g.holding) {
      const key = touch ? 'Werfen' : 'Linksklick'
      if (
        dist(g.player, pump) < 8 &&
        this.offer('pump', key, 'Triff den Tank am Pumpwerk und schau nach oben.')
      )
        return
      if (dist(g.player, beacon) < 8 && this.offer('beacon', key, 'Triff den Leuchtturm für eine Hafendisco.'))
        return
      if (!g.near || !g.carried)
        this.offer(
          'throw',
          touch ? 'Werfen' : 'Linksklick',
          'Halten zum Zielen. Voll geladen wird der Wurf stärker.',
        )
      return
    }
    if (
      dist(g.player, arena) < 2.65 &&
      this.offer(
        'spring',
        touch ? 'Sprung · Stampf' : '2× Leertaste',
        'Stampfe im Ring und fang Gäste aus der Luft.',
      )
    )
      return
    if (
      g.reign.tier &&
      g.minimal &&
      this.offer(
        'relic',
        touch ? 'Pause' : 'R',
        touch
          ? 'Relikte freigeschaltet. Wähle in der Pause einen Bonus.'
          : 'Relikt wechseln. In der Pause siehst du alle drei Effekte.',
      )
    )
      return
    if (
      g.havoc.rage >= 4 &&
      this.offer('moon', touch ? 'Blutmond' : '4', 'Blutmond bereit. Triff eine ganze Gruppe auf einmal.')
    )
      return
    const follow = g.followUp
    if (
      follow &&
      this.offer('magic', touch ? follow.action : '2', 'Noch einmal drücken, um die Magie früher auszulösen.')
    )
      return
    if (
      g.movement.canDive &&
      this.offer('stamp', touch ? 'Stampf' : 'Leertaste', 'Jetzt stampfen und Gäste aus der Luft fangen.')
    )
      return
    if (!g.reign.souls && g.tags.focused.isEnabled() && !g.props.focused)
      this.offer('grab', touch ? 'Greifen' : 'E', 'Der markierte Gast ist in Reichweite.')
  }
}
