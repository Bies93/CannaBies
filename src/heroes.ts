export const heroes = ['joint', 'leaf', 'towel'] as const
export type Hero = (typeof heroes)[number]
export const characterName = { joint: 'Joint', leaf: 'Blatt', towel: 'Towelie' }
export const powers = {
  joint: {
    name: 'Höllenschlund',
    hint: 'Saugt Gäste ein und spuckt sie wieder aus.',
    icon: '#i-flame',
    color: '#ffb436',
  },
  leaf: {
    name: 'Dornenkäfig',
    hint: 'Hält Gäste fest und lässt Dornen zuschnappen.',
    icon: '#i-thorns',
    color: 'var(--lime)',
  },
  towel: {
    name: 'Flutwelle',
    hint: 'Reißt Gäste mit und schleudert Objekte hoch.',
    icon: '#i-wave',
    color: '#5ceaf1',
  },
} as const
export const nextHero = (current: Hero) => heroes[(heroes.indexOf(current) + 1) % heroes.length]
export function savedHero(value: string, oldLeaf: boolean): Hero {
  return heroes.find((hero) => hero === value) ?? (oldLeaf ? 'leaf' : 'joint')
}
