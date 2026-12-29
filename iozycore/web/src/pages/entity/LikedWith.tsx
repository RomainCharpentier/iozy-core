import { useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchLikedWith } from '@/common/api/works'
import { useWishlist } from '@/common/hooks/useWishlist'
import { COVER_IMAGE_ATTRIBUTE_KEY } from '@/common/lib/coverImage'
import { queryKeys } from '@/common/lib/queryKeys'
import { collecteParTome } from '@/common/lib/typeDeCollection'
import type { EntityTypeDto } from '@/common/types/api'
import { RelatedWorks } from './RelatedWorks'

/** What the readers of this work also like. A bonus: silent when no source has an answer. */
export function LikedWith({ entityId, title, type }: { entityId: string; title: string; type: EntityTypeDto }) {
  const wishlist = useWishlist()
  const queryClient = useQueryClient()
  /** The wishes made here: the work had no page before, so only the answer of the add knows its entry.
   *  In the cache, like the list itself: both outlive a visit to another page. */
  const wishesKey = [...queryKeys.likedWith(entityId), 'wishes']
  const { data: entries = {} } = useQuery<Record<string, string>>({ queryKey: wishesKey, queryFn: () => ({}), staleTime: Infinity, gcTime: Infinity })
  const ideas = useQuery({
    queryKey: queryKeys.likedWith(entityId),
    queryFn: () => fetchLikedWith(entityId),
    staleTime: Infinity,
    retry: false,
  })
  const wished = (name: string) => wishlist.entries.find((entry) => entry.id === entries[name])
  return (
    <RelatedWorks
      title={`Ceux qui aiment ${title} ${collecteParTome(type.code) ? 'lisent' : 'aiment'} aussi`}
      busy={wishlist.isPending}
      brief
      works={(ideas.data ?? []).slice(0, 7).map((idea) => {
        const target = {
          entityTypeId: type.id,
          title: idea.title,
          attributes: { ...idea.attributes, [COVER_IMAGE_ATTRIBUTE_KEY]: idea.imageUrl },
          // A series is wished by its volumes: the first one starts it.
          ...(collecteParTome(type.code) && { volumeNumber: 1 }),
        }
        return {
          key: idea.title,
          title: idea.title,
          cover: idea.imageUrl,
          to: `/apercu?type=${encodeURIComponent(type.id)}&titre=${encodeURIComponent(idea.title)}`,
          state: { retour: { to: `/entity/${entityId}`, libelle: title } },
          wanted: !!wished(idea.title),
          onWant: () => {
            const entry = wished(idea.title)
            if (entry) return wishlist.remove(entry.id, target)
            void wishlist.addAsync(target).then((added) => added && queryClient.setQueryData<Record<string, string>>(wishesKey, (before) => ({ ...before, [idea.title]: added.id })))
          },
        }
      })}
    />
  )
}
