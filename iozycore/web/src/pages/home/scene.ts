import { comparableText } from '@/common/lib/comparableText'
import { doneFirst } from '@/common/lib/experiences'
import { grouperLignes, raisonDeLaLigne } from '@/common/lib/groupesAAcheter'
import { titreLigne } from '@/common/lib/libellesAchat'
import { isoLocal } from '@/common/lib/releaseDate'
import type { EntityTypeDto, ExperienceResponse, PocketWorkDto, ToBuyLineDto, WorkProgressDto } from '@/common/types/api'

/**
 * The home page, "la scène" (lot 258, maquette v9 of the board): one thing at
 * a time, in full frame, with the one gesture that goes with it; under it
 * what to take next, ideas, and the collection, the last arrived first.
 *
 * <h2>One interface for every collection</h2>
 * Nothing here knows a manga from a board game. A scene comes from what the
 * TYPE allows (its experience types) and from what the work has (numbered
 * elements, a next element to buy):
 * - EN_COURS: the last experience of an owned work is IN_PROGRESS.
 * - ARRIVEE: an owned work moved in the last 30 days.
 * - A_RESSORTIR: a type without IN_PROGRESS (a game one plays again): an
 *   owned work last lived more than six months ago, or never.
 * - A_CONTINUER: nothing above; a work with a next element to buy.
 * - DERNIER: still nothing; the last owned work that moved, so the page never opens on a hole.
 * Each band hides when it is empty, so a board-game-only account has no
 * volumes and no releases, and a manga-only account no "à ressortir".
 */

export type GenreScene = 'EN_COURS' | 'ARRIVEE' | 'A_RESSORTIR' | 'A_CONTINUER' | 'DERNIER'

export interface Idee {
  title: string
  imageUrl: string | null
  entityTypeId: string | null
  why: string
}

export type ActionScene =
  | { type: 'jeLAi'; ligne: ToBuyLineDto; libelle: string }
  | { type: 'vecu'; entityId: string; experienceType: string; libelle: string }

/** What one has of the work: the numbered elements and the empty place of the next, or what one lived. */
export type ChezToi =
  | { type: 'elements'; titre: string; numeros: number[]; prochain: number | null }
  | { type: 'faits'; faits: { grand: string; petit: string }[] }

export interface Scene {
  cle: string
  genre: GenreScene
  entityId: string
  entityTypeId: string
  titre: string
  couverture: string | null
  /** "En cours", "Arrivé hier", "À ressortir". */
  etiquette: string
  phrase: string
  /** The short line of the scene in the queue. */
  resume: string
  action: ActionScene | null
  chezToi: ChezToi | null
}

export interface Objet {
  cle: string
  titre: string
  sousTitre: string
  couverture: string | null
  /** The cover of the work, when the one of the volume does not load. */
  secours?: string | null
  entityTypeId: string | null
  lien: string
}

export interface Accueil {
  scenes: Scene[]
  aPrendre: Objet[]
  idees: Objet[]
  collection: Objet[]
  /** Owned works: zero is a new account. */
  possedees: number
}

export interface EntreesAccueil {
  oeuvres: WorkProgressDto[]
  /** null: not read (yet), so nothing is said of what was never lived. */
  experiences: ExperienceResponse[] | null
  aAcheter: ToBuyLineDto[]
  poche: PocketWorkDto[]
  idees: Idee[]
  types: EntityTypeDto[]
  now: Date
}

const JOUR_MS = 24 * 60 * 60 * 1000
export const ARRIVEE_JOURS = 30
export const SOMMEIL_JOURS = 183
const MAX_SCENES = 5
const MAX_BANDE = 8
/** The types of experience that are not "done": the rest say one lived the work. */
const PAS_FAIT = new Set(['IN_PROGRESS', 'ABANDONED'])
const PARTICIPE: Record<string, string> = { READ: 'lu', FINISHED: 'fini', PLAYED: 'joué', WATCHED: 'vu', LISTENED: 'écouté' }

/** Whole calendar days since a day or an instant: 0 is today. */
function joursDepuis(quand: string, now: Date): number {
  const d = new Date(quand.length === 10 ? `${quand}T00:00:00` : quand)
  const jour = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const aujourdhui = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((aujourdhui.getTime() - jour.getTime()) / JOUR_MS)
}

