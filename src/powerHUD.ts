import { fmt, type Game } from './game'
import { milestones, relics } from './reign'
import { clamp } from './geo'
import { powers, specials } from './heroes'

const byId = (id: string) => document.getElementById(id)!
const label = (id: string, value: string) => {
  const el = byId(id)
  if (el.textContent !== value) el.textContent = value
}
const keys = ['I', 'II', 'III', 'IV', 'V']
export function helpStatus(g: Game, live: boolean) {
  const r = g.reign
  label('helpAttack', r.attackName + ' · halten für Kombo, mit Gast Blutfaust')
  const spec = specials[g.character]
  label('helpSpecial', spec.name + ' · ' + spec.hint)
  const follow = live ? g.followUp : undefined
  label(
    'helpSkill',
    follow
      ? powers[follow.hero].name + ' · ' + follow.action
      : g.abilityName + (g.towel ? ' · erneut zum Brechen' : ' · erneut für Ausbruch'),
  )
  byId('livePower').hidden = !live
  if (!live) return
  const lines = [
    'Stufe ' + keys[r.tier] + ' · ' + r.title,
    r.slain + ' direkt erledigt',
    g.count + ' geraucht',
    r.tier ? relics[r.relic - 1][0] : '',
    follow
      ? powers[follow.hero].name + ' aktiv'
      : g.abilityName + (g.skillWait ? ' in ' + Math.ceil(g.skillWait) + ' s' : ' bereit'),
    spec.name + (g.special.wait ? ' · ' + Math.ceil(g.special.wait) + ' s' : ' bereit'),
    'Blutmond ' + (g.havoc.rage >= 4 ? 'bereit' : g.havoc.rage + '/4'),
    'Bong ' + g.bowl.count * 25 + ' %',
    r.joint ? 'Rauchgriff · +2,25 m · ' + Math.ceil(r.joint) + ' s' : '',
    r.bong ? 'Königszug · ' + Math.ceil(r.bong) + ' s' : '',
  ]
  label('livePower', lines.filter(Boolean).join('  ·  '))
}
export function relicMenu(g: Game) {
  const choices = byId('relicChoices'),
    r = g.reign
  const locked = !r.tier
  byId('relics').classList.toggle('sealed', locked)
  label(
    'relicTitle',
    locked
      ? 'Ab Stufe II · ' + r.souls + ' / ' + milestones[1] + ' besiegt'
      : g.smoke
        ? 'Wechsel nach der Animation'
        : 'Aktiv · ' + relics[r.relic - 1][0],
  )
  label('pauseLevel', 'Stufe ' + keys[r.tier])
  label('pauseRank', r.title)
  label('pauseSouls', String(r.souls))
  label('pauseScore', g.points.toLocaleString('de-DE'))
  label('pauseTimerLabel', g.mode === 'rush' ? 'Restzeit' : 'Spielzeit')
  label('pauseTime', fmt(g.mode === 'rush' ? Math.ceil(g.remaining) : g.time))
  if (!choices.childElementCount)
    relics.forEach(([title, desc], i) => {
      const b = document.createElement('button')
      const icon = ['flame', 'anvil', 'bolt'][i]
      b.className = icon
      b.innerHTML =
        '<span class="seal"><svg><use href="#i-' +
        icon +
        '"/></svg></span>' +
        '<span class="relicText"><b>' +
        title +
        '</b><span>' +
        desc +
        '</span></span>' +
        '<kbd>' +
        (i + 1) +
        '</kbd><svg class="equipped" aria-label="Aktiv"><use href="#i-check"/></svg>'
      b.onclick = () => {
        r.choose(i + 1)
        relicMenu(g)
      }
      choices.append(b)
    })
  Array.from(choices.children).forEach((el, i) => {
    const b = el as HTMLButtonElement
    b.disabled = !r.tier || !!g.smoke
    b.setAttribute('aria-pressed', String(!!r.tier && r.relic === i + 1))
  })
}
function buff(id: string, time: number) {
  const el = byId(id)
  el.hidden = !time
  if (time) {
    const t = Math.ceil(time) + ' s'
    if (el.firstElementChild!.textContent !== t) el.firstElementChild!.textContent = t
  }
}
export function powerHUD(g: Game) {
  const r = g.reign,
    hud = byId('hud')
  if (g.minimal) {
    hud.classList.remove('announcing')
  } else {
    const tier = r.tier,
      next = milestones[tier + 1]
    const bar = next ? (r.souls - milestones[tier]) / (next - milestones[tier]) : 1
    label('rankName', r.title)
    label('rankCrest', keys[tier])
    label('rankNext', next ? 'Noch ' + (next - r.souls) : 'MAX')
    label(
      'relicName',
      tier
        ? '◆ ' + relics[r.relic - 1][0]
        : g.mode === 'classic'
          ? r.slain + ' direkt erledigt'
          : g.count + ' geraucht',
    )
    byId('rankFill').style.transform = 'scaleX(' + bar + ')'
    hud.classList.toggle('leafMagic', g.leaf)
    hud.classList.toggle('tideMagic', g.towel)
    hud.classList.toggle('advanced', tier >= 2)
    hud.classList.toggle('awake', tier > 0)
    const cast = byId('cast')
    cast.hidden = !!g.carried || !!g.smoke
    label('spellName', r.strike?.beat === 3 ? 'Rundschlag' : r.attackName)
    label(
      'spellWait',
      r.wait > 0 ? (Math.ceil(r.wait * 10) / 10).toFixed(1).replace('.', ',') + ' s' : 'Halten',
    )
    label('specialStatus', g.special.name + (g.special.wait ? ' · ' + Math.ceil(g.special.wait) + ' s' : ''))
    cast.lastElementChild!.setAttribute('style', 'transform:scaleX(' + clamp(1 - r.wait / r.interval) + ')')
    buff('smokeGrip', r.joint)
    buff('royalDraw', r.bong)
    const show = !!r.message && !g.smoke
    byId('proclamation').hidden = !show
    hud.classList.toggle('announcing', show)
    if (show) {
      label('powerTitle', r.message)
      label('powerSub', r.sub)
    }
  }
}
