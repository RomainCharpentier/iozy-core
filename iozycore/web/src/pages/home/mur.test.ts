import { describe, expect, it } from 'vitest'
import type { CollectionSummaryDto, MonthSpendingDto, ToBuyElementDto, ToBuyLineDto, WorkProgressDto } from '@/common/types/api'
import { composerMur, typeAuPluriel, type EntreesMur, type Idee } from './mur'

// A Friday at noon, local time: "today" for every test.
const NOW = new Date(2026, 10, 13, 12, 0, 0)

function tome(n: number, state: ToBuyElementDto['state'] = 'MISSING'): ToBuyElementDto {
  return { key: `volume-${n}`, label: `Tome ${n}`, number: n, coverImageUrl: `/c/${n}.jpg`, state, releaseDate: null }
}

function ligne(patch: Partial<ToBuyLineDto>): ToBuyLineDto {
  return {
    entityId: 'e1',
    entityTypeId: 't1',
    title: 'One Piece',
    coverImageUrl: '/c/op.jpg',
    kind: 'COMPLETE',
    collectorStatus: 'ONGOING',
    releaseDate: null,
    releasePrecision: null,
    elements: [tome(108)],
    ...patch,
  }
}

function oeuvre(patch: Partial<WorkProgressDto>): WorkProgressDto {
  return {
    entityId: 'w1',
    entityTypeId: 't1',
    title: 'Frieren',
    coverImageUrl: '/c/frieren.jpg',
    collectorStatus: 'ONGOING',
    ownedCount: 14,
    totalCount: 14,
    missingCount: 0,
    wishedCount: 0,
    nextReleaseDate: null,
    lastMovedAt: null,
    ...patch,
  }
}

function idee(title: string): Idee {
  return { title, imageUrl: `/c/${title}.jpg`, entityTypeId: 't1', why: `Parce que ${title}.` }
}

function mur(patch: Partial<EntreesMur>) {
  return composerMur({ oeuvres: [], aAcheter: [], idees: [], ideesEnCours: false, mois: null, now: NOW, ...patch })
}

const genres = (m: ReturnType<typeof mur>) => m.tuiles.map((t) => t.genre)
const tome1Sorti = (n: number, date: string): ToBuyElementDto => ({ ...tome(n), releaseDate: date })

