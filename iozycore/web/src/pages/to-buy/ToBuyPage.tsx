import { Suspense, lazy } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { GrandTitre } from '@/common/components/GrandTitre'
import { Squelette } from '@/common/components/Squelette'
import { useNombreEnVente } from '@/common/hooks/useListeAAcheter'
import { ListeManques } from './ListeManques'

// The Frise view loads on demand: the list is what one opens the page for.
const ReleasesPage = lazy(() => import('./frise/ReleasesPage').then((m) => ({ default: m.ReleasesPage })))

/**
 * "Mes manques": what one wants and does not have yet, in one destination.
 * It took the place of "Sorties" and "À acheter", which spoke of the same
 * things at two moments.
 *
 * <ul>
 *   <li><b>Liste</b> (the default): what is on sale now, ready to be bought;</li>
 *   <li><b>Frise</b> (`?vue=frise`, and the old `/releases`): time, with what
 *       came out on the left of today and what is coming on its right.</li>
 * </ul>
 * The view is in the address, so a link, the back button and a reload keep it.
 */
export function ToBuyPage() {
  const [params] = useSearchParams()
  const frise = params.get('vue') === 'frise'
  const enVente = useNombreEnVente()

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8">
      <GrandTitre
        titre="Mes manques"
        sousTitre={enVente > 0 ? `${enVente} en vente, pas encore chez toi` : undefined}
        action={
          <nav aria-label="Vue" className="flex rounded-2xl bg-surface2 p-1">
            <Vue to="/to-buy" active={!frise} libelle="Liste" />
            <Vue to="/to-buy?vue=frise" active={frise} libelle="Frise" />
          </nav>
        }
      />
      {frise ? (
        <Suspense fallback={<Squelette lignes={6} />}>
          <ReleasesPage />
        </Suspense>
      ) : (
        <ListeManques />
      )}
    </div>
  )
}

function Vue({ to, active, libelle }: { to: string; active: boolean; libelle: string }) {
  return (
    <Link
      to={to}
      replace
      aria-current={active ? 'page' : undefined}
      className={`inline-flex min-h-11 items-center rounded-xl px-5 text-sm font-semibold transition ${
        active ? 'bg-surface text-textPrimary shadow-sm' : 'text-textDim hover:text-textPrimary'
      }`}
    >
      {libelle}
    </Link>
  )
}
