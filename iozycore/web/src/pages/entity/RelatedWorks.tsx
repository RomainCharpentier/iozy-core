import { useState } from 'react'
import { Check, Heart, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Couverture } from '@/common/components/Tuile'

export interface RelatedWork {
  key: string
  title: string
  cover: string | null
  /** Absent for a visitor: a work with no page yet has nothing to open. */
  to?: string
  state?: unknown
  owned?: boolean
  wanted?: boolean
  busy?: boolean
  onWant?: () => void
  onOwn?: () => void
}

const FIRST = 14

/** Other works, as covers: a click opens the work, the heart wishes it. */
export function RelatedWorks({ title, note, works, busy, brief = false }: { title: string; /** Beside the title, dim. */ note?: string; works: RelatedWork[]; busy: boolean; /** Only the first four on a phone. */ brief?: boolean }) {
  const [all, setAll] = useState(false)
  if (works.length === 0) return null
  return (
    <section aria-label={title} className="flex flex-col gap-3.5">
      <h2 className="font-display text-bloc font-bold tracking-[-0.035em] text-textPrimary">
        {title}
        {note && <span className="text-corps font-normal tracking-normal text-textDim"> {note}</span>}
      </h2>
      <ul className="grid grid-cols-2 gap-x-3.5 gap-y-4.5 sm:grid-cols-4 lg:grid-cols-7 lg:gap-5">
        {(all ? works : works.slice(0, FIRST)).map((work) => (
          <li key={work.key} className={`relative min-w-0 ${brief ? 'max-sm:nth-[n+5]:hidden' : ''}`}>
            {work.to ? (
              <Link to={work.to} state={work.state} title={work.title} className="block">
                <Card work={work} />
              </Link>
            ) : (
              <Card work={work} />
            )}
            {work.owned ? (
              <span role="img" aria-label="Chez toi" className={`${DISC} pointer-events-none right-2 bg-vive text-encreVive`}>
                <Check size={17} strokeWidth={3} aria-hidden="true" />
              </span>
            ) : (
              <>
                {work.onOwn && (
                  <button
                    type="button"
                    aria-label={`J’ai ${work.title}`}
                    title="Je l’ai"
                    disabled={busy || work.busy}
                    onClick={work.onOwn}
                    className={`${DISC} right-14 bg-black/80 text-white`}
                  >
                    <Plus size={17} aria-hidden="true" />
                  </button>
                )}
                {work.onWant && (
                  <button
                    type="button"
                    aria-label={`Je veux ${work.title}`}
                    title="Je le veux"
                    aria-pressed={!!work.wanted}
                    disabled={busy || work.busy}
                    onClick={work.onWant}
                    className={`${DISC} right-2 bg-black/80 text-white`}
                  >
                    <Heart size={17} aria-hidden="true" className={work.wanted ? 'fill-current' : ''} />
                  </button>
                )}
              </>
            )}
          </li>
        ))}
      </ul>
      {works.length > FIRST && (
        <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="btn-secondaire w-fit">
          {all ? 'Réduire la liste' : `Voir les ${works.length - FIRST} autres`}
        </button>
      )}
    </section>
  )
}

function Card({ work }: { work: RelatedWork }) {
  return (
    <>
      <Couverture objet={{ titre: work.title, couverture: work.cover }} titled aspect="aspect-[2/3]" className="w-full rounded-lg" />
      <span className="mt-2 block truncate font-semibold text-textPrimary">{work.title}</span>
    </>
  )
}

const DISC = 'absolute top-2 flex size-[38px] items-center justify-center rounded-full after:absolute after:-inset-1 disabled:opacity-60'
