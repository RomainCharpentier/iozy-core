import { useState } from 'react'
import { initiales } from '@/common/lib/initiales'

/**
 * The face of an account: its photo, or the initials of its pseudo when it
 * has none or the photo does not load. The caller gives the round frame;
 * the photo fills it.
 */
export function AvatarCompte({ pseudo, src }: { pseudo: string; src: string | null }) {
  const [echec, setEchec] = useState<string | null>(null)
  if (src && echec !== src) {
    return <img src={src} alt="" onError={() => setEchec(src)} className="h-full w-full rounded-full object-cover" />
  }
  return <>{initiales(pseudo) || 'IO'}</>
}
