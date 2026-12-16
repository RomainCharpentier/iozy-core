import { useMutation } from '@tanstack/react-query'
import { KeyRound } from 'lucide-react'
import { createResetLink } from '@/common/api/admin'
import { BoutonCopier } from '@/common/components/BoutonCopier'
import { ErrorBanner } from '@/common/components/ErrorBanner'

/** For an account that forgot its password: a link to hand over, shown once and kept nowhere. */
export function ResetLink({ accountId }: { accountId: string }) {
  const link = useMutation({ mutationFn: () => createResetLink(accountId) })
  if (!link.data) {
    return (
      <>
        <button type="button" onClick={() => link.mutate()} disabled={link.isPending} className="btn-discret">
          <KeyRound size={14} aria-hidden="true" />
          Mot de passe oublié
        </button>
        {link.isError && <ErrorBanner message={link.error.message} />}
      </>
    )
  }
  const address = `${window.location.origin}${import.meta.env.BASE_URL}reset-password#${link.data.token}`
  const until = new Date(link.data.expiresAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  return (
    <div role="status" className="flex w-full flex-wrap items-center gap-x-3 gap-y-1">
      <span className="text-sm break-all text-textPrimary">{address}</span>
      <BoutonCopier texte={address} libelle="Copier le lien" />
      <span className="text-xs text-textDim">Une seule fois, jusqu’à {until}</span>
    </div>
  )
}