describe('the wall of the home page', () => {
  it('shows the whole collection: every work one owns, in its own colours', () => {
    const m = mur({ oeuvres: [oeuvre({ entityId: 'a', title: 'A' }), oeuvre({ entityId: 'b', title: 'B' }), oeuvre({ entityId: 'c', title: 'C', ownedCount: 0 })] })
    expect(m.tuiles.filter((t) => t.genre === 'POSSEDE').map((t) => t.titre)).toEqual(['A', 'B'])
    expect(m.tuiles.every((t) => t.images.every((i) => i.etat === 'possede'))).toBe(true)
  })

  it('puts the newest arrival first, and says when it came', () => {
    const m = mur({
      oeuvres: [
        oeuvre({ entityId: 'vieux', title: 'Vieux', lastMovedAt: '2025-01-01T10:00:00Z' }),
        oeuvre({ entityId: 'neuf', title: 'Neuf', lastMovedAt: '2026-11-12T10:00:00Z' }),
      ],
    })
    expect(m.tuiles[0].titre).toBe('Neuf')
    expect(m.tuiles[0].etat).toBe('Arrivé hier')
    expect(m.tuiles[1].etat).toBe('14 sur 14 chez toi')
  })

  it('offers the next volume on the back of a series one continues', () => {
    const m = mur({
      oeuvres: [oeuvre({ entityId: 'e1', title: 'One Piece', ownedCount: 107, totalCount: 110 })],
      aAcheter: [ligne({ elements: [tome(108), tome(109)] })],
    })
    const serie = m.tuiles.find((t) => t.genre === 'POSSEDE')!
    expect(serie.detail).toBe('Le prochain : tome 108.')
    expect(serie.action?.libelle).toBe('J’ai le tome 108')
  })

  it('shows a volume out and not here yet in large, framed, with its date', () => {
    const m = mur({
      oeuvres: [oeuvre({ entityId: 'e1', title: 'One Piece' })],
      aAcheter: [ligne({ elements: [tome1Sorti(108, '2026-11-07'), tome(109)] })],
    })
    const grand = m.tuiles[0]
    expect(grand.genre).toBe('ATTEND')
    expect([grand.largeur, grand.hauteur]).toEqual([2, 2])
    expect(grand.legende).toEqual({ grand: 'Tome 108', petit: 'sorti le 7 nov.' })
    expect(grand.action?.libelle).toBe('J’ai le tome 108')
    // The series is not shown a second time beside it.
    expect(m.tuiles.filter((t) => t.titre === 'One Piece')).toHaveLength(0)
  })

  it('says on the left how many volumes are waiting, and names them', () => {
    const m = mur({
      aAcheter: [
        ligne({ entityId: 'a', title: 'Spy x Family', elements: [tome1Sorti(17, '2026-11-12')] }),
        ligne({ entityId: 'b', title: 'Frieren', elements: [tome1Sorti(14, '2026-11-01')] }),
      ],
    })
    expect(m.aplat).toMatchObject({ grand: '2', petit: 'sorties t’attendent.', detail: 'Spy x Family 17 et Frieren 14 sont en boutique.', lien: '/to-buy' })
  })

  it('shows the next release in large, grey, and the others small with their days to go', () => {
    const m = mur({
      aAcheter: [
        ligne({ entityId: 'a', kind: 'UPCOMING', title: 'Dandadan', elements: [{ ...tome(17), releaseDate: '2026-11-19' }] }),
        ligne({ entityId: 'b', kind: 'UPCOMING', title: 'Kagurabachi', elements: [{ ...tome(5), releaseDate: '2026-11-27' }] }),
        ligne({ entityId: 'c', kind: 'UPCOMING', title: 'Loin', elements: [{ ...tome(1), releaseDate: '2027-06-01' }] }),
      ],
    })
    const sorties = m.tuiles.filter((t) => t.genre === 'SORTIE')
    expect(sorties.map((t) => t.titre)).toEqual(['Dandadan, tome 17', 'Kagurabachi, tome 5'])
    expect(sorties[0].legende).toEqual({ grand: 'Tome 17', petit: 'jeudi 19 novembre' })
    expect(sorties[1].images[0]).toMatchObject({ etat: 'aVenir', chiffre: '14 j' })
    // With nothing waiting, the next release heads the page.
    expect(m.aplat).toMatchObject({ grand: '6 j', petit: 'avant Dandadan 17.', lien: '/releases' })
  })

  it('never shows a dropped series, even when it lacks volumes', () => {
    const m = mur({ aAcheter: [ligne({ collectorStatus: 'DROPPED', elements: [tome1Sorti(5, '2026-11-01')] })] })
    expect(genres(m)).not.toContain('ATTEND')
  })

  it('drops an idea once it is in the collection, and one without a cover', () => {
    const m = mur({
      oeuvres: [oeuvre({ title: 'Blue Period' })],
      idees: [idee('Blue Period'), idee('Dorohedoro'), { ...idee('Sans image'), imageUrl: null }],
    })
    expect(m.tuiles.filter((t) => t.genre === 'IDEE').map((t) => t.titre)).toEqual(['Dorohedoro'])
  })

  it('makes the first idea large when there are several', () => {
    const m = mur({ oeuvres: [oeuvre({})], idees: [idee('Dorohedoro'), idee('Pluto')] })
    const grande = m.tuiles.find((t) => t.genre === 'IDEE' && t.largeur === 2)
    expect(grande?.titre).toBe('Dorohedoro')
    expect(grande?.legende?.grand).toBe('Une idée')
  })

  it('spreads small tiles of other kinds among the owned covers', () => {
    const oeuvres = Array.from({ length: 10 }, (_, i) => oeuvre({ entityId: `w${i}`, title: `W${i}` }))
    const m = mur({ oeuvres, aAcheter: [ligne({ entityId: 'x', kind: 'WISH', title: 'Envie', elements: [tome(1, 'WANTED')] })] })
    expect(genres(m).indexOf('ENVIE')).toBe(5)
  })

  it('keeps the places of the ideas with waiting tiles while they are asked', () => {
    expect(genres(mur({ oeuvres: [oeuvre({})], ideesEnCours: true }))).toContain('ATTENTE')
  })

  it('says the envelope of the month in a line, an estimate when prices are missing', () => {
    const mois: MonthSpendingDto = { month: '2026-11', spent: 14.4, pricedCount: 2, unpricedCount: 1, monthlyBudget: 60 }
    const m = mur({ oeuvres: [oeuvre({})], mois })
    expect(m.lignes).toContainEqual({ grand: expect.stringMatching(/^≈ 45,60\s€$/), titre: 'sur ton enveloppe', detail: expect.stringMatching(/^de novembre, 60,00\s€ au départ$/), lien: '/to-buy' })
  })

  it('says what is at home, by type', () => {
    const resume: CollectionSummaryDto = {
      totalObjects: 31,
      addedThisMonth: 0,
      addedThisMonthByType: [],
      byType: [
        { entityTypeId: 'jv', count: 8 },
        { entityTypeId: 'm', count: 17 },
        { entityTypeId: 'js', count: 6 },
      ],
    }
    const types = [{ id: 'm', label: 'Manga' }, { id: 'jv', label: 'Jeu vidéo' }, { id: 'js', label: 'Jeu de société' }]
    const m = mur({ oeuvres: [oeuvre({})], aAcheter: [ligne({})], resume, types })
    expect(m.lignes.at(-1)).toEqual({ grand: '31', titre: 'objets chez toi', detail: '17 mangas, 8 jeux vidéo, 6 jeux de société', lien: '/collection' })
  })

  it('says a type in the plural', () => {
    expect(typeAuPluriel('Manga', 2)).toBe('mangas')
    expect(typeAuPluriel('Jeu de société', 3)).toBe('jeux de société')
    expect(typeAuPluriel('Jeu vidéo', 1)).toBe('jeu vidéo')
  })

  it('ends with the tile to add a work, and only when there is a wall', () => {
    expect(mur({}).tuiles).toEqual([])
    expect(mur({ oeuvres: [oeuvre({})] }).tuiles.at(-1)?.genre).toBe('AJOUTER')
  })
})
