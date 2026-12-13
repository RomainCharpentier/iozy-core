import { Suspense, lazy } from 'react'
import { useSearchParams } from 'react-router-dom'
import { GrandTitre } from '@/common/components/GrandTitre'
import { LienRetour } from '@/common/components/LienRetour'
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
 * <p>The list is the page. The release calendar (`?vue=frise`, and the old
 * `/releases`) opens from a card on the left of the list, and comes back to
 * it from its title. The view is in the address, so a link, the back button
 * and a reload keep it.
 */
export function ToBuyPage() {
  const [params] = useSearchParams()
  const frise = params.get('vue') === 'frise'
  const enVente = useNombreEnVente()

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8">
      <div>
        {/* Above the title, like every page one comes back from. */}
        {frise && <LienRetour parDefaut={{ to: '/to-buy', libelle: 'Mes manques' }} />}
        <GrandTitre
          titre={frise ? 'Calendrier des sorties' : 'Mes manques'}
          sousTitre={!frise && enVente > 0 ? `${enVente} en vente, pas encore chez toi` : undefined}
        />
      </div>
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
