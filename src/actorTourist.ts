import { santa } from './winterClothes'
import { equipment } from './guestTrades'
import { Figure, sides } from './guestForm'
import { clothes } from './guestWardrobe'
import { arms, backpack, pants, shirt, sneakers } from './guestUniform'
import { portrait } from './guestFace'
import { attachPortrait } from './guestLevels'

// One independently posed mesh and one material per visitor. Every element,
// including the bag and hat, is part of the same offline generated geometry.
export function tourist(i: number) {
  const d = clothes(i),
    g = new Figure()
  g.shoulder = d.shoulders
  g.shape = 8.37 * i
  for (const s of sides) sneakers(g, d, s)
  pants(g, d)
  shirt(g, d)
  arms(g, d)
  backpack(g, d)
  equipment(g, d)
  santa(g, d)
  portrait(g, d)
  return Object.assign(g, attachPortrait(g, d), { outfit: d })
}
