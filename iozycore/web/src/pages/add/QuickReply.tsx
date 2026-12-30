import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ChevronRight, Coins, ShoppingBag, type LucideIcon } from 'lucide-react'
import { getCollectionValue } from '@/common/api/insights'
import { listToBuy } from '@/common/api/purchases'
import { estBienCouvert, ligneCouverture, montantEstime, phraseCouverture } from '@/common/lib/couverture'
import { grouperLignes } from '@/common/lib/groupesAAcheter'
import { queryKeys } from '@/common/lib/queryKeys'
import { isoLocal } from '@/common/lib/releaseDate'
import type { CollectionValueDto, ToBuyLineDto } from '@/common/types/api'

/** "valeur" and "manques" typed in the search field: the figure at once, and where it comes from. */
export function QuickReply({ text }: { text: string }) {
  const word = text.trim().toLowerCase()
  const asksValue = word === 'valeur'
  const asksMissing = word === 'manque' || word === 'manques'
  const value = useQuery({ queryKey: queryKeys.insights.value, queryFn: getCollectionValue, enabled: asksValue })
  const missing = useQuery({ queryKey: queryKeys.purchases.toBuy, queryFn: listToBuy, enabled: asksMissing })

  if ((asksValue && value.isLoadingError) || (asksMissing && missing.isLoadingError))
    return <p role="status" className="text-textDim">Indisponible pour le moment : {asksValue ? 'la valeur de ta collection' : 'tes manques'}</p>
  if (asksValue && value.data && value.data.totalActiveOwnershipCount > 0) return <Reply icon={Coins} to="/collection?chiffres=1" {...valueReply(value.data)} />
  if (asksMissing && missing.data) return <Reply icon={ShoppingBag} to="/to-buy" title={missingReply(missing.data)} />
  return null
}

function valueReply(v: CollectionValueDto): { title: string; detail: string } {
  const [priced, total] = [v.pricedOwnershipCount, v.totalActiveOwnershipCount]
  return estBienCouvert(priced, total)
    ? { title: `${montantEstime(v.totalKnownValue, priced, total)} en neuf`, detail: ligneCouverture(priced, total) }
    : { title: 'Valeur de ta collection', detail: phraseCouverture(v.totalKnownValue, priced, total) }
}

/** The next volume of each series one continues, never the whole gap (A-19). */
function missingReply(lines: ToBuyLineDto[]): string {
  const { sortis, suite } = grouperLignes(lines, isoLocal(new Date()))
  const n = new Set([...sortis, ...suite].filter((l) => l.elements[0]?.number != null).map((l) => l.entityId)).size
  return n === 0 ? 'Aucun tome ne te manque' : n === 1 ? '1 prochain tome te manque' : `${n} prochains tomes te manquent`
}

function Reply({ icon: Icon, to, title, detail }: { icon: LucideIcon; to: string; title: string; detail?: string }) {
  return (
    <Link to={to} className="flex w-fit max-w-full items-center gap-4 rounded-[1.375rem] bg-textPrimary/11 px-5 py-4 hover:bg-textPrimary/20">
      <Icon size={22} aria-hidden="true" className="shrink-0 text-vive" />
      <span className="min-w-0">
        <span className="block font-display text-xl font-bold tracking-[-0.03em]">{title}</span>
        {detail && <span className="block text-sm text-textDim">{detail}</span>}
      </span>
      <ChevronRight size={18} aria-hidden="true" className="shrink-0" />
    </Link>
  )
}
