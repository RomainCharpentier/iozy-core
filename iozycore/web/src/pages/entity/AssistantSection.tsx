import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { getCompleteness } from '@/common/api/purchaseAnalysis'
import { queryKeys } from '@/common/lib/queryKeys'
import type { EditionProgressDto } from '@/common/types/api'
import type { PriceBasis } from '@/common/types/purchaseAnalysis'
import { libelleBaseLong } from '@/common/lib/basePrix'
import { formaterEuros } from '@/common/lib/formats'

/**
 * The assistant's answers: FIXED questions, whose answer is
 * COMPUTED from the data already loaded by the page - never free
 * input, never a call to a language model, never an answer written
 * in advance (source comment of mockup V1.2: "Assistant: contextual,
 * not a chatbot").
 *
 * The owner's own question is "what am I missing". The reading question
 * ("Où en suis-je ?") was removed on 2026-12-10: the app does not track
 * readings. Completeness goes through the SAME cache key as the page and
 * "Mes tomes" (React Query shares the request).
 */
export type QuestionAssistant = 'missing' | QuestionCatalogue

/**
 * The questions a VISITOR can ask: about the work, never about a collection.
 * "Que me manque-t-il ?" needs someone who owns; a visit session has no
 * owner, so that answer would be about nobody.
 */
export type QuestionCatalogue = 'volumes' | 'status' | 'editions' | 'author'


/** The answer, placed just under the section bar. Separate from the buttons
 *  above because it does not fit in a sticky bar: it takes
 *  several lines, and a bar that grows while sticky would push away the
 *  content being read. */
export function ReponseAssistant({
  entityId,
  entityTitle,
  activeGroup,
  missingKnownVolumes,
}: {
  entityId: string
  entityTitle: string
  /** null when no edition is displayed (type without volumes, series without
   *  any volume): "what am I missing" then has nothing to count on. */
  activeGroup: EditionProgressDto | null
  /** The volumes the grid shows as missing - THE SAME list, computed once by
   *  the page from its tiles. When the total of the edition is unknown, it is
   *  all the help can honestly say, and it must not contradict the grid. */
  missingKnownVolumes: number[]
}) {
  const navigate = useNavigate()
  // Owned and cataloged counts come from the server with the group (see
  // GET /insights/progress/{entityId}): this section used to recount them from
  // the Ownership records, with its own idea of what belongs to the edition.
  const owned = activeGroup?.ownedVolumeNumbers ?? []
  const editionName = activeGroup?.editionName ?? ''

  // Completeness stays, and it is ITS question: what is missing and what it
  // would cost (market price). Progress only knows how to count -
  // the two do not overlap.
  const completenessQuery = useQuery({
    queryKey: queryKeys.purchaseAnalysis.completeness(entityTitle, editionName, owned),
    queryFn: () =>
      getCompleteness(entityTitle, editionName, owned, activeGroup?.cataloguedVolumeNumbers ?? [], entityId),
    enabled: editionName !== '',
  })

  return (
    // aria-live: the answer appears without a page change or a focus change - a
    // screen reader must announce it, otherwise the click "does nothing" for it.
    <div
      aria-live="polite"
      className="flex flex-col gap-2 rounded-2xl barre-verre ring-1 ring-ligneVerre p-5 text-sm text-textPrimary"
    >
      <MissingAnswer
        editionName={editionName}
        ownedCount={owned.length}
        missingKnownVolumes={missingKnownVolumes}
        isLoading={completenessQuery.isLoading}
        isError={completenessQuery.isError}
        totalVolumes={completenessQuery.data?.totalVolumes ?? null}
        missingVolumeNumbers={completenessQuery.data?.missingVolumeNumbers ?? []}
        cataloguedMissingVolumeNumbers={completenessQuery.data?.cataloguedMissingVolumeNumbers ?? []}
        estimatedCostToComplete={completenessQuery.data?.estimatedCostToComplete ?? null}
        costToCompleteBasis={completenessQuery.data?.costToCompleteBasis ?? null}
        onEvaluateListing={() =>
          navigate('/purchase-analysis', { state: { seriesTitle: entityTitle, editionName } })
        }
      />
    </div>
  )
}

/** "12, 14, 15, 16, 20" -> "12, 14 à 16, 20" - a list of 30 raw numbers
 * is not a readable answer, while ranges are. */
