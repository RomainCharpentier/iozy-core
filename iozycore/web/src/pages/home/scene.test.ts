/**
 * <b>One home for every collection.</b> The scene comes from what the type
 * allows and what the work has, never from a list of codes: a board game
 * asleep is "à ressortir", a manga in progress shows its volumes and the
 * place of the next, and nothing is promised without data.
 */
import { describe, expect, it } from 'vitest'
import { typeDeCollection } from '@/test/fixtures'
import type { ExperienceResponse, ToBuyLineDto, WorkProgressDto } from '@/common/types/api'
import { composerAccueil, stripAround, type EntreesAccueil } from './scene'

describe('the volumes of the scene', () => {
  const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1)

  it('puts a gap in its place, between its neighbours', () => {
    const owned = upTo(36).filter((n) => n !== 11)
    expect(stripAround(owned, 11)).toEqual({ before: 6, shown: [7, 8, 9, 10, 11, 12, 13, 14, 15, 16], after: 20 })
  })

  it('ends on the next volume when nothing is missing before it', () => {
    expect(stripAround(upTo(12), 13)).toEqual({ before: 3, shown: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13], after: 0 })
    expect(stripAround([1, 2], 3)).toEqual({ before: 0, shown: [1, 2, 3], after: 0 })
  })

  it('shows the last ones when no next volume is known', () => {
    expect(stripAround(upTo(12), null)).toEqual({ before: 2, shown: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12], after: 0 })
  })
})

const NOW = new Date('2026-12-07T18:00:00')
const MANGA = { ...typeDeCollection('MANGA', 'Manga'), allowedExperienceTypes: ['IN_PROGRESS', 'READ', 'ABANDONED'] }
const JEU = { ...typeDeCollection('BOARD_GAME', 'Jeu de société'), allowedExperienceTypes: ['PLAYED'] }

function oeuvre(titre: string, type: string, patch: Partial<WorkProgressDto> = {}): WorkProgressDto {
  return {
    entityId: `id-${titre}`,
    entityTypeId: type,
    title: titre,
    coverImageUrl: null,
    collectorStatus: 'ONGOING',
    ownedCount: 1,
    totalCount: null,
    missingCount: 0,
    wishedCount: 0,
    nextReleaseDate: null,
    lastMovedAt: '2025-01-10T10:00:00Z',
    ...patch,
  } as WorkProgressDto
}

function vecu(titre: string, experienceType: string, occurredAt: string, rating: number | null = null): ExperienceResponse {
  return { id: `${titre}-${occurredAt}`, entityId: `id-${titre}`, variantId: null, experienceType, occurredAt, rating, comment: null, shared: false }
}

function suite(titre: string, numero: number): ToBuyLineDto {
  return {
    entityId: `id-${titre}`,
    entityTypeId: MANGA.id,
    title: titre,
    coverImageUrl: null,
    kind: 'COMPLETE',
    collectorStatus: 'ONGOING',
    releaseDate: null,
    releasePrecision: null,
    elements: [{ key: `v${numero}`, label: `Tome ${numero}`, number: numero, coverImageUrl: null, state: 'MISSING', releaseDate: null }],
  }
}

function accueil(patch: Partial<EntreesAccueil>) {
  return composerAccueil({ oeuvres: [], experiences: [], aAcheter: [], poche: [], idees: [], types: [MANGA, JEU], now: NOW, ...patch })
}

