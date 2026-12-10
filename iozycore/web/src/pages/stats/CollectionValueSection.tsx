import type { ReactNode } from 'react'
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
 * What the collection is worth, at the NEW price and at the SECOND-HAND price
 * (owner, 2026-12-10: "deux prix pour chaque objet"). The second-hand price is
 * the median of the listings analysed for an edition, never a guess.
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

  const { totalKnownValue, pricedOwnershipCount, totalActiveOwnershipCount, byType, usedKnownValue, usedPricedCount } =
    valueQuery.data

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-bloc font-bold tracking-[-0.03em] text-textPrimary">Valeur de la collection</h2>
      <div className="grid gap-6 sm:grid-cols-2">
        <Valeur titre="En neuf" prix="neuf" montant={totalKnownValue} avecPrix={pricedOwnershipCount} total={totalActiveOwnershipCount}>
          {!estBienCouvert(pricedOwnershipCount, totalActiveOwnershipCount) && compte?.admin === true && (
            <Link to="/editions" className="btn-secondaire mt-3">
              Renseigner les prix neufs
            </Link>
          )}
        </Valeur>
        <Valeur titre="En occasion" prix="occasion" montant={usedKnownValue} avecPrix={usedPricedCount} total={totalActiveOwnershipCount}>
          <p className="text-secondaire mt-2 text-textDim">D’après les annonces que tu as analysées.</p>
        </Valeur>
      </div>
      {byType.length > 1 && (
        <ul className="text-secondaire flex flex-col gap-0.5 text-textDim">
          {byType.map((type) => (
            <li key={type.entityTypeLabel}>
              {type.entityTypeLabel} : {parType(type.knownValue, type.pricedCount, type.totalCount, 'neuf')} ·{' '}
              {parType(type.usedKnownValue, type.usedPricedCount, type.totalCount, 'occasion')}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** One of the two values: in large type when it covers enough, a sentence otherwise (A-28). */
function Valeur({
  titre,
  prix,
  montant,
  avecPrix,
  total,
  children,
}: {
  titre: string
  prix: 'neuf' | 'occasion'
  montant: number
  avecPrix: number
  total: number
  children?: ReactNode
}) {
  return (
    <div>
      <h3 className="text-[12px] font-bold tracking-[0.14em] text-textDim uppercase">{titre}</h3>
      {estBienCouvert(avecPrix, total) ? (
        <>
          <p className="font-display text-outil font-bold tracking-[-0.05em] text-textPrimary tabular-nums">
            {montantEstime(montant, avecPrix, total)}
          </p>
          <p className="text-secondaire mt-2 text-textDim">{ligneCouverture(avecPrix, total)}.</p>
        </>
      ) : (
        <p className="mt-1 text-base text-textPrimary">{phraseCouverture(montant, avecPrix, total, prix)}</p>
      )}
      {children}
    </div>
  )
}

/** "29,80 € en neuf (2/2)"; no price known: "0,00 €" would read as a real value of zero. */
function parType(montant: number, avecPrix: number, total: number, prix: 'neuf' | 'occasion'): string {
  if (avecPrix === 0) return `${prix} inconnu`
  return `${formaterEuros(montant)} en ${prix} (${avecPrix}/${total})`
}