function formatVolumeRanges(volumeNumbers: number[]): string {
  const sorted = [...volumeNumbers].sort((a, b) => a - b)
  const parts: string[] = []
  let start = sorted[0]
  let previous = sorted[0]
  for (const current of sorted.slice(1)) {
    if (current === previous + 1) {
      previous = current
      continue
    }
    parts.push(start === previous ? `${start}` : `${start} à ${previous}`)
    start = current
    previous = current
  }
  if (sorted.length > 0) parts.push(start === previous ? `${start}` : `${start} à ${previous}`)
  return parts.join(', ')
}

/** "1 tome" / "5 tomes" - the agreement must follow the computed number, otherwise the
 * answer shows "1 tomes" as soon as only one is missing. */
function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return count > 1 ? pluralForm : singular
}

function MissingAnswer({
  editionName,
  ownedCount,
  missingKnownVolumes,
  isLoading,
  isError,
  totalVolumes,
  missingVolumeNumbers,
  cataloguedMissingVolumeNumbers,
  estimatedCostToComplete,
  costToCompleteBasis,
  onEvaluateListing,
}: {
  editionName: string
  ownedCount: number
  missingKnownVolumes: number[]
  isLoading: boolean
  isError: boolean
  totalVolumes: number | null
  missingVolumeNumbers: number[]
  cataloguedMissingVolumeNumbers: number[]
  estimatedCostToComplete: number | null
  costToCompleteBasis: PriceBasis | null
  onEvaluateListing: () => void
}) {
  const base = libelleBaseLong(costToCompleteBasis)

  // Edition not specified: completeness is ALWAYS computed per edition
  // (two editions of the same series do not have the same number of volumes, see
  // CollectionStatus on the backend side) - without an edition, there is nothing to compare.
  if (editionName === '') {
    return (
      <p className="text-textDim">
        Tes tomes n'ont pas d'édition précisée, et le nombre total de tomes dépend de l'édition — impossible de dire ce
        qui te manque sans elle. Renseigne l'édition sur un tome pour débloquer cette réponse.
      </p>
    )
  }
  if (isLoading) return <p className="text-textDim">Calcul en cours...</p>
  if (isError) return <p className="text-textDim">Impossible de calculer la complétude pour le moment.</p>

  if (totalVolumes === null && missingKnownVolumes.length > 0) {
    // The grid says "Manquants N": the help says the same N, and says why it
    // cannot say more. Answering only "I cannot tell" next to a counter was
    // a contradiction on the same screen.
    return (
      <>
        <p>
          Parmi les tomes connus du catalogue, il te manque{' '}
          <strong className="font-semibold">
            {missingKnownVolumes.length} {plural(missingKnownVolumes.length, 'tome')}
          </strong>{' '}
          : {formatVolumeRanges(missingKnownVolumes)}.
        </p>
        <p className="text-xs text-textDim">
          Le nombre total de tomes de l'édition « {editionName} » n'est pas renseigné : la série peut en compter
          d'autres. Tu peux le renseigner depuis la ligne d'édition, en haut de cette fiche.
        </p>
      </>
    )
  }
  if (totalVolumes === null) {
    return (
      <p className="text-textDim">
        Le nombre total de tomes de l'édition « {editionName} » n'est pas renseigné — je ne peux pas dire ce qui manque
        sans l'inventer. Tu peux le renseigner depuis la ligne d'édition, en haut de cette fiche.
      </p>
    )
  }

  if (missingVolumeNumbers.length === 0) {
    return (
      <p>
        <strong className="font-semibold">Rien.</strong> Tu as {totalVolumes > 1 ? `les ${totalVolumes} tomes` : 'le seul tome'} de l'édition «{' '}
        {editionName} ».
      </p>
    )
  }

  const purelyVirtualCount = missingVolumeNumbers.length - cataloguedMissingVolumeNumbers.length

  return (
    <>
      <p>
        Il te manque{' '}
        <strong className="font-semibold">
          {missingVolumeNumbers.length} {plural(missingVolumeNumbers.length, 'tome')}
        </strong>{' '}
        sur {totalVolumes} (tu en as {ownedCount}) : {formatVolumeRanges(missingVolumeNumbers)}.
      </p>
      {/* Distinction "already cataloged" / "purely virtual": it exists in
          the backend answer (Tome model != Ownership) and changes what
          the user must do - a cataloged volume is attached, a virtual
          volume must first be created. Shown only when the
          distinction is really filled in. */}
      {cataloguedMissingVolumeNumbers.length > 0 && (
        <p className="text-xs text-textDim">
          {cataloguedMissingVolumeNumbers.length === 1
            ? "L'un d'eux existe déjà comme tome dans ta fiche (tu ne le possèdes simplement plus, ou pas encore)"
            : `${cataloguedMissingVolumeNumbers.length} d'entre eux existent déjà comme tome dans ta fiche (tu ne les possèdes simplement plus, ou pas encore)`}
          {purelyVirtualCount > 0 &&
            (purelyVirtualCount === 1
              ? ", l'autre n'a encore aucune fiche de tome"
              : `, les ${purelyVirtualCount} autres n'ont encore aucune fiche de tome`)}
          .
        </p>
      )}
      {estimatedCostToComplete !== null && (
        <p className="text-xs text-textDim">
          Environ {formaterEuros(estimatedCostToComplete)} pour compléter{base === null ? '.' : ` (${base}).`}
        </p>
      )}
      <button type="button" onClick={onEvaluateListing} className="w-fit text-xs font-semibold text-accentText underline">
        Analyser une annonce de cette série
      </button>
    </>
  )
}

