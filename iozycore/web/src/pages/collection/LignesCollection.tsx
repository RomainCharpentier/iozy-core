import { useMemo, type MouseEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { listAllExperiences } from '@/common/api/experiences'
import { listWorks } from '@/common/api/works'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { Jaquette } from '@/common/components/Jaquette'
import { Squelette } from '@/common/components/Squelette'
import { coverImageUrlFrom } from '@/common/lib/coverImage'
import { creatorFrom } from '@/common/lib/creatorInfo'
import { ratingsOf } from '@/common/lib/experiences'
import { formaterDateCourte } from '@/common/lib/formats'
import { joueurs } from '@/common/lib/players'
import { usePreferencesCollection } from '@/common/lib/preferencesCollection'
import { queryKeys } from '@/common/lib/queryKeys'
import { gradientFor } from '@/common/theme/gradient'
import type { EntityResponse, WorkProgressDto } from '@/common/types/api'
import type { ObjetSalle } from './SalleCollection'
import { editionRepresentative } from './shelfTiles'
import type { useDonneesCollection } from './useDonneesCollection'

interface Ligne {
  id: string
  titre: string
  jaquette: string | null
  sousTitre: string
  possedes: number
  total: number | null
  etat: string
  detail: string
  note: number | null
  /** The day the first copy came in, "" when there is none. */
  entree: string
}

type Cle = 'titre' | 'chez' | 'etat' | 'rang' | 'entree'

const parTitre = (a: Ligne, b: Ligne) => a.titre.localeCompare(b.titre, 'fr', { numeric: true })
const manque = (l: Ligne) => (l.total === null ? 0 : Math.max(0, l.total - l.possedes))
/** What is still collected comes first, the closest to complete on top. */
const ordreEtat = (l: Ligne) => (l.etat === 'À compléter' ? manque(l) : Number.MAX_SAFE_INTEGER)

/** `vide`: a line with nothing in the column stays at the end, whatever the direction. */
const COLONNES: Record<
  Cle,
  { libelle: string; compare: (a: Ligne, b: Ligne) => number; vide: (l: Ligne) => boolean; descendant?: boolean }
> = {
  titre: { libelle: 'Titre', compare: parTitre, vide: () => false },
  chez: { libelle: 'Chez toi', compare: (a, b) => b.possedes - a.possedes, vide: (l) => l.possedes === 0, descendant: true },
  etat: {
    libelle: 'État',
    compare: (a, b) => ordreEtat(a) - ordreEtat(b) || a.etat.localeCompare(b.etat, 'fr'),
    vide: (l) => l.etat === '',
  },
  // The remembered sort keeps the key it had when this column held a letter.
  rang: { libelle: 'Note', compare: (a, b) => (b.note ?? 0) - (a.note ?? 0), vide: (l) => l.note === null, descendant: true },
  entree: { libelle: 'Entré le', compare: (a, b) => b.entree.localeCompare(a.entree), vide: (l) => l.entree === '', descendant: true },
}

/** "-rang" is the column Note, reversed. Anything unknown reads as the title. */
function lireTri(valeur: string): { cle: Cle; inverse: boolean } {
  const inverse = valeur.startsWith('-')
  const cle = inverse ? valeur.slice(1) : valeur
  return Object.hasOwn(COLONNES, cle) ? { cle: cle as Cle, inverse } : { cle: 'titre', inverse: false }
}

/** One number only says itself: a game that is here has its check mark, not "1/1 · Complet". */
function etatDe(progres: WorkProgressDto | undefined): string {
  if (!progres || progres.ownedCount === 0 || progres.totalCount === null || progres.totalCount === 1) return ''
  if (progres.ownedCount >= progres.totalCount) return 'Complet'
  if (progres.collectorStatus === 'PAUSED') return 'En pause'
  if (progres.collectorStatus === 'DROPPED') return 'Telle quelle'
  return progres.missingCount > 0 ? 'À compléter' : 'Complet'
}

// Narrow (a phone): the cover, the title, the count, the rating. Wide: every column.
const GRILLE =
  'grid grid-cols-[34px_minmax(0,1fr)_76px_44px] items-center gap-x-3 @2xl:grid-cols-[34px_minmax(0,1fr)_88px_104px_116px_52px_108px]'
const LARGE = 'hidden @2xl:block'

/**
 * The collection as a table (A-26): one work per line, sorted by the column
 * chosen. The sort is a habit, remembered like the view.
 *
 * `oeuvres`: the works the filters of the page keep. One only followed is in no
 * progress list of the server: its line has no count.
 */
export function LignesCollection({
  oeuvres,
  donnees,
  objetDe,
  onOuvrir,
}: {
  oeuvres: EntityResponse[]
  donnees: Pick<ReturnType<typeof useDonneesCollection>, 'entityTypes' | 'ownerships' | 'progression' | 'oeuvresSuivies'>
  objetDe: (entity: EntityResponse) => ObjetSalle
  onOuvrir: (entityId: string, jaquette: HTMLElement | null) => void
}) {
  const { entityTypes, ownerships, progression, oeuvresSuivies } = donnees
  const preferences = usePreferencesCollection()
  const { cle, inverse } = lireTri(preferences.tri)
  const progres = useQuery({ queryKey: queryKeys.works.list, queryFn: listWorks })
  const experiences = useQuery({ queryKey: queryKeys.allExperiences, queryFn: listAllExperiences })
  const notes = useMemo(() => ratingsOf(experiences.data ?? []), [experiences.data])

  const entrees = useMemo(() => {
    const parOeuvre = new Map<string, string>()
    for (const o of ownerships) {
      if (o.status !== 'OWNED') continue
      const connue = parOeuvre.get(o.entityId)
      if (!connue || o.acquiredAt < connue) parOeuvre.set(o.entityId, o.acquiredAt)
    }
    return parOeuvre
  }, [ownerships])

  if (progres.isPending || experiences.isPending) return <Squelette lignes={8} />
  if (progres.isError) return <ErrorBanner message={progres.error.message} />

  const parOeuvre = new Map(progres.data.map((o) => [o.entityId, o]))
  const nomDuType = new Map(entityTypes.map((t) => [t.id, t.label]))
  const lignes = oeuvres.map((e): Ligne => {
    const p = parOeuvre.get(e.id)
    const { consoles, editeur } = objetDe(e)
    const edition = editionRepresentative(e, progression)?.editionName ?? ''
    const places = joueurs(e.attributes)
    return {
      id: e.id,
      titre: e.title,
      jaquette: coverImageUrlFrom(e.attributes),
      // With one category, its name would say the same thing on every line.
      sousTitre: [nomDuType.size > 1 ? nomDuType.get(e.entityTypeId) : null, creatorFrom(e.attributes)]
        .filter(Boolean)
        .join(' · '),
      possedes: p?.ownedCount ?? 0,
      total: p?.totalCount ?? null,
      etat: etatDe(p),
      detail:
        consoles.join(', ') ||
        (places ? `${places} joueur${places === '1' ? '' : 's'}` : [editeur, edition === editeur ? null : edition].filter(Boolean).join(' · ')),
      note: notes.get(e.id) ?? null,
      entree: entrees.get(e.id) ?? '',
    }
  })
  const { compare, vide } = COLONNES[cle]
  lignes.sort(
    (a, b) => Number(vide(a)) - Number(vide(b)) || (inverse ? -compare(a, b) : compare(a, b)) || parTitre(a, b),
  )

  const trier = (colonne: Cle) => preferences.definir({ tri: colonne === cle && !inverse ? `-${colonne}` : colonne })

  const enTete = (colonne: Cle, classe = '') => {
    const { libelle, descendant = false } = COLONNES[colonne]
    const actif = colonne === cle
    const Fleche = inverse ? ArrowUp : ArrowDown
    return (
      <div
        role="columnheader"
        aria-sort={actif ? (descendant === inverse ? 'ascending' : 'descending') : 'none'}
        className={classe}
      >
        <button
          type="button"
          onClick={() => trier(colonne)}
          className={`surtitre inline-flex min-h-11 items-center gap-1 whitespace-nowrap ${actif ? 'text-textPrimary' : 'text-textDim hover:text-textPrimary'}`}
        >
          {libelle}
          {actif && <Fleche size={12} aria-hidden="true" />}
        </button>
      </div>
    )
  }

  const ouvrir = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    // A new tab stays the browser's business.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    onOuvrir(id, event.currentTarget.closest('[data-oeuvre]')?.querySelector<HTMLElement>('[data-face]') ?? null)
  }

  return (
    <div className="@container">
      {experiences.isError && <ErrorBanner message={experiences.error.message} />}
      <div role="table" aria-label="Ma collection">
        <div role="row" className={`${GRILLE} border-b border-lineStrong`}>
          <div role="columnheader">
            <span className="sr-only">Jaquette</span>
          </div>
          {enTete('titre')}
          {enTete('chez', 'text-right')}
          {enTete('etat', `${LARGE} pl-3`)}
          <div role="columnheader" className={`surtitre text-textDim ${LARGE}`}>
            Détail
          </div>
          {enTete('rang', 'text-center')}
          {enTete('entree', `${LARGE} text-right`)}
        </div>
        {lignes.map((l) => (
          <div
            key={l.id}
            role="row"
            data-oeuvre={l.id}
            className={`${GRILLE} relative min-h-[60px] border-b border-ligneVerre py-1 text-secondaire text-textPrimary hover:bg-rowHover`}
          >
            <div role="cell">
              <span data-face="" className="block h-[50px] w-[34px] overflow-hidden rounded-[2px]" style={{ background: gradientFor(l.titre) }}>
                <Jaquette src={l.jaquette} className="h-full w-full object-cover" repli={null} />
              </span>
            </div>
            <div role="cell" className="min-w-0">
              {/* The link covers the whole line. */}
              <Link
                to={`/entity/${l.id}`}
                onClick={(event) => ouvrir(event, l.id)}
                className="line-clamp-2 text-corps leading-tight font-semibold after:absolute after:inset-0"
              >
                {l.titre}
              </Link>
              {l.sousTitre && <span className="block truncate text-xs text-textDim">{l.sousTitre}</span>}
            </div>
            <div role="cell" className="text-right whitespace-nowrap tabular-nums">
              {l.possedes === 0 ? (
                <span className="text-textDim">{oeuvresSuivies.has(l.id) && !parOeuvre.has(l.id) ? 'suivie' : 'envie'}</span>
              ) : l.total === 1 ? (
                <Check size={16} role="img" aria-label="Possédé" className="ml-auto" />
              ) : (
                <>
                  <b className="font-semibold">{l.possedes}</b>
                  {l.total !== null && <span className="text-textDim">/{l.total}</span>}
                </>
              )}
            </div>
            <div role="cell" className={`truncate pl-3 ${LARGE}`}>
              {l.etat}
            </div>
            <div role="cell" title={l.detail} className={`truncate text-textDim ${LARGE}`}>
              {l.detail}
            </div>
            <div role="cell" className="text-center text-corps font-semibold tabular-nums">
              {l.note}
            </div>
            <div role="cell" className={`text-right whitespace-nowrap text-textDim tabular-nums ${LARGE}`}>
              {l.entree && formaterDateCourte(l.entree)}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
