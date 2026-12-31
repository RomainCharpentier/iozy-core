import { Link } from 'react-router-dom'
import { Camera, ScanBarcode } from 'lucide-react'

/** The two other ways to add, beside the large search field. `photo` off: the screen shows its own way to the photo. */
export function AjouterAutrement({ photo = true }: { photo?: boolean }) {
  return (
    <>
      <Link to="/scan" className="btn-plat h-13 flex-1 px-5.5 sm:flex-none">
        <ScanBarcode size={18} aria-hidden="true" />
        Scanner
      </Link>
      {photo && (
        <Link to="/import-photo" className="btn-plat h-13 flex-1 px-5.5 sm:flex-none">
          <Camera size={18} aria-hidden="true" />
          Photographier
        </Link>
      )}
    </>
  )
}
