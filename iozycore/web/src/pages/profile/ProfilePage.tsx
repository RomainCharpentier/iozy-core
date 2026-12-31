import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Plus, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/common/hooks/useAuth'
import { createFriendInvitation } from '@/common/api/friends'
import { getMySpace, myAvatarAddress } from '@/common/api/share'
import { jaquetteDeFond, showsNothing } from '@/common/lib/espacePartage'
import { queryKeys } from '@/common/lib/queryKeys'
import { usePleinCadre } from '@/common/components/pleinCadre/usePleinCadre'
import { InvitationLink } from '@/common/components/InvitationLink'
import { EspacePartage } from '@/common/components/EspacePartage'
import { Squelette } from '@/common/components/Squelette'
import { ChoixFavoris } from './ChoixFavoris'

/**
 * Profil is the public page (owner, 2026-12-12). For its owner alone: all their
 * ratings and comments (2026-12-29), the first gesture of an empty profile, and
 * the choice of the favorites (2026-12-15). The photo and the visibility live
 * in Réglages, the figures and the rankings in the tools of Ma collection.
 */
export function ProfilePage() {
  const { compte } = useAuth()
  const [choosing, setChoosing] = useState(false)
  const espace = useQuery({ queryKey: queryKeys.mySpace, queryFn: getMySpace, enabled: !!compte })
  usePleinCadre(jaquetteDeFond(espace.data))

  if (!compte) return null
  const avatarVersion = espace.data?.avatarVersion ?? compte.avatarVersion ?? null

  return (
    <div className="flex flex-col gap-10 lg:pt-4">
      {espace.data ? (
        <EspacePartage
          pseudo={compte.pseudo}
          data={espace.data}
          avatar={myAvatarAddress(avatarVersion)}
          lienFiche
          onChooseFavorites={() => setChoosing(true)}
          actions={
            <div className="flex flex-col items-center gap-2.5">
              {showsNothing(espace.data) ? (
              <Link to="/add" className="btn-primaire">
                <Plus size={18} aria-hidden="true" />
                Ajouter une œuvre
              </Link>
            ) : (
              espace.data.favorites.length === 0 && (
                <button type="button" onClick={() => setChoosing(true)} className="btn-secondaire">
                  <Star size={16} aria-hidden="true" />
                  Choisir mes favoris
                </button>
              )
            )}
              <InvitationLink centered label="Inviter un ami" path="friend-invitation" create={createFriendInvitation} />
            </div>
          }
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
      {choosing && espace.data && <ChoixFavoris space={espace.data} onClose={() => setChoosing(false)} />}
    </div>
  )
}
