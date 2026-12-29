import { useQuery } from '@tanstack/react-query'
import { Users } from 'lucide-react'
import { getFriendsActivity } from '@/common/api/friends'
import { EnTeteSection } from '@/common/components/EnTeteSection'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { EtatVide } from '@/common/components/EtatVide'
import { LienRetour } from '@/common/components/LienRetour'
import { Squelette } from '@/common/components/Squelette'
import { queryKeys } from '@/common/lib/queryKeys'
import { FriendNews } from './FilAmis'

/** All the news of the friends: the home page shows only the last ones. */
export function FriendsPage() {
  const news = useQuery({ queryKey: queryKeys.allFriendsActivity, queryFn: () => getFriendsActivity(true), staleTime: 0 })
  return (
    <div className="flex flex-col gap-5">
      <LienRetour parDefaut={{ to: '/', libelle: 'Accueil' }} />
      <EnTeteSection niveau={1} titre="Tes amis" />
      {news.isError && <ErrorBanner message={`L’activité de tes amis n’a pas pu être chargée : ${news.error.message}`} />}
      {news.isLoading && <Squelette lignes={6} />}
      {news.data?.length === 0 && <EtatVide icone={Users} titre="Rien pour l’instant" />}
      {news.data && <FriendNews tiles={news.data} className="lg:grid-cols-2 2xl:grid-cols-3" />}
    </div>
  )
}
