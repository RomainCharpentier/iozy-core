import { expect, it } from 'vitest'
import { oeuvre, tome, typeDeCollection } from '@/test/fixtures'
import knownWorks from './knownWorks.json'
import { buildCards, cardOf, nextCards, type Answered, type KnownWork } from './deck'

const MANGA = typeDeCollection('MANGA', 'Manga')
const GAME = typeDeCollection('VIDEO_GAME', 'Jeu vidéo')
const known = (key: string, id: string, title: string, near: string[] = []): KnownWork => ({ title, cover: `https://x/${id}.jpg`, attributes: { [key]: id }, near })
const LIST = {
  MANGA: ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((title, i) => known('malId', String(i + 1), title, title === 'G' ? ['1'] : [])),
  VIDEO_GAME: [known('igdbId', '1', 'Zelda'), known('igdbId', '2', 'Mario')],
}

it('opens with the best known works, one category after the other', () => {
  const cards = buildCards([MANGA, GAME], LIST, [])
  expect(nextCards(cards, [], [], 5).map((c) => c.title)).toEqual(['A', 'Zelda', 'B', 'Mario', 'C'])
})

it('then brings what is close to a kept work, and pushes back what is close to a refused one', () => {
  const cards = buildCards([MANGA], LIST, [])
  const answered = (answer: 'have' | 'no'): Answered[] => cards.slice(0, 5).map((card, i) => ({ card, answer: i === 0 ? answer : 'no' }))
  expect(nextCards(cards, answered('have'), [], 2).map((c) => c.title)).toEqual(['G', 'F'])
  expect(nextCards(cards, answered('no'), [], 2).map((c) => c.title)).toEqual(['F', 'G'])
})

it('never shows a work twice, even under another title', () => {
  const same = oeuvre({ titre: 'Le A français', typeId: MANGA.id, tomes: [tome(1)] })
  same.attributes = { malId: '1', coverImageUrl: 'https://x/fr.jpg' }
  const cards = buildCards([MANGA], LIST, [same])
  expect(cards.map((c) => c.title)).toEqual(['Le A français', 'B', 'C', 'D', 'E', 'F', 'G'])
  const english = cardOf({ title: 'A in English', type: MANGA, cover: null, attributes: { malId: '1' } })
  expect(nextCards(cards, [{ card: english, answer: 'no' }], [], 1)[0].title).toBe('B')
})

it('ships a list where every work has a cover, an id of its own and links that lead somewhere', () => {
  for (const works of Object.values(knownWorks as unknown as Record<string, KnownWork[]>)) {
    const ids = works.map((work) => cardOf({ title: work.title, type: MANGA, cover: work.cover, attributes: work.attributes }).id)
    expect(ids).not.toContain(null)
    expect(new Set(ids).size).toBe(works.length)
    expect(works.every((work) => work.cover.startsWith('https://') && work.near.every((id) => ids.includes(id)))).toBe(true)
  }
})
