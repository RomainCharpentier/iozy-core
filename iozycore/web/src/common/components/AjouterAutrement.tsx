import { Link } from 'react-router-dom'
import { Camera, ScanBarcode } from 'lucide-react'

/** The two other ways to add, beside the large search field. */
export function AjouterAutrement() {
  return (
    <>
      <Link to="/scan" className="btn-plat h-15.5 flex-1 px-5.5 sm:flex-none">
        <ScanBarcode size={18} aria-hidden="true" />
        Scanner
      </Link>
      <Link to="/import-photo" className="btn-plat h-15.5 flex-1 px-5.5 sm:flex-none">
        <Camera size={18} aria-hidden="true" />
        Photographier
      </Link>
    </>
  )
}
