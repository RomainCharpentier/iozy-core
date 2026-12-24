import { useMutation } from '@tanstack/react-query'
import { UserPlus } from 'lucide-react'
import { createInvitation } from '@/common/api/admin'
import { BoutonCopier } from '@/common/components/BoutonCopier'
import { ErrorBanner } from '@/common/components/ErrorBanner'

/** A link that creates one account: shown once, handed over by the administrator. */
export function InvitationLink() {
  const link = useMutation({ mutationFn: createInvitation })
  const address = link.data && `${window.location.origin}${import.meta.env.BASE_URL}invitation#${link.data.token}`
  return (
    <div className="flex flex-col items-start gap-2">
      <button type="button" onClick={() => link.mutate()} disabled={link.isPending} className="btn-secondaire">
        <UserPlus size={16} aria-hidden="true" />
        Inviter quelqu’un
      </button>
      {link.isError && <ErrorBanner message={link.error.message} />}
      {link.data && address && (
        <div role="status" className="flex w-full flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-sm break-all text-textPrimary">{address}</span>
          <BoutonCopier texte={address} libelle="Copier le lien" />
          <span className="text-xs text-textDim">
            Une seule fois, jusqu’au {new Date(link.data.expiresAt).toLocaleDateString('fr-FR')}
          </span>
        </div>
      )}
    </div>
  )
}