/** "aujourd’hui", "hier", "le 8 novembre". */
function quandArrive(quand: string, now: Date): string {
  const jours = joursDepuis(quand, now)
  if (jours <= 0) return 'aujourd’hui'
  if (jours === 1) return 'hier'
  return `le ${new Date(quand).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`
}

/** "3 semaines", "16 mois", "2 ans". */
function duree(jours: number): string {
  if (jours < 45) return `${Math.max(1, Math.round(jours / 7))} semaine${jours >= 11 ? 's' : ''}`
  const mois = Math.round(jours / 30.4)
  if (mois < 24) return `${mois} mois`
  return `${Math.floor(mois / 12)} ans`
}

/** The experience type that says "done" for a type: READ, FINISHED, PLAYED… */
function typeFait(type: EntityTypeDto | undefined): string | null {
  return doneFirst(type?.allowedExperienceTypes ?? []).find((t) => !PAS_FAIT.has(t)) ?? null
}

function participe(experienceType: string): string {
  return PARTICIPE[experienceType] ?? 'vécu'
}

/** "J’ai le tome 6", or "Je l’ai" when the element is not a numbered volume. */
function libelleJeLAi(ligne: ToBuyLineDto): string {
  const premier = ligne.elements[0]
  return premier && /^Tome \d+$/.test(premier.label) && premier.number != null ? `J’ai le tome ${premier.number}` : 'Je l’ai'
}

/** "Tu en as 5 sur 43.", "Tu en as 12." or nothing for a work owned as one piece. */
function combien(o: WorkProgressDto): string {
  if (o.totalCount && o.totalCount > 1) return `Tu en as ${o.ownedCount} sur ${o.totalCount}.`
  if (o.ownedCount > 1) return `Tu en as ${o.ownedCount}.`
  return ''
}

/** At most ten numbers around the next one: a gap stands between its neighbours, not after the last. */
export function stripAround(owned: number[], next: number | null): { before: number; shown: number[]; after: number } {
  const MAX = 10
  const all = [...owned, ...(next != null ? [next] : [])].sort((a, b) => a - b)
  const last = Math.max(all.length - MAX, 0)
  const start = next == null ? last : Math.min(Math.max(all.indexOf(next) - 4, 0), last)
  const shown = all.slice(start, start + MAX)
  return { before: start, shown, after: all.length - start - shown.length }
}

/** "Le prochain : tome 6." */
function prochainDe(ligne: ToBuyLineDto | undefined): string {
  const e = ligne?.elements[0]
  return e ? `Le prochain : ${e.label.toLocaleLowerCase('fr')}.` : ''
}

function phrase(...morceaux: string[]): string {
  return morceaux.filter(Boolean).join(' ')
}

/**
 * The home page from what the server knows. A pure function: the same data
 * and the same day give the same page.
 */
