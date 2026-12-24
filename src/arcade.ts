import { powers, specials, type Hero } from './heroes'
import { $, fmt, Game, type RunMode, target, rushSeconds } from './game'

let persistent = true
const memory = new Map<string, string>()
export function save(key: string, value: string) {
  memory.set(key, value)
  try {
    localStorage.setItem('cb2.' + key, value)
  } catch {
    persistent = false
  }
}
export function read(key: string, defaultValue = '') {
  if (memory.has(key)) return memory.get(key)!
  try {
    return localStorage.getItem('cb2.' + key) ?? defaultValue
  } catch {
    persistent = false
    return defaultValue
  }
}
export const difficulties = ['Locker', 'Normal', 'Wild']
export const modes = {
  classic: {
    name: 'Bestzeit',
    rule: `${target} Gäste`,
    goal: `Rauch <b>${target} Gäste</b> so schnell wie möglich. Vier pro Bongkopf oder einen pro Joint.`,
  },
  rush: {
    name: 'Punktejagd',
    rule: `${rushSeconds} Sekunden`,
    goal: `Hol in <b>${rushSeconds} Sekunden</b> möglichst viele Punkte. Wirf oder rauch deine Gäste.`,
  },
  free: {
    name: 'Freies Spiel',
    rule: 'Ohne Zeitlimit',
    goal: '<b>Du bist der Endboss.</b> Die Gäste fliehen vor dir. Greif sie mit <b>E</b> und rauch sie mit <b>F</b>.',
  },
} satisfies Record<RunMode, { name: string; rule: string; goal: string }>
const n = (x: number) => x.toLocaleString('de-DE')
const clock = (t: number) => fmt(t) + ',' + Math.floor((t * 10) % 10)
export const nameOf = (g: Game) => modes[g.mode].name + ' · ' + difficulties[g.difficulty]
const medals = [
  ['Feuer frei', 'Ersten Gast rauchen'],
  ['Quartett', 'Einen vollen Bongkopf rauchen'],
  ['Paparazzi', 'Zwei VIPs rauchen'],
  ['Serientäter', '6er-Kombo schaffen'],
  ['Volltreffer', 'Einen Gast mit einem Gegenstand treffen'],
  ['Blitzrunde', `${target} Gäste in unter 45 s`],
  ['Goldrausch', '4.200 Punkte in der Punktejagd'],
  ['Chaos pur', `${target} Gäste auf Wild rauchen`],
  ['Qualmfrei', '12 Gäste ohne einen Zug besiegen'],
  ['Brandstifter', '10 Gäste mit Magie besiegen'],
  ['Endboss', 'Machtstufe V erreichen'],
  ['Doppelt hält besser', 'Beide Rauchkräfte gleichzeitig aktivieren'],
]
const value = (id: string, v: string) => {
  if ($(id).textContent !== v) $(id).textContent = v
}
const highScore = (mode: RunMode, difficulty: number) => Number(read(mode + difficulty)) || 0
const medal = (i: number) => read('medal' + i) === '1'
export const medalCount = () => medals.filter((_, i) => medal(i)).length
const current = (m: RunMode, d: number) => {
  const score = highScore(m, d)
  return score <= 0 ? '–' : m === 'classic' ? clock(score) : n(score)
}

