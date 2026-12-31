import { useMutation } from '@tanstack/react-query'
import { UserPlus } from 'lucide-react'
import { BoutonCopier } from '@/common/components/BoutonCopier'
import { ErrorBanner } from '@/common/components/ErrorBanner'

/** A link for one person: shown once, handed over by whoever made it. */
export function InvitationLink({ label, path, create, centered = false }: { label: string; centered?: boolean; /** The page the link opens. */ path: string; create: () => Promise<{ token: string; expiresAt: string }> }) {
  const link = useMutation({ mutationFn: create })
  const address = link.data && `${window.location.origin}${import.meta.env.BASE_URL}${path}#${link.data.token}`
  return (
    <div className={`flex flex-col gap-2 ${centered ? 'items-center' : 'items-start'}`}>
      <button type="button" onClick={() => link.mutate()} disabled={link.isPending} className="btn-secondaire">
        <UserPlus size={16} aria-hidden="true" />
        {label}
      </button>
      {link.isError && <ErrorBanner message={link.error.message} />}
      {link.data && address && (
        <div role="status" className={`flex w-full flex-wrap items-center gap-x-3 gap-y-1 ${centered ? 'max-w-2xl justify-center' : ''}`}>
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
