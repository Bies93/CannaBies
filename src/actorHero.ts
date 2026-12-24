import { wrapped } from './winterClothes'
import { armory } from './ascension'
import { HeroModel } from './heroModel'
import { arms } from './heroArms'
import { leafBody } from './heroLeaf'
import { rollBody, respirator } from './heroRoll'
import { lowerBody } from './heroClothes'

export function heroGeometry(leaf: boolean) {
  const g = new HeroModel(leaf)
  lowerBody(g)
  if (leaf) leafBody(g)
  else rollBody(g)
  respirator(g)
  arms(g)
  wrapped(g)
  g.tiers = armory(g)
  return g
}
