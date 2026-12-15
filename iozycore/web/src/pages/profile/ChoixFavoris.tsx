import { useState } from 'react'
import { Search, Star, X } from 'lucide-react'
import { Jaquette } from '@/common/components/Jaquette'
import { useFavoris } from '@/common/hooks/useFavoris'
import { useModalA11y } from '@/common/hooks/useModalA11y'
import { holdsWords } from '@/common/lib/pocketCopy'
import { FAVORITES_MAX } from '@/common/lib/profileParts'
import type { SharedFavoriteDto, SharedSpaceDto } from '@/common/types/share'

/** The favorites first, then everything owned or wished, each work once. */
function candidatesOf(space: SharedSpaceDto): SharedFavoriteDto[] {
  const all = [...space.favorites, ...space.collection.flatMap((u) => u.items), ...space.wishlist]
  return [...new Map(all.map((work) => [work.entityId, work])).values()]
}

/** Chooses the favorites from their covers: a tap puts one in or takes it out, saved at once. */
export function ChoixFavoris({ space, onClose }: { space: SharedSpaceDto; onClose: () => void }) {
  const dialog = useModalA11y<HTMLDivElement>(true, onClose)
  const favoris = useFavoris()
  const [query, setQuery] = useState('')
  // Read once: a cover that jumped to the top under the finger would be lost.
  const [candidates] = useState(() => candidatesOf(space))

  const count = favoris.ids?.length ?? space.favorites.length
  const full = count >= FAVORITES_MAX
  const shown = candidates.filter((work) => holdsWords(work.title, query))

  return (
    <>
      <div className="voile-entree fixed inset-0 z-40 bg-black/40" onClick={onClose} />
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="choix-favoris-titre"
        className="feuille-entree fixed inset-x-0 bottom-0 z-50 flex h-[88dvh] flex-col overflow-hidden rounded-t-2xl bg-surface shadow-token-elevated md:inset-0 md:m-auto md:h-[80vh] md:w-[min(920px,calc(100vw-3rem))] md:rounded-2xl"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line p-4">
          <h2 id="choix-favoris-titre" className="font-display text-section font-bold tracking-[-0.02em] text-textPrimary">
            Favoris
          </h2>
          <span
            role="status"
            aria-label={`${count} favoris sur ${FAVORITES_MAX}`}
            className={`rounded-full px-3 py-1 text-sm font-bold tabular-nums ${full ? 'bg-vive text-encreVive' : 'bg-softBtn text-textPrimary'}`}
          >
            {count} / {FAVORITES_MAX}
          </span>
          <label className="order-last flex min-h-11 w-full items-center gap-2 rounded-xl bg-surface2 px-3 md:order-none md:ml-auto md:w-72">
            <Search size={16} aria-hidden="true" className="shrink-0 text-textDim" />
            <input
              type="search"
              aria-label="Filtrer les œuvres"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="min-w-0 flex-1 bg-transparent text-base text-textPrimary outline-none"
            />
          </label>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            data-modal-initial-focus
            className="ml-auto flex h-11 w-11 items-center justify-center rounded-full text-textPrimary hover:bg-softBtn md:ml-0"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <ul className="flex flex-1 flex-wrap content-start gap-3 overflow-y-auto p-4">
          {shown.map((work) => {
            const chosen = favoris.ids ? favoris.estFavori(work.entityId) : space.favorites.some((f) => f.entityId === work.entityId)
            const blocked = !favoris.ids || (full && !chosen)
            return (
              <li key={work.entityId}>
                <button
                  type="button"
                  aria-pressed={chosen}
                  aria-label={work.title}
                  title={work.title}
                  disabled={blocked}
                  onClick={() => favoris.basculer(work.entityId, { silencieux: true })}
                  className={`relative block h-28 rounded outline-offset-2 transition-[filter,opacity] sm:h-36 ${
                    chosen ? 'ring-3 ring-accent' : blocked ? 'opacity-35' : 'hover:brightness-110'
                  }`}
                >
                  <Jaquette
                    src={work.coverImageUrl}
                    className="h-full w-auto min-w-14 rounded bg-surface2 object-cover"
                    repli={
                      <span className="flex aspect-[2/3] h-full items-center justify-center overflow-hidden rounded bg-surface2 px-1.5 text-center text-xs text-textDim">
                        <span className="line-clamp-4">{work.title}</span>
                      </span>
                    }
                  />
                  {chosen && (
                    <span className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-accent text-accentInk">
                      <Star size={15} fill="currentColor" aria-hidden="true" />
                    </span>
                  )}
                </button>
              </li>
            )
          })}
          {shown.length === 0 && <li className="text-textDim">Aucune œuvre de ce nom.</li>}
        </ul>
      </div>
    </>
  )
}
