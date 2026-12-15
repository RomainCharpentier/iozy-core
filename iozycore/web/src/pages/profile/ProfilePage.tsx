import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/common/hooks/useAuth'
import { getMySpace, myAvatarAddress } from '@/common/api/share'
import { jaquetteDeFond, showsNothing } from '@/common/lib/espacePartage'
import { queryKeys } from '@/common/lib/queryKeys'
import { usePleinCadre } from '@/common/components/pleinCadre/usePleinCadre'
import { EspacePartage } from '@/common/components/EspacePartage'
import { Squelette } from '@/common/components/Squelette'

/**
 * Profil is the public page as anyone sees it (owner, 2026-12-12): nothing on
 * it is for its owner alone, except the first gesture of an empty profile,
 * which no visitor can open. The photo and the visibility live in Réglages,
 * the figures and the rankings in the tools of Ma collection.
 */
export function ProfilePage() {
  const { compte } = useAuth()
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
          base="/profile"
          lienFiche
          actions={
            showsNothing(espace.data) && (
              <Link to="/add" className="btn-primaire">
                <Plus size={18} aria-hidden="true" />
                Ajouter une œuvre
              </Link>
            )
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
    </div>
  )
}