/**
 * The answers for a visitor: what the catalog knows about the work, nothing
 * about anyone's collection. Computed from what the page already shows - the
 * same tiles, the same edition cards - so the help never says something the
 * screen contradicts.
 */
export function ReponseCatalogue({
  question,
  editionName,
  totalVolumes,
  shownVolumes,
  editions,
  seriesStatus,
  ongoing,
  years,
  creator,
  creatorLabel,
}: {
  question: QuestionCatalogue
  editionName: string
  totalVolumes: number | null
  /** The volume numbers the grid shows for the displayed edition. */
  shownVolumes: number[]
  editions: { nom: string; editeur: string | null; total: number | null }[]
  /** The status in French (see libelleStatutSerie), null when unknown. */
  seriesStatus: string | null
  ongoing: boolean | null
  years: string | null
  creator: string | null
  creatorLabel: string
}) {
  const edition = editionName || 'non précisée'
  return (
    <div
      aria-live="polite"
      className="flex flex-col gap-2 rounded-2xl barre-verre ring-1 ring-ligneVerre p-5 text-sm text-textPrimary"
    >
      {question === 'volumes' &&
        (totalVolumes !== null ? (
          <p>
            L'édition « {edition} » compte{' '}
            <strong className="font-semibold">
              {totalVolumes} {plural(totalVolumes, 'tome')}
            </strong>
            .
          </p>
        ) : (
          <>
            <p>Le nombre total de tomes de l'édition « {edition} » n'est pas connu.</p>
            {shownVolumes.length > 0 && (
              <p className="text-xs text-textDim">
                Le catalogue en décrit {shownVolumes.length} : {plural(shownVolumes.length, 'tome', 'tomes')}{' '}
                {formatVolumeRanges(shownVolumes)}.
              </p>
            )}
          </>
        ))}
      {question === 'status' &&
        (ongoing === false ? (
          <p>Oui, la série est terminée{years ? ` (${years})` : ''}.</p>
        ) : ongoing === true ? (
          <p>Non, elle est encore en cours de publication{years ? ` (${years})` : ''}.</p>
        ) : seriesStatus ? (
          <p>Statut indiqué par la source : {seriesStatus}.</p>
        ) : (
          <p className="text-textDim">La source ne donne pas le statut de publication de cette série.</p>
        ))}
      {question === 'editions' && (
        <ul className="flex flex-col gap-1">
          {editions.map((e) => {
            const details = [e.editeur, e.total !== null ? `${e.total} ${plural(e.total, 'tome')}` : null].filter(Boolean)
            return (
              <li key={e.nom || '(non précisée)'}>
                <span className="font-semibold">{e.nom || 'Édition non précisée'}</span>
                {details.length > 0 ? ` — ${details.join(', ')}` : ''}
              </li>
            )
          })}
        </ul>
      )}
      {question === 'author' && (
        <p>
          {creator ? (
            <>
              {creatorLabel} : <strong className="font-semibold">{creator}</strong>.
            </>
          ) : (
            "La source ne nomme pas l'auteur de cette œuvre."
          )}
        </p>
      )}
    </div>
  )
}
