import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { sansCoinCorne, useCoverAddress } from '@/common/lib/coverAddress'

type Props = {
  /** The URL of the cover. Absent or empty: `repli` is rendered directly. */
  src: string | null | undefined
  /** Another cover, when the first is absent or does not load: the one of the work behind a volume. */
  secours?: string | null
  /** The classes of the image itself. */
  className?: string
  /**
   * What is displayed instead. Each screen already had its own for the case
   * "no cover at all" - a flat color, a volume number, a small title.
   * We pass it back to it as it is: the rendering does not change by one pixel,
   * only the failure case joins the absence case.
   */
  repli: ReactNode
  /** Lazy by default (batch 141): a list of volumes or suggestions
   *  only loads what is close to the screen. `eager` for the cover of the
   *  hero of a detail page, which is always the first thing we see. */
  loading?: 'lazy' | 'eager'
  /** The style of the image itself: a spine shows one slice of the cover (object-position). */
  style?: CSSProperties
  /** Told the width over the height once the image is there: for a layout that keeps each cover in its own shape. */
  onShape?: (ratio: number) => void
}

/**
 * A cover that has a plan B.
 *
 * <h2>The flaw</h2>
 * Twenty-one `img` tags in the application, <b>only one</b> handled
 * `onError` (CoverTile). Everywhere else, a URL that no longer answered left
 * a hole: the frame keeps its size, nothing is displayed in it. Measured on the detail page
 * of a work, the most visible image of the application - 112 × 168 pixels of
 * emptiness, and the container without any background behind.
 *
 * <p>This is not a lab case: these URLs point to external hosts
 * (Google Books, BGG). They break, change, or refuse to be
 * displayed from another site - and the application knows nothing about it until
 * the image has tried to load.
 *
 * <h2>Why a component</h2>
 * The remedy fits in one `onError`, but written twenty times it would be forgotten the
 * twenty-first time - which is exactly what happened. Here the rule lives in a
 * single place.
 */
export function Jaquette({ src, secours, className, repli, loading = 'lazy', style, onShape }: Props) {
  // We remember the faulty URLs, not a simple boolean: otherwise, fixing the
  // cover of a series ("Modifier la couverture") would leave the fallback
  // displayed for the NEW URL, which has never failed.
  const [echecs, setEchecs] = useState<string[]>([])
  // The URL that has ARRIVED, for the same reason: a new cover starts
  // invisible again until it is really there.
  const [urlChargee, setUrlChargee] = useState<string | null>(null)
  const ref = useRef<HTMLImageElement>(null)

  // An image served from the cache is complete before React attaches
  // `onLoad` in some browsers: it would stay invisible for ever.
  // A BnF cover goes through the server (see coverAddress). No direct address as
  // a plan B: when the server holds the BnF back, a direct load is the very burst
  // that gets the address blocked.
  const versAdresse = useCoverAddress()
  const adresse = [src, secours]
    .filter((url) => !!url)
    .map((url) => versAdresse(sansCoinCorne(url!)))
    .find((url) => !echecs.includes(url))

  useEffect(() => {
    const img = ref.current
    if (adresse && img && img.complete && img.naturalWidth > 0) setUrlChargee(adresse)
  }, [adresse])

  if (!adresse) return <>{repli}</>

  // Fades in once downloaded (batch 191): a cover that pops in over its
  // fallback, a few hundred milliseconds after the page, read as a glitch.
  // Once there, no opacity of its own: a caller's (a faded missing volume)
  // must win, and `opacity-100` here silently beat it (2026-12-10).
  const arrivee = urlChargee === adresse
  return (
    <img
      ref={ref}
      src={adresse}
      alt=""
      loading={loading}
      style={style}
      onLoad={(e) => {
        setUrlChargee(adresse)
        const { naturalWidth, naturalHeight } = e.currentTarget
        if (naturalHeight > 0) onShape?.(naturalWidth / naturalHeight)
      }}
      onError={() => setEchecs((avant) => [...avant, adresse])}
      className={`${className ?? ''} transition-opacity duration-300 ${arrivee ? '' : 'opacity-0'}`}
    />
  )
}
