import { Link } from 'react-router-dom'
import { Jaquette } from '@/common/components/Jaquette'
import { jourDe } from '@/common/lib/espacePartage'
import { gradientFor } from '@/common/theme/gradient'
import type { SharedNewsDto } from '@/common/types/share'
import { RatingBadge } from './RatingBadge'

const VERB: Record<SharedNewsDto['kind'], string> = {
  ADDED: 'A ajouté',
  STARTED: 'A commencé',
  PLAYED: 'A joué à',
  FINISHED: 'A terminé',
  DROPPED: 'A abandonné',
  RATED: 'A noté',
  COMMENTED: 'A commenté',
}

/**
 * What the account did lately, in words (owner, 2026-12-29): what it added, started,
 * finished, rated and wrote. In one column, the last three only: the works come right after.
 */
export function ProfileActivity({ news, linked }: { news: SharedNewsDto[]; linked: boolean }) {
  return (
    <section aria-label="Activité" className="min-w-0">
      <h2 className="flex min-h-11 items-center font-display text-section font-bold tracking-[-0.02em] text-textPrimary">Activité</h2>
      <ul className="mt-2">
        {news.map((one) => {
          const line = (
            <>
              <span className="flex h-16.5 items-start">
                <Jaquette
                  src={one.coverImageUrl}
                  className="max-h-16.5 max-w-full rounded-[5px] shadow-[0_10px_20px_-10px_rgb(0_0_0/0.7)]"
                  repli={<span className="block h-full w-11 rounded" style={{ background: gradientFor(one.title) }} />}
                />
              </span>
              <span className="min-w-0">
                <span className="line-clamp-2 leading-snug text-textPrimary">
                  {VERB[one.kind]} <strong className="font-bold group-hover:underline">{one.title}</strong>
                </span>{' '}
                <time dateTime={one.day} className="block text-[0.9375rem] text-textDim">
                  {jourDe(one.day)}
                </time>
                {one.comment && (
                  <q className="mt-2 block w-fit rounded-2xl rounded-tl bg-softBtn px-3.5 py-2 text-[0.9375rem] text-textPrimary [quotes:none]">
                    <span className="line-clamp-4">{one.comment}</span>
                  </q>
                )}
              </span>{' '}
              {one.rating !== null && <RatingBadge rating={one.rating} />}
            </>
          )
          const className = 'group grid grid-cols-[4.125rem_minmax(0,1fr)_auto] items-start gap-3.5 py-4'
          return (
            <li key={`${one.kind}-${one.entityId}`} className="border-t border-line first:border-t-0 @max-5xl:nth-[n+4]:hidden">
              {linked ? (
                <Link to={`/entity/${one.entityId}`} className={className}>
                  {line}
                </Link>
              ) : (
                <div className={className}>{line}</div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
