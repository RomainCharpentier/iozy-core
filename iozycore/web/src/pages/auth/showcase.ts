type Kind = 'manga' | 'game' | 'board'

export interface ShowcaseWork {
  /** The key of the server list (ShowcaseCovers.java). */
  key: string
  title: string
  kind: Kind
}

const work = (key: string, title: string, kind: Kind): ShowcaseWork => ({ key, title, kind })

/** Well-known works, the same for everyone: never the catalog of the instance. The kinds alternate. */
export const SHOWCASE: ShowcaseWork[] = [
  work('berserk', 'Berserk', 'manga'),
  work('elden-ring', 'Elden Ring', 'game'),
  work('azul', 'Azul', 'board'),
  work('frieren', 'Frieren', 'manga'),
  work('hollow-knight', 'Hollow Knight', 'game'),
  work('vinland-saga', 'Vinland Saga', 'manga'),
  work('catan', 'Catan', 'board'),
  work('dead-cells', 'Dead Cells', 'game'),
  work('monster', 'Monster', 'manga'),
  work('celeste', 'Celeste', 'game'),
  work('wingspan', 'Wingspan', 'board'),
  work('fullmetal-alchemist', 'Fullmetal Alchemist', 'manga'),
  work('zelda', 'Zelda', 'game'),
  work('cascadia', 'Cascadia', 'board'),
  work('naruto', 'Naruto', 'manga'),
  work('hades', 'Hades', 'game'),
  work('ticket-to-ride', 'Ticket to Ride', 'board'),
  work('spy-x-family', 'Spy x Family', 'manga'),
  work('super-mario-odyssey', 'Super Mario Odyssey', 'game'),
  work('terraforming-mars', 'Terraforming Mars', 'board'),
  work('dandadan', 'Dandadan', 'manga'),
  work('the-witcher-3', 'The Witcher 3', 'game'),
  work('7-wonders', '7 Wonders', 'board'),
  work('chainsaw-man', 'Chainsaw Man', 'manga'),
  work('death-note', 'Death Note', 'manga'),
  work('kingdom', 'Kingdom', 'manga'),
  work('blue-period', 'Blue Period', 'manga'),
  work('one-punch-man', 'One Punch-Man', 'manga'),
  work('pluto', 'Pluto', 'manga'),
  work('jujutsu-kaisen', 'Jujutsu Kaisen', 'manga'),
]

/** Ground, then ink: the colours of the drawn covers, printed matter that no theme changes. */
const PALETTES: Record<Kind, [string, string][]> = {
  manga: [['#a2452c', '#f0c9a8'], ['#7d2f3a', '#f1b9a6'], ['#c98a3a', '#3a2413'], ['#e8dccb', '#a2452c']],
  game: [['#3f4c80', '#a9b8ee'], ['#262c4d', '#e0805f'], ['#6f4eb7', '#d7c8f5'], ['#8fa0dd', '#232a4a']],
  board: [['#2f5d4b', '#a8d9c1'], ['#d1a458', '#4a3412'], ['#69b394', '#173a2c'], ['#2b6a73', '#bfe6ea']],
}

/** One drawing per work, always the same one. */
export function drawingOf({ key, kind }: ShowcaseWork): { ground: string; ink: string; motif: number } {
  const n = [...key].reduce((hash, letter) => (hash * 33 + letter.charCodeAt(0)) >>> 0, 7)
  const [ground, ink] = PALETTES[kind][n % 4]
  return { ground, ink, motif: n % 6 }
}
