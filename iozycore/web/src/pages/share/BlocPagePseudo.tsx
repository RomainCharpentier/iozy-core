import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getProfileVisibility, setProfileVisibility } from '@/common/api/share'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { queryKeys } from '@/common/lib/queryKeys'
import { BoutonCopier, Interrupteur } from './Commandes'
import { adresseDuProfil } from './usePartage'

/**
 * The public page by pseudo (owner, 2026-12-10): open by default, with the
 * sections chosen below. One switch closes it.
 */
export function BlocPagePseudo({ pseudo }: { pseudo: string }) {
  const queryClient = useQueryClient()
  const visibilite = useQuery({ queryKey: queryKeys.profileVisibility, queryFn: getProfileVisibility })
  const changer = useMutation({
    mutationFn: setProfileVisibility,
    onSuccess: (etat) => queryClient.setQueryData(queryKeys.profileVisibility, etat),
  })
  const ouverte = visibilite.data?.open ?? false
  return (
    <section aria-labelledby="titre-page-pseudo" className="flex flex-col gap-2 border-t border-ligneVerre pt-6">
      <h2 id="titre-page-pseudo" className="pb-1 font-display text-bloc font-bold tracking-[-0.03em] text-textPrimary">
        Page à ton pseudo
      </h2>
      <Interrupteur
        titre="Page publique"
        detail={adresseDuProfil(pseudo)}
        actif={ouverte}
        desactive={visibilite.isPending || changer.isPending}
        onBasculer={(valeur) => changer.mutate(valeur)}
      />
      {ouverte && <BoutonCopier texte={adresseDuProfil(pseudo)} libelle="Copier l’adresse" primaire={false} />}
      {(visibilite.error ?? changer.error) && <ErrorBanner message={(visibilite.error ?? changer.error)!.message} />}
    </section>
  )
}
