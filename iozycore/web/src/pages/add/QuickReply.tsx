import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ChevronRight, Coins, ShoppingBag, type LucideIcon } from 'lucide-react'
import { getCollectionValue } from '@/common/api/insights'
import { listToBuy } from '@/common/api/purchases'
import { queryKeys } from '@/common/lib/queryKeys'
import { missingReply, valueReply } from '@/common/lib/quickReplies'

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
