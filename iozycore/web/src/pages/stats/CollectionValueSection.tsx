import { useQuery } from '@tanstack/react-query'
import { getCollectionValue } from '@/common/api/insights'
import { queryKeys } from '@/common/lib/queryKeys'
import { formaterEuros } from '@/common/lib/formats'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { Squelette } from '@/common/components/Squelette'
import { useAuth } from '@/common/hooks/useAuth'
import { Link } from 'react-router-dom'
import { estBienCouvert, ligneCouverture, montantEstime, phraseCouverture } from '@/common/lib/couverture'

/**
 * What the collection is worth, at the NEW price.
 *
 * <h2>New, and not what was paid</h2>
 * This total used to sum the PURCHASE prices (user decision of 2026-08-27:
 * "la valeur de collection sera calculée par rapport à la valeur neuf").
 * What a collection is worth does not depend on what it cost: a volume
 * found second-hand at 2 € is worth what that volume is worth. The new price lives on
 * the EDITION (`retailPriceNewPerVolume`), and is filled in from the
 * Éditions screen.
 *
 * <p>NEVER shows this total as the full value: the coverage
 * (X/Y volumes whose edition has a new price) stays visible next to it, even
 * when low - never invented data nor presented as more certain
 * than it is.
 *
 * <h2>Large only when it covers enough (A-28)</h2>
 * Under 80 % of objects with a price, the total is a sentence, not a large
 * number: "29,80 €" in large type for 2 objects out of 96 read as the value of
 * the collection. The administrator, who fills in the new prices, gets the way
 * to complete them.
 */
export function CollectionValueSection() {
  const valueQuery = useQuery({ queryKey: queryKeys.insights.value, queryFn: getCollectionValue })

  const { compte } = useAuth()
  // "Valeur de la collection" buttons land here: a failed or slow load must
  // say so, not leave the section out as if there were nothing to show.
  if (valueQuery.isError || valueQuery.isPending) {
    return (
      <section className="flex flex-col gap-3">
        <h2 className="font-display text-bloc font-bold tracking-[-0.03em] text-textPrimary">Valeur de la collection</h2>
        {valueQuery.isError ? (
          <ErrorBanner message={`Valeur indisponible : ${valueQuery.error.message}`} />
        ) : (
          <Squelette lignes={2} />
        )}
      </section>
    )
  }
  if (valueQuery.data.totalActiveOwnershipCount === 0) return null

  const { totalKnownValue, pricedOwnershipCount, totalActiveOwnershipCount, byType } = valueQuery.data
  const bienCouvert = estBienCouvert(pricedOwnershipCount, totalActiveOwnershipCount)

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-bloc font-bold tracking-[-0.03em] text-textPrimary">Valeur de la collection</h2>
      <div>
        {bienCouvert ? (
          <>
            <p className="font-display text-outil font-bold tracking-[-0.05em] text-textPrimary tabular-nums">
              {montantEstime(totalKnownValue, pricedOwnershipCount, totalActiveOwnershipCount)}
            </p>
            <p className="text-secondaire mt-2 text-textDim">
              Au prix neuf. {ligneCouverture(pricedOwnershipCount, totalActiveOwnershipCount)}.
            </p>
          </>
        ) : (
          <p className="text-base text-textPrimary">{phraseCouverture(totalKnownValue, pricedOwnershipCount, totalActiveOwnershipCount)}</p>
        )}
        {!bienCouvert && compte?.admin === true && (
          <Link to="/editions" className="btn-secondaire mt-3">
            Renseigner les prix neufs
          </Link>
        )}
        {byType.length > 1 && (
          <ul className="text-secondaire mt-3 flex flex-col gap-0.5 text-textDim">
            {byType.map((type) => (
              <li key={type.entityTypeLabel}>
                {/* No price known for this type: "0,00 €" would read as a real
                    value of zero. */}
                {type.pricedCount === 0
                  ? `${type.entityTypeLabel} : prix neuf inconnu (${type.totalCount} possession${type.totalCount > 1 ? 's' : ''})`
                  : `${type.entityTypeLabel} : ${formaterEuros(type.knownValue)} (${type.pricedCount}/${type.totalCount})`}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
