import { Link } from 'react-router-dom'
import { Camera, ScanBarcode } from 'lucide-react'

/** The two other ways to add, beside the large search field. `photo` off: the screen shows its own way to the photo. `compact`: icons alone on a phone, beside the field. */
export function AjouterAutrement({ photo = true, compact = false }: { photo?: boolean; compact?: boolean }) {
  const button = `btn-plat h-13 ${compact ? 'max-sm:w-13 max-sm:px-0 sm:px-5.5' : 'flex-1 px-5.5 sm:flex-none'}`
  const label = compact ? 'max-sm:sr-only' : undefined
  return (
    <>
      <Link to="/scan" className={button}>
        <ScanBarcode size={18} aria-hidden="true" />
        <span className={label}>Scanner</span>
      </Link>
      {photo && (
        <Link to="/import-photo" className={button}>
          <Camera size={18} aria-hidden="true" />
          <span className={label}>Photographier</span>
        </Link>
      )}
    </>
  )
}