describe('composerAccueil', () => {
  it('puts what one reads first, with the volumes at home and the place of the next', () => {
    const a = accueil({
      oeuvres: [oeuvre('Berserk', MANGA.id, { ownedCount: 5, totalCount: 43 })],
      experiences: [vecu('Berserk', 'IN_PROGRESS', '2025-07-01')],
      aAcheter: [suite('Berserk', 6)],
      poche: [{ entityId: 'id-Berserk', entityTypeId: MANGA.id, title: 'Berserk', ownedCount: 5, totalCount: 43, wishedCount: 0, ownedNumbers: [1, 2, 3, 4, 5], missingNumbers: [6], ownedLabels: [] }],
    })
    const [s] = a.scenes
    expect(s.etiquette).toBe('En cours')
    expect(s.phrase).toBe('Commencé en juillet 2025. Tu en as 5 sur 43. Le prochain : tome 6.')
    expect(s.action?.libelle).toBe('J’ai le tome 6')
    expect(s.chezToi).toEqual({ type: 'elements', titre: 'Chez toi : 5 sur 43', numeros: [1, 2, 3, 4, 5], prochain: 6 })
  })

  it('announces the soonest volume as the next one, and a volume already out before any announced', () => {
    const announced = (numero: number, releaseDate: string): ToBuyLineDto => ({ ...suite('Berserk', numero), kind: 'UPCOMING', releaseDate })
    const next = (aAcheter: ToBuyLineDto[]) => accueil({ oeuvres: [oeuvre('Berserk', MANGA.id)], aAcheter }).scenes[0].phrase
    // The server sends one line per announced volume, the soonest first, then what is already out.
    const lines = [announced(4, '2027-01-10'), announced(5, '2027-06-10')]
    expect(next(lines)).toContain('Le prochain : tome 4.')
    expect(next([...lines, suite('Berserk', 3)])).toContain('Le prochain : tome 3.')
  })

  it('announces a missing volume one wishes, but no wish of a paused series nor of the work itself', () => {
    const wish = (patch: Partial<ToBuyLineDto> = {}): ToBuyLineDto => ({ ...suite('Berserk', 3), kind: 'WISH', ...patch })
    const phrase = (aAcheter: ToBuyLineDto[]) => accueil({ oeuvres: [oeuvre('Berserk', MANGA.id)], aAcheter }).scenes[0].phrase
    const announced: ToBuyLineDto = { ...suite('Berserk', 9), kind: 'UPCOMING', releaseDate: '2027-01-10' }
    expect(phrase([announced, wish()])).toContain('Le prochain : tome 3.')
    expect(phrase([wish({ collectorStatus: 'PAUSED' })])).not.toContain('Le prochain')
    const whole = { ...suite('Berserk', 1).elements[0], key: 'work', label: 'Berserk', number: null }
    expect(phrase([wish({ elements: [whole] })])).not.toContain('Le prochain')
  })

  it('wakes a game asleep for months, the best liked first, and offers to note a game', () => {
    const a = accueil({
      oeuvres: [oeuvre('Azul', JEU.id), oeuvre('Wingspan', JEU.id), oeuvre('Catan', JEU.id)],
      experiences: [vecu('Azul', 'PLAYED', '2025-08-01', 7), vecu('Wingspan', 'PLAYED', '2025-08-01', 8), vecu('Catan', 'PLAYED', '2026-11-30', 9)],
    })
    // Catan was played last week: not asleep.
    expect(a.scenes.map((s) => s.titre)).toEqual(['Wingspan', 'Azul'])
    expect(a.scenes[0].resume).toBe('Pas joué depuis 16 mois')
    expect(a.scenes[0].action).toMatchObject({ type: 'vecu', experienceType: 'PLAYED', libelle: 'J’ai joué' })
    expect(a.scenes[0].chezToi).toMatchObject({ type: 'faits', faits: [{ grand: '8 sur 10', petit: 'ta note' }, { grand: '1', petit: 'fois joué' }, { petit: 'la dernière fois' }] })
  })

  it('never wakes a manga: only types without "in progress" sleep; the page still opens on the last one', () => {
    const a = accueil({ oeuvres: [oeuvre('Pluto', MANGA.id)], experiences: [vecu('Pluto', 'READ', '2024-01-01')] })
    expect(a.scenes.map((s) => [s.genre, s.titre])).toEqual([['DERNIER', 'Pluto']])
  })

  it('shows a recent arrival, with its next volume, and puts it first in the collection', () => {
    const a = accueil({
      oeuvres: [oeuvre('One Piece', MANGA.id, { ownedCount: 3, lastMovedAt: '2026-12-05T10:00:00Z' })],
      aAcheter: [suite('One Piece', 4)],
    })
    expect(a.scenes[0]).toMatchObject({ genre: 'ARRIVEE', etiquette: 'Arrivé le 5 décembre', phrase: 'Tu en as 3. Pas encore lu. Le prochain : tome 4.' })
    expect(a.collection.map((o) => o.titre)).toEqual(['One Piece'])
  })

  it('falls back on a series to continue when nothing else asks', () => {
    const a = accueil({ oeuvres: [oeuvre('Monster', MANGA.id, { ownedCount: 9, totalCount: 18 })], aAcheter: [suite('Monster', 10)] })
    expect(a.scenes[0]).toMatchObject({ genre: 'A_CONTINUER', phrase: 'Tu en as 9 sur 18. Le prochain : tome 10.' })
  })

  it('takes a work out of "en cours" when it is finished the day it was started', () => {
    const a = accueil({
      oeuvres: [oeuvre('Pluto', MANGA.id)],
      experiences: [vecu('Pluto', 'IN_PROGRESS', '2026-12-07'), vecu('Pluto', 'READ', '2026-12-07')],
    })
    expect(a.scenes.map((s) => s.genre)).not.toContain('EN_COURS')
  })

  it('does not say "pas encore lu" while the experiences are not read', () => {
    const arrivee = [oeuvre('Pluto', MANGA.id, { lastMovedAt: '2026-12-06T10:00:00Z' })]
    expect(accueil({ oeuvres: arrivee }).scenes[0].phrase).toContain('Pas encore lu')
    expect(accueil({ oeuvres: arrivee, experiences: null }).scenes[0].phrase).not.toContain('Pas encore lu')
  })

  it('does not wake a game as never played while the experiences are not read', () => {
    const oeuvres = [oeuvre('Catan', JEU.id)]
    expect(accueil({ oeuvres }).scenes.map((s) => s.genre)).toContain('A_RESSORTIR')
    expect(accueil({ oeuvres, experiences: null }).scenes.map((s) => s.genre)).not.toContain('A_RESSORTIR')
  })

  it('drops an idea already owned, and one without a cover', () => {
    const a = accueil({
      oeuvres: [oeuvre('Vagabond', MANGA.id)],
      idees: [
        { title: 'vagabond', imageUrl: 'x', entityTypeId: MANGA.id, why: '' },
        { title: 'Hunter x Hunter', imageUrl: null, entityTypeId: MANGA.id, why: '' },
        { title: 'Cascadia', imageUrl: 'c', entityTypeId: JEU.id, why: 'Comme Azul' },
      ],
    })
    expect(a.idees.map((i) => i.titre)).toEqual(['Cascadia'])
  })
})
