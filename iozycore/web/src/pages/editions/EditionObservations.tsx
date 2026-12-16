import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { deleteMarketObservation, listMarketObservations } from '@/common/api/purchaseAnalysis'
import { queryKeys } from '@/common/lib/queryKeys'
import { useToast } from '@/common/lib/toast'
import { ErrorBanner } from '@/common/components/ErrorBanner'
// Labels already defined for the purchase analysis - redefining them here would make
// two vocabularies that describe the same thing drift apart.
import { CONDITION_LABELS, LISTING_PLATFORM_LABELS } from '@/common/types/purchaseAnalysis'
import type { MarketPriceObservationDto } from '@/common/types/purchaseAnalysis'
import { formaterEuros } from '@/common/lib/formats'

function observationLabel(observation: MarketPriceObservationDto): string {
  const portee = observation.scope
    ? `Tomes ${observation.scope.from}-${observation.scope.to}`
    : "L'édition entière"
  const etat = observation.observedCondition ? CONDITION_LABELS[observation.observedCondition] : null
  return [portee, provenance(observation), etat].filter(Boolean).join(' · ')
}

/**
 * Where this price comes from, in one word.
 *
 * A manual record says "Manuel"; a record from an analysed listing says
 * the marketplace, which is the useful information - "Vinted" places the price,
 * "from an analysis" places nothing. The list stays a list of prices, not
 * a technical history.
 */
function provenance(observation: MarketPriceObservationDto): string {
  return observation.origin === 'MANUAL_ENTRY'
    ? 'Manuel'
    : LISTING_PLATFORM_LABELS[observation.platform]
}

/**
 * The recorded prices of an edition, and a way to remove a wrong one.
 *
 * A record feeds all the later purchase analyses of this edition -
 * it is the only source of prices actually observed. Yet it was
 * invisible once saved (no screen listed them) and
 * final: a misplaced comma skewed the verdicts for good, with no
 * way to remove it (docs/USER_JOURNEYS.md, §14).
 *
 * **No edit is offered**, on purpose: a record is a
 * fact observed on a date, not a field to adjust. Fixing it afterwards
 * would rewrite a past observation; we remove the wrong one and save the
 * right one.
 *
 * <p>Nobody types a price here any more, not even an administrator (owner,
 * 2026-12-10): the prices come from the listings analysed. A wrong one can
 * still be removed.
 */
export function EditionObservations({ editionId, editionName }: { editionId: string; editionName: string }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const query = useQuery({
    queryKey: queryKeys.purchaseAnalysis.marketObservations(editionId),
    queryFn: () => listMarketObservations(editionId),
  })

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: queryKeys.purchaseAnalysis.marketObservations(editionId) })
    // An edition can only be deleted when no record is attached to it
    // anymore (see PurchaseAnalysisService.deleteEdition): the list of
    // editions must therefore be read again too.
    queryClient.invalidateQueries({ queryKey: queryKeys.purchaseAnalysis.allEditions })
  }

  const deleteMutation = useMutation({
    mutationFn: (observation: MarketPriceObservationDto) => deleteMarketObservation(observation.id),
    onSuccess: (_result, observation) => {
      invalidate()
      toast(`Prix relevé de ${formaterEuros(observation.observedPrice)} supprimé`)
    },
  })

  const observations = query.data ?? []

  // The same listing followed over time produces several records. Lined up
  // without distinction, they read as several sellers - and that is
  // exactly the illusion that grouping by listing avoids in the calculation.
  // The screen must say the same thing as the engine.
  const relevesParAnnonce = new Map<string, number>()
  for (const observation of observations) {
    if (observation.listingIdentity) {
      relevesParAnnonce.set(
        observation.listingIdentity,
        (relevesParAnnonce.get(observation.listingIdentity) ?? 0) + 1,
      )
    }
  }
  const suitUneAnnonceDejaRelevee = (observation: MarketPriceObservationDto) =>
    observation.listingIdentity !== null && (relevesParAnnonce.get(observation.listingIdentity) ?? 0) > 1

  return (
    <div className="flex flex-col gap-1 border-t border-surface2 pt-2">
      <span className="text-textDim surtitre">
        Prix relevés{query.isSuccess && ` (${observations.length})`}
      </span>

      {query.isError && <ErrorBanner message={query.error.message} />}
      {query.isSuccess && observations.length === 0 && (
        <span className="text-mention text-textDim">Aucun prix relevé pour cette édition.</span>
      )}
      <ul className="flex flex-col gap-0.5">
        {observations.map((observation) => (
          <li key={observation.id} className="flex items-center gap-2 text-xs">
            <span className="min-w-0 flex-1 truncate text-textDim">
              <span className="font-semibold text-textPrimary">{formaterEuros(observation.observedPrice)}</span>
              {' · '}
              {observationLabel(observation)}
              {' · '}
              {new Date(observation.observedAt).toLocaleDateString('fr-FR')}
              {suitUneAnnonceDejaRelevee(observation) && (
                <span className="text-textDim"> · même annonce</span>
              )}
            </span>
            <button
              type="button"
              onClick={() => deleteMutation.mutate(observation)}
              disabled={deleteMutation.isPending}
              aria-label={`Supprimer le prix relevé de ${formaterEuros(observation.observedPrice)} pour ${editionName}`}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-textDim hover:bg-dangerTint hover:text-dangerText disabled:opacity-50"
            >
              <Trash2 size={13} />
            </button>
          </li>
        ))}
      </ul>
      {deleteMutation.isError && <ErrorBanner message={deleteMutation.error.message} />}
    </div>
  )
}


