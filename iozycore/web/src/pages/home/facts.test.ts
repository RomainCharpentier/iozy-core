import { describe, expect, it } from 'vitest'
import { typeDeCollection } from '@/test/fixtures'
import { factsOf } from './facts'

const MANGA = typeDeCollection('MANGA', 'Manga')
const GAME = typeDeCollection('VIDEO_GAME', 'Jeu vidéo')

describe('the facts of an idea', () => {
  it('say the genre, the length and the end of a series', () => {
    const pitch = { summary: 'x', genre: 'Drame, sport', mode: null }
    expect(factsOf({ totalVolumes: 17, seriesStatus: 'FINISHED' }, MANGA, pitch)).toEqual(['Drame, sport', '17 tomes', 'Série finie'])
    expect(factsOf({ totalVolumes: 37, seriesStatus: 'HIATUS' }, MANGA, null)).toEqual(['37 tomes', 'Série en pause'])
  })

  it('leave out what nobody knows', () => {
    expect(factsOf({ seriesStatus: 'RELEASING' }, MANGA, null)).toEqual(['Série en cours'])
    expect(factsOf({}, undefined, null)).toEqual([])
  })

  it('group the consoles of a game that is everywhere', () => {
    const pitch = { summary: 'x', genre: 'Aventure', mode: 'En solo' }
    expect(factsOf({ platforms: 'PC (Microsoft Windows), PlayStation 4, Xbox One, Nintendo Switch' }, GAME, pitch)).toEqual(['Aventure', 'En solo', 'PC et consoles'])
    expect(factsOf({ platforms: 'Wii U, Nintendo Switch' }, GAME, null)).toEqual(['Wii U, Nintendo Switch'])
  })
})