export function records() {
  $('scores').innerHTML = [
    'Modus',
    modes.classic.name,
    modes.rush.name,
    modes.free.name,
    ...difficulties.flatMap((name, i) => [name, current('classic', i), current('rush', i), current('free', i)]),
  ]
    .map((t) => '<span>' + t + '</span>')
    .join('')
  value('medalTitle', 'Abzeichen · ' + medalCount() + ' / ' + medals.length)
  $('medals').innerHTML = medals
    .map(
      ([title, desc], i) =>
        '<div class="' +
        (medal(i) ? 'won' : '') +
        '"><svg><use href="#i-star"/></svg><b>' +
        title +
        '</b><small>' +
        desc +
        '</small></div>',
    )
    .join('')
  value(
    'saveNotice',
    persistent ? 'Bestzeiten und Punkte auf diesem Gerät' : 'Speicher gesperrt · nur für diese Sitzung',
  )
}
export class Arcade {
  private lastScore = -1
  private time = -1
  private cool = -1
  private team?: Hero
  private pending = -1
  private chain = -1
  constructor(private g: Game) {}
  reset() {
    this.lastScore = this.time = this.cool = this.pending = this.chain = -1
    $('hud').dataset.mode = this.g.mode
    $('outOf').hidden = this.g.mode !== 'classic'
    value('scoreLabel', this.g.mode === 'classic' ? 'Geraucht' : 'Besiegt')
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
    const seconds = g.mode === 'rush' ? Math.ceil(g.remaining) : Math.floor(g.time)
    if (this.time !== seconds) {
      value('time', fmt(seconds))
      if (g.mode === 'rush' && seconds > 0 && seconds <= 5)
        g.sound.play('tick', 0.43, 1 + (5 - seconds) * 0.087)
      this.time = seconds
      $('time').parentElement!.classList.toggle('urgent', g.mode === 'rush' && seconds <= 10)
    }
    if (this.lastScore !== g.points) {
      value('points', n(g.points))
      $('points').parentElement!.hidden = !g.points && g.mode === 'classic'
      if (this.lastScore >= 0 && !g.minimal)
        $('points').parentElement!.animate([{ scale: '1.2', color: 'white' }, { scale: '1' }], {
          duration: 420,
        })
      this.lastScore = g.points
    }
    if (this.pending !== g.pending) {
      value('pending', g.pending ? 'Bong +' + n(g.bongValue) : '')
      value('jointPoints', g.pending ? '+' + n(g.pending) : '')
      this.pending = g.pending
    }
    if (this.chain !== g.combo) {
      this.chain = g.combo
      $('combo').hidden = g.combo < 2
      value('chain', g.combo + 'er-Kombo · ×' + String(g.multiplier).replace('.', ','))
    }
    if (this.chain > 1 && !g.minimal) $('chainBar').style.transform = 'scaleX(' + g.comboLeft / g.comboMax + ')'
    const badge = $('bounty')
    badge.hidden = g.mode !== 'rush' || (!g.bountyTarget && !g.bountyCarried)
    if (!badge.hidden) {
      badge.classList.toggle('secured', g.bountyCarried)
      badge.classList.toggle('urgent', !g.bountyCarried && g.bountyLeft < 4)
      const d = g.bountyTarget
        ? Math.round(Math.hypot(g.bountyTarget.x - g.player.x, g.bountyTarget.z - g.player.z))
        : 0
      value('bountyTime', g.bountyCarried ? 'Bong oder Joint' : Math.ceil(g.bountyLeft) + ' s  ·  ' + d + ' m')
      const bar = $('bountyTrack').firstElementChild as HTMLElement
      bar.style.transform = 'scaleX(' + (g.bountyCarried ? 1 : g.bountyLeft / 18) + ')'
    }
    if (g.minimal) return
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
  finish() {
    const g = this.g
    const fast = g.mode === 'classic',
      score = fast ? g.time : g.points
    const best = highScore(g.mode, g.difficulty)
    const record = score > 0 && (!best || (fast ? score < best : score > best))
    if (record) save(g.mode + g.difficulty, String(score))
    const bonus = [
      g.count > 0,
      g.count - g.roll.joints >= 4,
      g.gold >= 2,
      g.bestCombo >= 6,
      g.propHits > 0,
      fast && g.time < 45,
      g.mode === 'rush' && g.points >= 4200,
      fast && g.difficulty === 2,
      g.reign.clean,
      g.reign.spellKills >= 10,
      g.reign.tier === 4,
      g.reign.combined,
    ]
    const earned: string[] = []
    bonus.forEach((v, i) => {
      if (v && !medal(i)) {
        save('medal' + i, '1')
        earned.push(medals[i][0])
      }
    })
    value('resultMode', nameOf(g))
    value('victory', fast ? 'Ausgequalmt!' : g.mode === 'rush' ? 'Zeit ist um!' : 'Feierabend!')
    value('countUp', n(g.points) + ' Punkte')
    const result = record
      ? fast
        ? 'Neue Bestzeit!'
        : 'Neuer Rekord!'
      : best
        ? fast
          ? 'Bestzeit ' + clock(best)
          : 'Rekord ' + n(best)
        : 'Noch kein Rekord'
    value('result', (fast ? clock(g.time) + ' · ' : '') + result)
    const stats = [
      ['Machtstufe · ' + g.reign.title, g.reign.tier + 1],
      ['Direkt erledigt', g.reign.slain],
      [fast ? 'Geraucht' : 'Geraucht in ' + fmt(g.time), g.count],
      ['Bongköpfe geraucht', (g.count - g.roll.joints) / 4],
      ['VIPs', g.gold],
      ['Beste Kombo', g.bestCombo],
      ['Objekttreffer', g.propHits],
    ]
    if (g.reign.spellKills) stats.push(['Mit Magie besiegt', g.reign.spellKills])
    if (g.bowl.count) stats.push(['Im Kopf verblieben', g.bowl.count])
    if (g.roll.joints) stats.push(['Joints gedreht', g.roll.joints])
    if (g.throws.thrown)
      stats.push(
        ['Gäste geworfen', g.throws.thrown],
        ['Kegeltreffer', g.throws.strikes],
        ['Geplatzt', g.throws.splats],
      )
    if (g.throws.impacts.crushed) stats.push(['Zerstampft', g.throws.impacts.crushed])
    if (g.throws.baskets) stats.push(['Würfe in den Kopf', g.throws.baskets])
    if (g.havoc.crushed) stats.push(['Blutfaust', g.havoc.crushed])
    if (g.havoc.moonKills) stats.push(['Blutmond', g.havoc.moonKills])
    if (g.havoc.completed) stats.push(['Aufträge erfüllt', g.havoc.completed])
    if (g.mode === 'rush') stats.push(['Kopfgelder', g.bounties])
    $('breakdown').innerHTML = stats
      .map(([a, b]) => '<div><span>' + a + '</span><b>' + b + '</b></div>')
      .join('')
    const count = medalCount(),
      before = count - earned.length
    const prize =
      count >= 6 && before < 6
        ? 'Outfit „24 Karat“ freigeschaltet!'
        : count >= 3 && before < 3
          ? 'Outfit „Clubnacht“ freigeschaltet!'
          : ''
    value('rewards', (earned.length ? '★ ' + earned.join(' · ') : '') + (prize ? ' ' + prize : ''))
  }
}
