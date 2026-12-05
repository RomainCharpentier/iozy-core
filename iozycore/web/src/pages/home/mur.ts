import { formaterEuros } from '@/common/lib/formats'
import { grouperLignes } from '@/common/lib/groupesAAcheter'
import { apresLeProchain, titreLigne } from '@/common/lib/libellesAchat'
import { isoLocal, libelleJour, parseReleaseDate } from '@/common/lib/releaseDate'
import type { CollectionSummaryDto, MonthSpendingDto, ToBuyLineDto, WorkProgressDto } from '@/common/types/api'

/**
 * The wall of the home page (lot 219, full since lot 255, maquette
 * `accueil.html`): the whole collection as a mosaic of covers, and in large
 * what is waiting for the collector.
 *
 * <h2>What a tile is</h2>
 * - ATTEND: a volume already out and not here yet, large, its cover framed.
 * - SORTIE: a volume or a game to come, grey; the next one large.
 * - POSSEDE: a work one owns, in its own colours. Its back offers the next
 *   volume when the series goes on.
 * - ENVIE: a wish, darkened.
 * - IDEE: a work an AI proposes, tinted; only with a cover. The first is large.
 * - ATTENTE: the place of an idea being asked.
 *
 * <h2>The large ones are spread, not piled</h2>
 * The large tiles take fixed places in the flow of covers (the first, then
 * further and further apart). The grid fills its holes
 * (`grid-auto-flow: dense`), so nothing leaves a gap.
 *
 * <h2>The figures are on the left</h2>
 * What the wall used to say in blocks of colour now heads the page: what is
 * waiting ("2 sorties t'attendent."), then a few lines (the next release, the
 * envelope of the month, what is at home), each leading to its page.
 */

export type EtatImage = 'possede' | 'attend' | 'aAcheter' | 'aVenir' | 'idee'
export type GenreTuile = 'ATTEND' | 'POSSEDE' | 'SORTIE' | 'ENVIE' | 'IDEE' | 'ATTENTE' | 'AJOUTER'

export interface ImageTuile {
  cle: string
  src: string | null
  /** What the image shows when it does not load. */
  titre: string
  etat: EtatImage
  /** A figure on a small cover: the days to a release. */
  chiffre: string | null
}

export interface Idee {
  title: string
  imageUrl: string | null
  entityTypeId: string | null
  why: string
}

export type ActionTuile =
  | { type: 'jeLAi'; ligne: ToBuyLineDto; libelle: string }
  | { type: 'envie'; idee: Idee; libelle: string }

export interface Tuile {
  cle: string
  genre: GenreTuile
  largeur: 1 | 2
  hauteur: 1 | 2
  /** What it is: shown on hover, and the start of its accessible name. */
  titre: string
  /** Why it is here, in a few words. */
  etat: string
  /** One more sentence, on the back. */
  detail: string | null
  /** The cover whose tone colours the back (lot 233). */
  couleurDe: string | null
  /** Where the title on the back leads: the work. */
  lien: string
  images: ImageTuile[]
  action: ActionTuile | null
  /** Written on a large cover: "Tome 17", "sorti le 12 nov.". */
  legende: { grand: string; petit: string } | null
}

/** The block at the top of the left column: the one thing to know. */
export interface Aplat {
  etiquette: string
  grand: string
  petit: string
  detail: string | null
  lien: string
}

/** One line under the block: a figure, what it is, a detail, and where it leads. */
export interface LigneAffiche {
  grand: string
  titre: string
  detail: string | null
  lien: string
}

export interface Mur {
  tuiles: Tuile[]
  aplat: Aplat | null
  lignes: LigneAffiche[]
}

export interface EntreesMur {
  oeuvres: WorkProgressDto[]
  aAcheter: ToBuyLineDto[]
  idees: Idee[]
  /** The ideas are being asked: their places are kept with waiting tiles. */
  ideesEnCours: boolean
  mois: MonthSpendingDto | null
  resume?: CollectionSummaryDto | null
  /** The labels of the types, to say what is at home: "17 mangas, 8 jeux vidéo". */
  types?: { id: string; label: string }[]
  now: Date
}

