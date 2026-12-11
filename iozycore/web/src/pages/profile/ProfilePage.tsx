import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronRight } from 'lucide-react'
import { useAuth } from '@/common/hooks/useAuth'
import { getMySpace, getProfileVisibility, myAvatarAddress } from '@/common/api/share'
import { jaquetteDeFond } from '@/common/lib/espacePartage'
import { queryKeys } from '@/common/lib/queryKeys'
import { usePleinCadre } from '@/common/components/pleinCadre/usePleinCadre'
import { EspacePartage } from '@/common/components/EspacePartage'
import { Squelette } from '@/common/components/Squelette'
import { PhotoProfil } from './PhotoProfil'

/**
 * Profil is the public page (owner, 2026-12-11): what visitors of /u/pseudo
 * see, the photo and the favorites first, with the controls of its owner.
 * The settings left for their own screen, Réglages.
 *
 * <h2>Even closed</h2>
 * The owner sees the page while it is closed, and the page says that nobody
 * else does.
 *
 * <h2>Then where to go next (lot 229)</h2>
 * The rankings and the figures live on their own screens, one row each.
 */
export function ProfilePage() {
  const { compte } = useAuth()
  const espace = useQuery({ queryKey: queryKeys.mySpace, queryFn: getMySpace, enabled: !!compte })
  const visibilite = useQuery({ queryKey: queryKeys.profileVisibility, queryFn: getProfileVisibility, enabled: !!compte })
  usePleinCadre(jaquetteDeFond(espace.data))

  if (!compte) return null
  const avatarVersion = espace.data?.avatarVersion ?? compte.avatarVersion ?? null

  return (
    <div className="flex flex-col gap-10 lg:pt-4">
      {visibilite.data?.open === false && (
        <p role="status" className="iozy-verre rounded-2xl px-4 py-3 text-sm text-textPrimary">
          Ton profil est privé : personne d’autre ne le voit.{' '}
          <Link to="/settings" className="font-semibold text-accentText underline">
            Le rendre public dans Réglages
          </Link>
        </p>
      )}

      {espace.data ? (
        <EspacePartage
          pseudo={compte.pseudo}
          data={espace.data}
          avatar={myAvatarAddress(avatarVersion)}
          proprietaire
          actions={<PhotoProfil aUnePhoto={avatarVersion !== null} />}
        />
      ) : espace.isError ? (
        <>
          <h1 className="font-display text-outil font-bold text-textPrimary">{compte.pseudo}</h1>
          <p role="alert" className="text-dangerText">
            Impossible de charger ton profil pour le moment.
          </p>
        </>
      ) : (
        <>
          <h1 className="font-display text-outil font-bold text-textPrimary">{compte.pseudo}</h1>
          <Squelette lignes={3} />
        </>
      )}

      <nav aria-label="Aller plus loin" className="flex flex-col border-t border-ligneVerre">
        {[
          { to: '/stats', titre: 'Statistiques' },
          { to: '/tier-lists', titre: 'Tier Lists' },
          { to: '/settings', titre: 'Réglages' },
        ].map((acces) => (
          <Link
            key={acces.to}
            to={acces.to}
            className="flex min-h-14 items-center justify-between gap-4 border-b border-ligneVerre py-3 text-textPrimary transition-colors hover:text-vive"
          >
            <span className="text-section font-bold">{acces.titre}</span>
            <ChevronRight size={16} aria-hidden="true" className="text-textDim" />
          </Link>
        ))}
      </nav>
    </div>
  )
}
