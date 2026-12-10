const ECART = 12
const MARGE = 12

export interface Place {
  left: number
  top: number
  /** The popup grows out of the volume: its transform starts there. */
  origine: string
}

/**
 * Beside the volume, where there is room: right, else left, else under it.
 * Centred when the volume is not on screen (a link opened `?tome=N`).
 */
export function placer(ancre: DOMRect | null, largeur: number, hauteur: number, ecran: { w: number; h: number }): Place {
  const borne = (v: number, max: number) => Math.max(MARGE, Math.min(v, max - MARGE))
  const visible = ancre && ancre.bottom > 0 && ancre.top < ecran.h && ancre.width > 0
  if (!ancre || !visible) {
    return { left: Math.max(MARGE, (ecran.w - largeur) / 2), top: Math.max(MARGE, (ecran.h - hauteur) / 2), origine: 'center' }
  }
  const cx = ancre.left + ancre.width / 2
  const cy = ancre.top + ancre.height / 2
  let left: number
  let top = borne(cy - hauteur / 2, ecran.h - hauteur)
  if (ecran.w - ancre.right >= largeur + ECART + MARGE) left = ancre.right + ECART
  else if (ancre.left >= largeur + ECART + MARGE) left = ancre.left - ECART - largeur
  else {
    left = borne(cx - largeur / 2, ecran.w - largeur)
    top = borne(ancre.bottom + ECART, ecran.h - hauteur)
  }
  return { left, top, origine: `${Math.round(cx - left)}px ${Math.round(cy - top)}px` }
}
