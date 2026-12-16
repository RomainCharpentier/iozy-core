import { useQuery } from '@tanstack/react-query'
import { Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { listFriendsComments } from '@/common/api/friends'
import { publicAvatarAddress } from '@/common/api/share'
import { AvatarCompte } from '@/common/components/AvatarCompte'
import { variantLabel } from '@/common/lib/attributsTome'
import { queryKeys } from '@/common/lib/queryKeys'
import type { VariantDto } from '@/common/types/api'

/** What friends wrote about the work and opened (owner, 2026-12-16): nothing at all while there is none. */
export function CommentairesAmis({ entityId, variants }: { entityId: string; variants: VariantDto[] }) {
  // Written by others: read again at each visit.
  const comments = useQuery({
    queryKey: queryKeys.friendsComments(entityId),
    queryFn: () => listFriendsComments(entityId),
    staleTime: 0,
  })
  if (comments.isError && !comments.data) {
    return (
      <p role="status" className="text-sm text-textDim">
        Les commentaires de tes amis n’ont pas pu être chargés.
      </p>
    )
  }
  if (!comments.data?.length) return null

  return (
    <section aria-labelledby="fiche-commentaires-amis" className="flex min-w-0 flex-col gap-3 pt-4">
      <h2 id="fiche-commentaires-amis" className="text-faint surtitre">
        Chez tes amis
      </h2>
      <ul className="grid gap-x-10 gap-y-5 lg:grid-cols-2">
        {comments.data.map((c, i) => {
          const volume = variants.find((v) => v.id === c.variantId)
          return (
            <li key={`${c.who.pseudo}:${i}`} className="flex min-w-0 gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface font-display text-sm font-bold text-textPrimary ring-1 ring-line">
                <AvatarCompte pseudo={c.who.pseudo} src={publicAvatarAddress(c.who.pseudo, c.who.avatarVersion)} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-2 text-sm text-textDim">
                  <Link to={`/u/${encodeURIComponent(c.who.pseudo)}`} className="font-semibold text-textPrimary hover:underline">
                    {c.who.pseudo}
                  </Link>
                  {volume && <span>{variantLabel(volume)}</span>}
                  {c.rating !== null && (
                    <span className="inline-flex items-center gap-1 font-display font-bold text-textPrimary">
                      <Star size={13} className="self-center fill-accent text-accent" aria-hidden="true" />
                      {c.rating}/10
                    </span>
                  )}
                </p>
                <p className="mt-1 text-base break-words whitespace-pre-line text-textPrimary">{c.comment}</p>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
