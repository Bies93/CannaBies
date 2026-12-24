import { powers, specials, type Hero } from './heroes'
import { $, fmt, Game } from './game'

const value = (id: string, v: string) => {
  if ($(id).textContent !== v) $(id).textContent = v
}
export class SandboxHUD {
  private time = -1
  private cool = -1
  private team?: Hero
  constructor(private g: Game) {}
  reset() {
    this.time = this.cool = -1
    this.skill()
    this.refresh()
  }
  skill() {
    const g = this.g
    this.team = g.character
    const power = powers[g.character]
    value('moveName', power.name)
    value('menuAttack', g.reign.attackName)
    value('specialName', g.special.name)
    value('specialHint', specials[g.character].brief)
    value('moveHint', power.hint)
    $('menuSkillIcon').setAttribute('href', power.icon)
    $('ability').style.setProperty('--skill', power.color)
    $('skillIcon').setAttribute('href', power.icon)
    value('skill', g.abilityName)
  }
  refresh() {
    const g = this.g
    if (g.character !== this.team) this.skill()
    $('hud').classList.toggle('ritual', !!g.smoke)
    if (g.minimal) return
    const seconds = Math.floor(g.played)
    if (this.time !== seconds) {
      value('time', fmt(seconds))
      this.time = seconds
    }
    const left = g.skillWait
    if (this.cool !== left) {
      this.cool = left
      value('cool', left ? String(Math.ceil(left)) : '')
      $('skillIcon').parentElement!.style.display = left ? 'none' : ''
      $('ability').style.setProperty('--progress', 100 * (1 - left / g.cooldownMax) + '%')
      const follow = g.followUp
      value('skill', follow ? powers[follow.hero].name : g.abilityName)
      value('ready', follow?.action ?? (left ? 'Lädt …' : 'Bereit'))
    }
  }
}
