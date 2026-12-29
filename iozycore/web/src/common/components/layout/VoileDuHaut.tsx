import { useEffect, useState } from 'react'

/**
 * A veil behind the bars: what scrolls under them fades out instead of showing
 * through. At the top of the page nothing is under them, and the colour of the
 * cover goes up to the edge of the screen.
 */
export function VoileDuHaut() {
  const [defile, setDefile] = useState(() => window.scrollY > 0)
  useEffect(() => {
    const lire = () => setDefile(window.scrollY > 0)
    window.addEventListener('scroll', lire, { passive: true })
    return () => window.removeEventListener('scroll', lire)
  }, [])
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-x-0 top-0 z-30 h-24 bg-gradient-to-b from-background from-55% via-background/85 via-75% to-transparent transition-opacity duration-200 lg:h-28 ${defile ? '' : 'opacity-0'}`}
    />
  )
}