export function composerAccueil(entrees: EntreesAccueil): Accueil {
  const { oeuvres, experiences, aAcheter, poche, idees, types, now } = entrees
  const typeDe = new Map(types.map((t) => [t.id, t]))
  const possedees = oeuvres.filter((o) => o.ownedCount > 0)
  const vivantes = aAcheter.filter((l) => l.collectorStatus !== 'DROPPED' && l.elements.length > 0)
  // One line per announced volume, the soonest first, and one for what is already out: that one comes first.
  const suiteDe = new Map<string, ToBuyLineDto>()
  for (const l of vivantes) {
    // A missing volume that is also wished comes as a WISH; a wish for the work itself is no "next".
    const wishedVolume = l.kind === 'WISH' && l.collectorStatus === 'ONGOING' && l.elements[0].number != null
    if (l.kind === 'COMPLETE' || wishedVolume || (l.kind === 'UPCOMING' && !suiteDe.has(l.entityId))) suiteDe.set(l.entityId, l)
  }
  const pocheDe = new Map(poche.map((p) => [p.entityId, p]))

  // The experiences of each work, the last one first.
  const vecues = new Map<string, ExperienceResponse[]>()
  // A day has no hour: started and finished the same day is finished.
  const enCoursApres = (e: ExperienceResponse) => (e.experienceType === 'IN_PROGRESS' ? 1 : 0)
  for (const e of [...(experiences ?? [])].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt) || enCoursApres(a) - enCoursApres(b))) {
    vecues.set(e.entityId, [...(vecues.get(e.entityId) ?? []), e])
  }

  function chezToi(o: WorkProgressDto): ChezToi | null {
    const numeros = pocheDe.get(o.entityId)?.ownedNumbers ?? []
    if (numeros.length > 0) {
      const total = o.totalCount ? ` sur ${o.totalCount}` : ''
      return {
        type: 'elements',
        titre: `Chez toi : ${numeros.length}${total}`,
        numeros,
        prochain: suiteDe.get(o.entityId)?.elements[0]?.number ?? null,
      }
    }
    const faites = (vecues.get(o.entityId) ?? []).filter((e) => !PAS_FAIT.has(e.experienceType))
    const note = faites.find((e) => e.rating != null)?.rating
    const faits: { grand: string; petit: string }[] = []
    if (note != null) faits.push({ grand: `${note} sur 10`, petit: 'ta note' })
    if (faites.length > 0) {
      faits.push({ grand: String(faites.length), petit: `fois ${participe(faites[0].experienceType)}` })
      faits.push({
        grand: new Date(`${faites[0].occurredAt}T00:00:00`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }),
        petit: 'la dernière fois',
      })
    }
    return faits.length > 0 ? { type: 'faits', faits } : null
  }

  function action(o: WorkProgressDto, fait: string | null): ActionScene | null {
    const suite = suiteDe.get(o.entityId)
    if (suite) return { type: 'jeLAi', ligne: suite, libelle: libelleJeLAi(suite) }
    if (fait) return { type: 'vecu', entityId: o.entityId, experienceType: fait, libelle: `Je l’ai ${participe(fait)}` }
    return null
  }

  function scene(o: WorkProgressDto, genre: GenreScene, etiquette: string, texte: string, resume: string, act: ActionScene | null): Scene {
    return {
      cle: `${genre}-${o.entityId}`,
      genre,
      entityId: o.entityId,
      entityTypeId: o.entityTypeId,
      titre: o.title,
      couverture: o.coverImageUrl,
      etiquette,
      phrase: texte,
      resume,
      action: act,
      chezToi: chezToi(o),
    }
  }

  const scenes: Scene[] = []
  const prises = new Set<string>()
  const ajouter = (s: Scene) => {
    if (scenes.length < MAX_SCENES && !prises.has(s.entityId)) {
      scenes.push(s)
      prises.add(s.entityId)
    }
  }

  // 1. What one is in the middle of, the most recent first.
  possedees
    .map((o) => ({ o, derniere: vecues.get(o.entityId)?.[0] }))
    .filter((x) => x.derniere?.experienceType === 'IN_PROGRESS')
    .sort((a, b) => b.derniere!.occurredAt.localeCompare(a.derniere!.occurredAt))
    .forEach(({ o, derniere }) => {
      const fait = typeFait(typeDe.get(o.entityTypeId))
      const depuis = new Date(`${derniere!.occurredAt}T00:00:00`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
      const suite = suiteDe.get(o.entityId)
      ajouter(
        scene(o, 'EN_COURS', 'En cours', phrase(`Commencé en ${depuis}.`, combien(o), prochainDe(suite)), suite ? prochainDe(suite) : `En cours depuis ${depuis}`, action(o, fait)),
      )
    })

  // 2. What arrived lately.
  const arrivees = possedees
    .filter((o) => o.lastMovedAt && joursDepuis(o.lastMovedAt, now) <= ARRIVEE_JOURS)
    .sort((a, b) => b.lastMovedAt!.localeCompare(a.lastMovedAt!))
  arrivees.forEach((o) => {
    const quand = quandArrive(o.lastMovedAt!, now)
    const fait = typeFait(typeDe.get(o.entityTypeId))
    const jamais = experiences && !vecues.get(o.entityId)?.length && fait ? `Pas encore ${participe(fait)}.` : ''
    ajouter(scene(o, 'ARRIVEE', `Arrivé ${quand}`, phrase(combien(o), jamais, prochainDe(suiteDe.get(o.entityId))), `Arrivé ${quand}`, action(o, fait)))
  })

  // 3. Games one plays again, asleep for a while; the best liked first.
  possedees
    .filter((o) => {
      const type = typeDe.get(o.entityTypeId)
      return experiences && type && !type.allowedExperienceTypes.includes('IN_PROGRESS') && typeFait(type)
    })
    .map((o) => {
      const faites = (vecues.get(o.entityId) ?? []).filter((e) => !PAS_FAIT.has(e.experienceType))
      return { o, derniere: faites[0], note: faites.find((e) => e.rating != null)?.rating ?? -1 }
    })
    .filter((x) => !x.derniere || joursDepuis(x.derniere.occurredAt, now) >= SOMMEIL_JOURS)
    .sort((a, b) => b.note - a.note || a.o.title.localeCompare(b.o.title, 'fr'))
    .forEach(({ o, derniere }) => {
      const fait = typeFait(typeDe.get(o.entityTypeId))!
      const p = participe(fait)
      const resume = derniere ? `Pas ${p} depuis ${duree(joursDepuis(derniere.occurredAt, now))}` : `Jamais ${p}`
      ajouter(scene(o, 'A_RESSORTIR', 'À ressortir', `${resume}.`, resume, { type: 'vecu', entityId: o.entityId, experienceType: fait, libelle: `J’ai ${p}` }))
    })

  // 4. Nothing to resume: what is left to continue, then the last work that moved.
  if (scenes.length === 0) {
    possedees
      .filter((o) => suiteDe.has(o.entityId))
      .sort((a, b) => (b.lastMovedAt ?? '').localeCompare(a.lastMovedAt ?? ''))
      .forEach((o) => {
        const suite = suiteDe.get(o.entityId)
        ajouter(scene(o, 'A_CONTINUER', 'À continuer', phrase(combien(o), prochainDe(suite)), prochainDe(suite), action(o, null)))
      })
  }

  const parMouvement = [...possedees].sort(
    (a, b) => (b.lastMovedAt ?? '').localeCompare(a.lastMovedAt ?? '') || a.title.localeCompare(b.title, 'fr'),
  )
  if (scenes.length === 0 && parMouvement[0]) {
    const o = parMouvement[0]
    ajouter(scene(o, 'DERNIER', 'Chez toi', combien(o), 'Le dernier arrivé', action(o, typeFait(typeDe.get(o.entityTypeId)))))
  }
  const objet = (o: WorkProgressDto): Objet => ({
    cle: o.entityId,
    titre: o.title,
    sousTitre: o.lastMovedAt ? `Arrivé ${quandArrive(o.lastMovedAt, now)}` : '',
    couverture: o.coverImageUrl,
    entityTypeId: o.entityTypeId,
    lien: `/entity/${o.entityId}`,
  })

  const groupes = grouperLignes(vivantes, isoLocal(now))
  const aPrendre = [...groupes.sortis, ...groupes.suite, ...groupes.envies].slice(0, MAX_BANDE).map((ligne) => {
    const groupe = groupes.sortis.includes(ligne) ? 'sortis' : groupes.envies.includes(ligne) ? 'envies' : 'suite'
    return {
      cle: `${ligne.entityId}-${ligne.kind}-${ligne.elements[0].key}`,
      titre: titreLigne({ ...ligne, elements: ligne.elements.slice(0, 1) }),
      sousTitre: groupe === 'envies' ? 'Ton envie' : raisonDeLaLigne(ligne, groupe, isoLocal(now)),
      couverture: ligne.elements[0]?.coverImageUrl ?? ligne.coverImageUrl,
      secours: ligne.coverImageUrl,
      entityTypeId: ligne.entityTypeId,
      lien: `/entity/${ligne.entityId}`,
    }
  })

  // An idea the collector has since wished or bought is no longer an idea; one without a cover leaves a hole.
  const connus = new Set(oeuvres.map((o) => comparableText(o.title)))
  const ideesNeuves = idees
    .filter((i) => i.imageUrl && !connus.has(comparableText(i.title)))
    .slice(0, MAX_BANDE)
    .map((i) => ({
      cle: `idee-${comparableText(i.title)}`,
      titre: i.title,
      sousTitre: i.why,
      couverture: i.imageUrl,
      entityTypeId: i.entityTypeId,
      lien: `/add?q=${encodeURIComponent(i.title)}`,
    }))

  return {
    scenes,
    aPrendre,
    idees: ideesNeuves,
    collection: parMouvement.slice(0, MAX_BANDE).map(objet),
    possedees: possedees.length,
  }
}
