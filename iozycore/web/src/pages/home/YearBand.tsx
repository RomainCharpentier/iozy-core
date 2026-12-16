import { useQuery } from '@tanstack/react-query'
import { getYearlyRecap } from '@/common/api/insights'
import { useNow } from '@/common/hooks/useNow'
import { queryKeys } from '@/common/lib/queryKeys'
import { Bande } from './Bande'
import { Rangee } from './Couvertures'
import { yearToReview, type AspectDe } from './formes'

/** The year that ends, on the home page from December to mid-January. Absent for a year without anything new. */
export function YearBand({ actif, aspectDe }: { actif: boolean; aspectDe: AspectDe }) {
  const year = yearToReview(useNow())
  const recap = useQuery({
    queryKey: queryKeys.insights.yearlyRecap(year ?? 0),
    queryFn: () => getYearlyRecap(year ?? undefined),
    enabled: actif && year != null,
    staleTime: 0,
  })
  if (!recap.data?.works.length) return null
  return (
    <Bande
      titre={`Ton année ${recap.data.year}`}
      detail={`${recap.data.acquisitionsCount} ${recap.data.acquisitionsCount > 1 ? 'objets' : 'objet'}`}
      lien={{ vers: `/year/${recap.data.year}`, texte: 'Tout voir' }}
    >
      <Rangee
        aspectDe={aspectDe}
        objets={recap.data.works.slice(0, 8).map((work) => ({
          cle: work.entityId,
          titre: work.title,
          sousTitre: work.count > 1 ? `${work.count} objets` : '',
          couverture: work.coverImageUrl,
          entityTypeId: work.entityTypeId,
          lien: `/entity/${work.entityId}`,
        }))}
      />
    </Bande>
  )
}