const JOUR_MS = 24 * 60 * 60 * 1000
export const ARRIVEE_JOURS = 30
export const SORTIE_JOURS = 90
const MAX = { ATTEND: 4, SORTIE: 4, POSSEDE: 90, ATTENTE: 2 }
/** Where the large tiles go in the flow: the first place, then further and further apart. */
const PLACES_GRANDES = [0, 7, 15, 24, 34, 45, 57]
/** One small tile of another kind after this many owned covers. */
const PAS = 5

function pluriel(n: number, un: string, plusieurs: string): string {
  return n > 1 ? plusieurs : un
}

/** A title as two spellings of it compare: no case, no accent, no punctuation. */
export function normaliser(titre: string): string {
  return titre
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** Whole days from today to a day; 0 is today, negative is past. */
export function joursAvant(isoDay: string, now: Date): number {
  const jour = new Date(`${isoDay.slice(0, 10)}T00:00:00`)
  const aujourdhui = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((jour.getTime() - aujourdhui.getTime()) / JOUR_MS)
}

/** Whole days since an instant, by calendar day: 0 is today, 1 is yesterday. */
function joursDepuis(isoInstant: string, now: Date): number {
  const quand = new Date(isoInstant)
  const jour = new Date(quand.getFullYear(), quand.getMonth(), quand.getDate())
  const aujourdhui = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((aujourdhui.getTime() - jour.getTime()) / JOUR_MS)
}

/** "aujourd’hui", "hier", "le 8 novembre". */
function quandArrive(isoInstant: string, now: Date): string {
  const jours = joursDepuis(isoInstant, now)
  if (jours <= 0) return 'aujourd’hui'
  if (jours === 1) return 'hier'
  return `le ${new Date(isoInstant).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`
}

/** "12 nov." for a day, "déc." for a month. */
export function dateCourte(date: string): string {
  const parts = parseReleaseDate(date)
  if (!parts) return date
  const [annee, mois, jour] = parts.iso.split('-').map(Number)
  const options: Intl.DateTimeFormatOptions =
    parts.precision === 'DAY' ? { day: 'numeric', month: 'short', timeZone: 'UTC' } : { month: 'short', timeZone: 'UTC' }
  return new Intl.DateTimeFormat('fr-FR', options).format(new Date(Date.UTC(annee, mois - 1, jour || 1)))
}

/** "le 12 nov." or "en novembre": when a volume came out. */
function sortiQuand(date: string | null): string {
  if (!date) return 'sorti'
  const parts = parseReleaseDate(date)
  if (!parts) return 'sorti'
  if (parts.precision === 'DAY') return `sorti le ${dateCourte(date)}`
  const [annee, mois] = parts.iso.split('-').map(Number)
  return `sorti en ${new Intl.DateTimeFormat('fr-FR', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(annee, mois - 1, 1)))}`
}

/** The release of a line to come, read: its days to go when known to the day; null when too far. */
function sortieDe(ligne: ToBuyLineDto, now: Date): { jours: number | null; date: string } | null {
  const date = ligne.elements[0]?.releaseDate ?? ligne.releaseDate
  const parts = parseReleaseDate(date)
  if (!parts) return null
  if (parts.precision === 'DAY') {
    const jours = joursAvant(parts.iso, now)
    return jours < 0 || jours > SORTIE_JOURS ? null : { jours, date: parts.iso }
  }
  const [annee, mois] = parts.iso.split('-').map(Number)
  const ecart = (new Date(annee, mois - 1, 1).getTime() - new Date(now.getFullYear(), now.getMonth(), 1).getTime()) / JOUR_MS
  return ecart < 0 || ecart > SORTIE_JOURS ? null : { jours: null, date: parts.iso }
}

/** "6 j", "Auj.": the figure on a small cover. */
function chiffreJours(jours: number): string {
  return jours === 0 ? 'Auj.' : `${jours} j`
}

/** "sort aujourd’hui", "sort demain", "sort dans 6 jours", "sort en décembre 2026". */
function phraseSortie(date: string, jours: number | null): string {
  if (jours === 0) return 'sort aujourd’hui'
  if (jours === 1) return 'sort demain'
  if (jours !== null) return `sort dans ${jours} jours`
  const [annee, mois] = date.split('-').map(Number)
  return `sort en ${new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(annee, mois - 1, 1)))}`
}

function couverture(ligne: ToBuyLineDto): string | null {
  return ligne.elements[0]?.coverImageUrl ?? ligne.coverImageUrl
}

/** The next element of a line, alone: "Frieren, tome 14". */
function titreDuProchain(ligne: ToBuyLineDto): string {
  return titreLigne({ ...ligne, elements: ligne.elements.slice(0, 1) })
}

/** "Frieren 14": a volume named in a sentence that lists several. */
function nomCourt(ligne: ToBuyLineDto): string {
  const numero = ligne.elements[0]?.number
  return numero != null ? `${ligne.title} ${numero}` : titreDuProchain(ligne)
}

/** "Tome 17", or the title of a work that is one piece. */
function grandDuProchain(ligne: ToBuyLineDto): string {
  const element = ligne.elements[0]
  return element && element.key !== 'work' ? element.label : ligne.title
}

/** "J’ai le tome 108", or "Je l’ai" when the element is not a numbered volume. */
function libelleJeLAi(ligne: ToBuyLineDto): string {
  const premier = ligne.elements[0]
  return premier && /^Tome \d+$/.test(premier.label) && premier.number != null ? `J’ai le tome ${premier.number}` : 'Je l’ai'
}

/** "mangas", "jeux vidéo", "jeux de société": a type said in the plural. */
export function typeAuPluriel(label: string, n: number): string {
  const mots = label.toLocaleLowerCase('fr').split(' ')
  if (n > 1) mots[0] = /(eu|au)$/.test(mots[0]) ? `${mots[0]}x` : /[sxz]$/.test(mots[0]) ? mots[0] : `${mots[0]}s`
  return mots.join(' ')
}

/** "A, B et C": a short list in a sentence. */
function enumerer(noms: string[]): string {
  return noms.length <= 1 ? (noms[0] ?? '') : `${noms.slice(0, -1).join(', ')} et ${noms.at(-1)}`
}

function tuile(patch: Partial<Tuile> & Pick<Tuile, 'cle' | 'genre' | 'titre' | 'etat' | 'lien'>): Tuile {
  const couleurDe = patch.couleurDe !== undefined ? patch.couleurDe : (patch.images?.[0]?.src ?? null)
  return { largeur: 1, hauteur: 1, detail: null, images: [], action: null, legende: null, ...patch, couleurDe }
}

/** One small tile of another kind every few owned covers, in turn; what is left goes at the end. */
function entrelacer(base: Tuile[], autres: Tuile[][]): Tuile[] {
  const files = autres.map((f) => [...f])
  const sortie: Tuile[] = []
  let tour = 0
  const suivante = () => {
    for (let i = 0; i < files.length; i++) {
      const file = files[(tour + i) % files.length]
      if (file.length > 0) {
        tour = (tour + i + 1) % files.length
        return file.shift()!
      }
    }
    return null
  }
  base.forEach((t, i) => {
    sortie.push(t)
    if ((i + 1) % PAS === 0) {
      const autre = suivante()
      if (autre) sortie.push(autre)
    }
  })
  for (let autre = suivante(); autre; autre = suivante()) sortie.push(autre)
  return sortie
}

/** The large tiles at their places in the flow of small ones. */
function placer(grandes: Tuile[], petites: Tuile[]): Tuile[] {
  const sortie = [...petites]
  grandes.forEach((g, i) => {
    const place = PLACES_GRANDES[i] ?? sortie.length
    sortie.splice(Math.min(place, sortie.length), 0, g)
  })
  return sortie
}

/**
 * The wall of the home page, from what the server knows. A pure function:
 * the same data and the same day give the same wall.
 */
export function composerMur(entrees: EntreesMur): Mur {
  const { oeuvres, aAcheter, idees, ideesEnCours, mois, resume = null, types = [], now } = entrees
  const vivantes = aAcheter.filter((l) => l.collectorStatus !== 'DROPPED' && l.elements.length > 0)
  const groupes = grouperLignes(vivantes, isoLocal(now))

  // Out and not here yet: the most recent first.
  const attend = [...groupes.sortis].sort((a, b) =>
    (b.elements[0]?.releaseDate ?? b.releaseDate ?? '').localeCompare(a.elements[0]?.releaseDate ?? a.releaseDate ?? ''),
  )
  const sorties = groupes.bientot
    .map((ligne) => ({ ligne, sortie: sortieDe(ligne, now) }))
    .filter((x): x is { ligne: ToBuyLineDto; sortie: NonNullable<ReturnType<typeof sortieDe>> } => x.sortie !== null)
    .sort((a, b) => a.sortie.date.localeCompare(b.sortie.date))
  const aContinuer = vivantes.filter((l) => l.kind === 'COMPLETE')
  const suiteDe = new Map(aContinuer.map((l) => [l.entityId, l]))

  // An idea the collector has since wished or bought is no longer an idea; one without a cover leaves a hole.
  const connus = new Set(oeuvres.map((o) => normaliser(o.title)))
  const ideesNeuves = idees.filter((i) => i.imageUrl && !connus.has(normaliser(i.title)))

  const grandes: Tuile[] = []
  const attendues = attend.slice(0, MAX.ATTEND).map((ligne) => {
    const autres = apresLeProchain(ligne).length
    return tuile({
      cle: `attend-${ligne.entityId}-${ligne.elements[0].key}`,
      genre: 'ATTEND',
      largeur: 2,
      hauteur: 2,
      titre: titreDuProchain(ligne),
      etat: `${sortiQuand(ligne.elements[0].releaseDate ?? ligne.releaseDate).replace(/^s/, 'S')}, pas encore chez toi`,
      detail: autres > 0 ? `Et ${autres} ${pluriel(autres, 'autre', 'autres')} ensuite.` : null,
      lien: `/entity/${ligne.entityId}`,
      images: [{ cle: ligne.elements[0].key, src: couverture(ligne), titre: ligne.title, etat: 'attend', chiffre: null }],
      action: { type: 'jeLAi', ligne, libelle: libelleJeLAi(ligne) },
      legende: { grand: grandDuProchain(ligne), petit: sortiQuand(ligne.elements[0].releaseDate ?? ligne.releaseDate) },
    })
  })

  const tuilesSortie = sorties.slice(0, MAX.SORTIE).map(({ ligne, sortie }, i) => {
    const grande = i === 0
    return tuile({
      cle: `sortie-${ligne.entityId}-${ligne.elements[0].key}`,
      genre: 'SORTIE',
      largeur: grande ? 2 : 1,
      hauteur: grande ? 2 : 1,
      titre: titreDuProchain(ligne),
      etat: phraseSortie(sortie.date, sortie.jours).replace(/^s/, 'S'),
      detail: ligne.elements[0].state === 'WANTED' ? 'Il est dans tes envies.' : 'Il suit ta collection.',
      lien: `/entity/${ligne.entityId}`,
      images: [
        {
          cle: ligne.elements[0].key,
          src: couverture(ligne),
          titre: ligne.title,
          etat: 'aVenir',
          chiffre: grande ? null : sortie.jours !== null ? chiffreJours(sortie.jours) : dateCourte(sortie.date),
        },
      ],
      legende: grande
        ? { grand: grandDuProchain(ligne), petit: sortie.jours !== null ? libelleJour(sortie.date) : phraseSortie(sortie.date, null).replace(/^sort /, '') }
        : null,
    })
  })

  const tuilesIdee = ideesNeuves.map((idee, i) => {
    const grande = i === 0 && ideesNeuves.length >= 2
    return tuile({
      // No spaces: the key also names the id of the back (`aria-controls`).
      cle: `idee-${normaliser(idee.title).replaceAll(' ', '-')}`,
      genre: 'IDEE',
      largeur: grande ? 2 : 1,
      hauteur: grande ? 2 : 1,
      titre: idee.title,
      etat: 'Idée d’une IA',
      detail: idee.why || null,
      lien: `/add?q=${encodeURIComponent(idee.title)}`,
      images: [{ cle: 'idee', src: idee.imageUrl, titre: idee.title, etat: 'idee', chiffre: null }],
      action: idee.entityTypeId ? { type: 'envie', idee, libelle: 'Ajouter à mes envies' } : null,
      legende: grande ? { grand: 'Une idée', petit: 'choisie par une IA' } : null,
    })
  })

  // The large ones, in turn: what waits, the next release, an idea, then the rest of what waits.
  grandes.push(...attendues.slice(0, 1))
  grandes.push(...tuilesSortie.filter((t) => t.largeur === 2))
  grandes.push(...tuilesIdee.filter((t) => t.largeur === 2))
  grandes.push(...attendues.slice(1))

  const dejaGrand = new Set(attend.slice(0, MAX.ATTEND).map((l) => l.entityId))
  const possedes = oeuvres
    .filter((o) => o.ownedCount > 0 && !dejaGrand.has(o.entityId))
    .sort((a, b) => (b.lastMovedAt ?? '').localeCompare(a.lastMovedAt ?? '') || a.title.localeCompare(b.title, 'fr'))
    .slice(0, MAX.POSSEDE)
    .map((o) => {
      const suite = suiteDe.get(o.entityId)
      const recent = o.lastMovedAt && joursDepuis(o.lastMovedAt, now) <= ARRIVEE_JOURS
      return tuile({
        cle: `possede-${o.entityId}`,
        genre: 'POSSEDE',
        titre: o.title,
        etat: recent
          ? `Arrivé ${quandArrive(o.lastMovedAt!, now)}`
          : o.totalCount
            ? `${o.ownedCount} sur ${o.totalCount} chez toi`
            : 'Chez toi',
        // The next one, not the gap (A-19).
        detail: suite ? `Le prochain : ${suite.elements[0].label.toLocaleLowerCase('fr')}.` : null,
        lien: `/entity/${o.entityId}`,
        images: [{ cle: o.entityId, src: o.coverImageUrl, titre: o.title, etat: 'possede', chiffre: null }],
        action: suite ? { type: 'jeLAi', ligne: suite, libelle: libelleJeLAi(suite) } : null,
      })
    })

  const envies = groupes.envies.map((ligne) =>
    tuile({
      cle: `envie-${ligne.entityId}-${ligne.elements[0].key}`,
      genre: 'ENVIE',
      titre: titreLigne(ligne),
      etat: 'Dans tes envies',
      lien: `/entity/${ligne.entityId}`,
      images: [{ cle: ligne.elements[0].key, src: couverture(ligne), titre: ligne.title, etat: 'aAcheter', chiffre: null }],
      action: { type: 'jeLAi', ligne, libelle: libelleJeLAi(ligne) },
    }),
  )

  const attente =
    ideesEnCours && ideesNeuves.length === 0
      ? Array.from({ length: MAX.ATTENTE }, (_, i) =>
          tuile({ cle: `attente-${i}`, genre: 'ATTENTE', titre: 'Une idée arrive', etat: 'Une IA cherche des idées dans le catalogue', lien: '' }),
        )
      : []

  const petites = entrelacer(possedes, [
    envies,
    tuilesSortie.filter((t) => t.largeur === 1),
    [...attente, ...tuilesIdee.filter((t) => t.largeur === 1)],
  ])
  const tuiles = placer(grandes, petites)
  if (tuiles.length > 0) {
    tuiles.push(tuile({ cle: 'ajouter', genre: 'AJOUTER', titre: 'Ajouter une œuvre', etat: 'Chercher ou ajouter', lien: '/add' }))
  }

  return { tuiles, ...affiche({ attend, sorties, aContinuer, mois, resume, types, oeuvres }) }
}

/** The left column: the one thing to know, then a few lines, each only when its figure exists. */
function affiche({
  attend,
  sorties,
  aContinuer,
  mois,
  resume,
  types,
  oeuvres,
}: {
  attend: ToBuyLineDto[]
  sorties: { ligne: ToBuyLineDto; sortie: { jours: number | null; date: string } }[]
  aContinuer: ToBuyLineDto[]
  mois: MonthSpendingDto | null
  resume: CollectionSummaryDto | null
  types: { id: string; label: string }[]
  oeuvres: WorkProgressDto[]
}): { aplat: Aplat | null; lignes: LigneAffiche[] } {
  const prochaine = sorties[0]
  const totalObjets = resume?.totalObjects ?? 0
  const possedees = oeuvres.filter((o) => o.ownedCount > 0).length

  let aplat: Aplat | null = null
  let sujet: 'attend' | 'sortie' | 'continuer' | 'collection' | null = null
  if (attend.length > 0) {
    const n = attend.length
    const noms = attend.slice(0, 2).map(nomCourt)
    const liste = n > 2 ? `${noms.join(', ')} et ${n - 2} ${pluriel(n - 2, 'autre', 'autres')}` : enumerer(noms)
    aplat = {
      etiquette: 'En boutique',
      grand: String(n),
      petit: pluriel(n, 'sortie t’attend.', 'sorties t’attendent.'),
      detail: `${liste} ${n > 1 ? 'sont' : 'est'} en boutique.`,
      lien: '/to-buy',
    }
    sujet = 'attend'
  } else if (prochaine && prochaine.sortie.jours !== null) {
    const jours = prochaine.sortie.jours
    aplat = {
      etiquette: 'Prochaine sortie',
      grand: chiffreJours(jours),
      petit: jours === 0 ? `${nomCourt(prochaine.ligne)} sort aujourd’hui.` : `avant ${nomCourt(prochaine.ligne)}.`,
      detail: libelleJour(prochaine.sortie.date).replace(/^./, (c) => c.toUpperCase()) + '.',
      lien: '/releases',
    }
    sujet = 'sortie'
  } else if (aContinuer.length > 0) {
    aplat = {
      etiquette: 'À continuer',
      grand: String(aContinuer.length),
      petit: pluriel(aContinuer.length, 'série à continuer.', 'séries à continuer.'),
      detail: 'Un tome à la fois.',
      lien: '/to-buy',
    }
    sujet = 'continuer'
  } else if (possedees > 0) {
    const n = totalObjets || possedees
    aplat = { etiquette: 'Chez toi', grand: String(n), petit: pluriel(n, 'objet chez toi.', 'objets chez toi.'), detail: null, lien: '/collection' }
    sujet = 'collection'
  }

  const lignes: LigneAffiche[] = []
  if (prochaine && sujet !== 'sortie') {
    lignes.push({
      grand: dateCourte(prochaine.sortie.date),
      titre: nomCourt(prochaine.ligne),
      detail: phraseSortie(prochaine.sortie.date, prochaine.sortie.jours),
      lien: '/releases',
    })
  }
  if (mois && (mois.monthlyBudget != null || mois.spent > 0)) {
    const [annee, m] = mois.month.split('-').map(Number)
    const nomMois = new Intl.DateTimeFormat('fr-FR', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(annee, m - 1, 1)))
    // A sum with purchases of unknown price is an estimate (A-28).
    const environ = mois.unpricedCount > 0 ? '≈ ' : ''
    if (mois.monthlyBudget != null) {
      const ecart = mois.monthlyBudget - mois.spent
      lignes.push({
        grand: `${environ}${formaterEuros(Math.abs(ecart))}`,
        titre: ecart >= 0 ? 'sur ton enveloppe' : 'au-dessus de ton enveloppe',
        detail: `de ${nomMois}, ${formaterEuros(mois.monthlyBudget)} au départ`,
        lien: '/to-buy',
      })
    } else {
      lignes.push({ grand: `${environ}${formaterEuros(mois.spent)}`, titre: `dépensés en ${nomMois}`, detail: null, lien: '/to-buy' })
    }
  }
  if (aContinuer.length > 0 && sujet !== 'continuer') {
    lignes.push({
      grand: String(aContinuer.length),
      titre: pluriel(aContinuer.length, 'série à continuer', 'séries à continuer'),
      detail: 'un tome à la fois',
      lien: '/to-buy',
    })
  }
  if (totalObjets > 0 && sujet !== 'collection') {
    const libelle = new Map(types.map((t) => [t.id, t.label]))
    const parType = [...(resume?.byType ?? [])]
      .filter((t) => t.count > 0 && libelle.has(t.entityTypeId))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3)
      .map((t) => `${t.count} ${typeAuPluriel(libelle.get(t.entityTypeId)!, t.count)}`)
    lignes.push({
      grand: String(totalObjets),
      titre: pluriel(totalObjets, 'objet chez toi', 'objets chez toi'),
      detail: parType.length > 0 ? parType.join(', ') : null,
      lien: '/collection',
    })
  }
  return { aplat, lignes }
}
