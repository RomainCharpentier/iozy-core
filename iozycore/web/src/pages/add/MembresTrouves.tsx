import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { searchMembers } from '@/common/api/friends'
import { publicAvatarAddress } from '@/common/api/share'
import { AvatarCompte } from '@/common/components/AvatarCompte'
import { useAuth } from '@/common/hooks/useAuth'
import { queryKeys } from '@/common/lib/queryKeys'

/** The members whose open page matches the text: a way to their page, and so to ask them as friends. */
export function MembresTrouves({ texte }: { texte: string }) {
  const { compte } = useAuth()
  const q = texte.trim()
  const membres = useQuery({
    queryKey: queryKeys.members(q),
    queryFn: ({ signal }) => searchMembers(q, signal),
    enabled: !!compte && !compte.invite && q.length >= 2,
  })
  const autres = (membres.data ?? []).filter((m) => m.pseudo.toLowerCase() !== compte?.pseudo.toLowerCase())
  if (autres.length === 0) return null

  return (
    <section aria-labelledby="recherche-membres" className="flex flex-col gap-2">
      <h2 id="recherche-membres" className="text-xs font-semibold tracking-wide text-textDim uppercase">
        Membres
      </h2>
      <ul className="flex flex-wrap gap-2">
        {autres.map((m) => (
          <li key={m.pseudo}>
            <Link
              to={`/u/${encodeURIComponent(m.pseudo)}`}
              className="iozy-verre flex min-h-11 items-center gap-2.5 rounded-full py-1 pr-4 pl-1 text-sm font-semibold text-textPrimary hover:bg-rowHover"
            >
              <span className="iozy-teinte flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-vive font-display text-xs font-bold text-encreVive">
                <AvatarCompte pseudo={m.pseudo} src={publicAvatarAddress(m.pseudo, m.avatarVersion)} />
              </span>
              {m.pseudo}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
