import { useQuery } from '@tanstack/react-query'
import { Users } from 'lucide-react'
import { getFriendsActivity } from '@/common/api/friends'
import { EnTeteSection } from '@/common/components/EnTeteSection'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { EtatVide } from '@/common/components/EtatVide'
import { LienRetour } from '@/common/components/LienRetour'
import { Squelette } from '@/common/components/Squelette'
import { queryKeys } from '@/common/lib/queryKeys'
import { FriendNewsPage } from './FriendNewsPage'

/** All the news of the friends: the home page shows only the last ones. */
export function FriendsPage() {
  const news = useQuery({ queryKey: queryKeys.allFriendsActivity, queryFn: () => getFriendsActivity(true), staleTime: 0 })
  const tiles = news.data ?? []
  return (
    <div className="flex flex-col gap-8">
      <div className="flex">
        <LienRetour pill parDefaut={{ to: '/', libelle: 'Accueil' }} />
      </div>
      {/* The latest news takes the place of the title once it is there. */}
      {tiles.length > 0 ? <h1 className="sr-only">Tes amis</h1> : <EnTeteSection niveau={1} titre="Tes amis" />}
      {news.isError && <ErrorBanner message={`L’activité de tes amis n’a pas pu être chargée : ${news.error.message}`} />}
      {news.isLoading && <Squelette lignes={6} />}
      {news.data?.length === 0 && <EtatVide icone={Users} titre="Rien pour l’instant" />}
      {tiles.length > 0 && <FriendNewsPage tiles={tiles} />}
    </div>
  )
}
