import { Link } from 'react-router-dom'
import { Jaquette } from '@/common/components/Jaquette'
import type { SharedFavoriteDto } from '@/common/types/share'

/**
 * A cover in its own shape: the caller gives the height, the image its width.
 * It opens the page of the work for someone signed in, and stays still for a
 * visitor without an account, who has no such page.
 */
export function ProfileCover({
  work,
  linked,
  className = '',
  imageClassName = 'h-full w-auto min-w-14',
  loading,
  onShape,
  flight,
}: {
  work: SharedFavoriteDto
  linked: boolean
  className?: string
  imageClassName?: string
  loading?: 'eager'
  onShape?: (ratio: number) => void
  /** The same name before and after a change of the page: the cover glides (see changerAvecVols). */
  flight?: string
}) {
  const image = (
    <Jaquette
      src={work.coverImageUrl}
      loading={loading}
      onShape={onShape}
      className={`rounded-lg bg-surface2 object-cover shadow-[0_18px_34px_-14px_rgb(0_0_0/0.7)] ${imageClassName}`}
      repli={
        <span
          aria-hidden="true"
          className="flex aspect-[2/3] h-full items-center justify-center overflow-hidden rounded-lg bg-surface2 px-1.5 text-center text-xs text-textDim"
        >
          <span className="line-clamp-4">{work.title}</span>
        </span>
      }
    />
  )
  if (!linked) {
    return (
      // `relative` holds the hidden name: without it, it leaves a scrolling row and widens the page.
      <span title={work.title} data-vol={flight} className={`relative block ${className}`}>
        {image}
        <span className="sr-only">{work.title}</span>
      </span>
    )
  }
  return (
    <Link
      to={`/entity/${work.entityId}`}
      title={work.title}
      data-vol={flight}
      aria-label={`${work.title} : ouvrir la fiche`}
      className={`block transition-opacity hover:opacity-85 ${className}`}
    >
      {image}
    </Link>
  )
}
