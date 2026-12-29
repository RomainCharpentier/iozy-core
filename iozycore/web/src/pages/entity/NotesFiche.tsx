import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Star, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { listFriendsComments } from '@/common/api/friends'
import { myAvatarAddress, publicAvatarAddress } from '@/common/api/share'
import { AvatarCompte } from '@/common/components/AvatarCompte'
import { useAuth } from '@/common/hooks/useAuth'
import { variantLabel } from '@/common/lib/attributsTome'
import { libelleExperienceType } from '@/common/lib/experiences'
import { formaterDateCourte } from '@/common/lib/formats'
import { queryKeys } from '@/common/lib/queryKeys'
import type { ExperienceResponse, VariantDto } from '@/common/types/api'

/**
 * What I rated or wrote about the work, then what friends opened (owner,
 * 2026-12-16): nothing at all while there is none. My review of the
 * whole work is above (see MonAvis); these are the others, changed in the panel.
 */
export function NotesFiche({
  entityId,
  experiences,
  variants,
}: {
  entityId: string
  experiences: ExperienceResponse[]
  variants: VariantDto[]
}) {
  const { compte } = useAuth()
  // Written by others: read again at each visit.
  const comments = useQuery({
    queryKey: queryKeys.friendsComments(entityId),
    queryFn: () => listFriendsComments(entityId),
    staleTime: 0,
  })
  const mine = experiences
    .filter((e) => e.rating !== null || e.comment)
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
  const theirs = comments.data ?? []
  const failed = comments.isError && !comments.data
  if (mine.length === 0 && theirs.length === 0 && !failed) return null

  const volumeOf = (id: string | null) => {
    const volume = variants.find((v) => v.id === id)
    return volume && variantLabel(volume)
  }
  return (
    <section aria-labelledby="fiche-notes" className="flex min-w-0 flex-col gap-3 pt-4">
      <h2 id="fiche-notes" className="text-faint surtitre">
        Notes et commentaires
      </h2>
      <ul className="grid gap-x-10 gap-y-5 empty:hidden lg:grid-cols-2">
        {mine.map((e) => (
          <Note
            key={e.id}
            avatar={<AvatarCompte pseudo={compte?.pseudo ?? ''} src={myAvatarAddress(compte?.avatarVersion)} />}
            who={<span className="font-semibold text-textPrimary">Toi</span>}
            about={[volumeOf(e.variantId), libelleExperienceType(e.experienceType), formaterDateCourte(e.occurredAt)]}
            rating={e.rating}
            comment={e.comment}
            shared={e.shared}
          />
        ))}
        {theirs.map((c, i) => (
          <Note
            key={`${c.who.pseudo}:${i}`}
            avatar={<AvatarCompte pseudo={c.who.pseudo} src={publicAvatarAddress(c.who.pseudo, c.who.avatarVersion)} />}
            who={
              <Link to={`/u/${encodeURIComponent(c.who.pseudo)}`} className="font-semibold text-textPrimary hover:underline">
                {c.who.pseudo}
              </Link>
            }
            about={[volumeOf(c.variantId)]}
            rating={c.rating}
            comment={c.comment}
          />
        ))}
      </ul>
      {failed && (
        <p role="status" className="text-sm text-textDim">
          Les commentaires de tes amis n’ont pas pu être chargés.
        </p>
      )}
    </section>
  )
}

function Note({
  avatar,
  who,
  about,
  rating,
  comment,
  shared = false,
}: {
  avatar: ReactNode
  who: ReactNode
  about: (string | undefined)[]
  rating: number | null
  comment: string | null
  /** Mine, and open to friends. */
  shared?: boolean
}) {
  const details = about.filter(Boolean).join(' · ')
  return (
    <li className="flex min-w-0 gap-3">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface font-display text-sm font-bold text-textPrimary ring-1 ring-line">
        {avatar}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-2 text-sm text-textDim">
          {who}
          {details && <span>{details}</span>}
          {rating !== null && (
            <span className="inline-flex items-center gap-1 font-display font-bold text-textPrimary">
              <Star size={13} className="self-center fill-accent text-accent" aria-hidden="true" />
              {rating}/10
            </span>
          )}
          {shared && <Users size={14} role="img" aria-label="Visible par mes amis" className="self-center text-accentText" />}
        </p>
        {comment && <p className="mt-1 text-base break-words whitespace-pre-line text-textPrimary">{comment}</p>}
      </div>
    </li>
  )
}
