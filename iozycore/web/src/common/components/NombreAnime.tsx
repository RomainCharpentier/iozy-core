import { useEffect, useRef, useState } from 'react'
import { mouvementReduit } from '@/common/lib/motion'

/** True when the person accepts motion. No `matchMedia` (tests, old browsers) counts as no. */
function mouvementAutorise(): boolean {
  return typeof window.matchMedia === 'function' && !mouvementReduit()
}

/**
 * A big number that counts up to its value, then follows it when it changes.
 * It ends on the exact value, and shows it at once when motion is reduced or
 * when the value is not a finite number. The shown text is a decoration of
 * the real value: callers that need a name for assistive tools give it apart.
 */
export function NombreAnime({
  valeur,
  format = (n: number) => String(Math.round(n)),
  dureeMs = 900,
  arrivee = false,
}: {
  valeur: number
  format?: (n: number) => string
  dureeMs?: number
  /** Counts up from zero when it appears, for the one big number of a page. */
  arrivee?: boolean
}) {
  const [premier] = useState(() => (arrivee && mouvementAutorise() ? 0 : valeur))
  const [affiche, setAffiche] = useState(premier)
  const depart = useRef(premier)

  useEffect(() => {
    if (!Number.isFinite(valeur) || !mouvementAutorise() || depart.current === valeur) {
      depart.current = valeur
      setAffiche(valeur)
      return
    }
    const de = depart.current
    const debut = performance.now()
    let image = 0
    const pas = (maintenant: number) => {
      const t = Math.min(1, (maintenant - debut) / dureeMs)
      const douce = 1 - Math.pow(1 - t, 3)
      setAffiche(de + (valeur - de) * douce)
      if (t < 1) image = requestAnimationFrame(pas)
      else depart.current = valeur
    }
    setAffiche(de)
    image = requestAnimationFrame(pas)
    return () => cancelAnimationFrame(image)
  }, [valeur, dureeMs])

  return <>{format(affiche)}</>
}
