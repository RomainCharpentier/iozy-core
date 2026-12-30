import { expect, it } from 'vitest'
import type { WorkProgressDto } from '@/common/types/api'
import { typeDeCollection } from '@/test/fixtures'
import { bestAnswer, factsOf, type Found } from './found'
import { readVolume } from '@/common/lib/readVolume'

const MANGA = typeDeCollection('MANGA')
const GAME = typeDeCollection('VIDEO_GAME')
const found = (title: string, more: Partial<Found> = {}): Found => ({ key: `${more.type?.id} ${title}`, title, longTitle: title, type: MANGA, cover: null, attributes: {}, ...more })
const mine = [{ entityTypeId: MANGA.id }, { entityTypeId: MANGA.id }, { entityTypeId: GAME.id }] as WorkProgressDto[]

it('takes the very title before a longer one, even one I have', () => {
  const owned = { ownedCount: 2 } as WorkProgressDto
  expect(bestAnswer([found('Bleach Gaiden', { mine: owned }), found('Bleach')], 'bleach', mine)?.title).toBe('Bleach')
})

it('takes the category I have the most of between two equal titles', () => {
  expect(bestAnswer([found('Bleach', { type: GAME }), found('Bleach')], 'Bléach', mine)?.type).toBe(MANGA)
})

it('takes a title that holds the words before a guess of the source', () => {
  expect(bestAnswer([found('Hyrule'), found('The Legend of Zelda')], 'zelda', mine)?.title).toBe('The Legend of Zelda')
})

it('reads a volume number after a title, not a year nor a number alone', () => {
  expect(readVolume('one piece 3')).toEqual({ title: 'one piece', number: 3 })
  expect(readVolume('cyberpunk 2077')).toBeNull()
  expect(readVolume('86')).toBeNull()
})

it('says nothing of an unknown total', () => {
  expect(factsOf(found('X', { total: 74 }))).toContain('74 tomes')
  expect(factsOf(found('X'))).toBe('')
})
