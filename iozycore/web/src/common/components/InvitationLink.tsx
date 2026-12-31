import { useMutation } from '@tanstack/react-query'
import { UserPlus } from 'lucide-react'
import { BoutonCopier } from '@/common/components/BoutonCopier'
import { ErrorBanner } from '@/common/components/ErrorBanner'

/** A link for one person: shown once, handed over by whoever made it. */
export function InvitationLink({ label, path, create, centered = false }: { label: string; centered?: boolean; /** The page the link opens. */ path: string; create: () => Promise<{ token: string; expiresAt: string }> }) {
  const link = useMutation({ mutationFn: create })
  const address = link.data && `${window.location.origin}${import.meta.env.BASE_URL}${path}#${link.data.token}`
  if (link.data && address) {
    return (
      <div className={`entree-douce flex flex-col gap-2 ${centered ? 'w-[min(32rem,calc(100vw-2rem))]' : 'w-full max-w-lg'}`}>
        {/* Too narrow for both, the button goes under the address. */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-[1.625rem] bg-textPrimary/8 p-1.5">
          <input
            readOnly
            aria-label="Lien d’invitation"
            value={address}
            onFocus={(event) => event.target.select()}
            className="h-11 min-w-0 flex-[999_1_12rem] truncate rounded-full bg-transparent px-4 text-sm font-medium text-textPrimary"
          />
          {/* The button pressed a moment ago is gone: the focus comes here. */}
          <BoutonCopier autoFocus texte={address} libelle="Copier" copied="Copié" className="btn-primaire min-h-11 flex-1 px-6" />
        </div>
        <p className={`flex flex-wrap items-center gap-x-3 px-4 text-sm text-textDim ${centered ? 'justify-center' : ''}`}>
          Une seule fois, jusqu’au {new Date(link.data.expiresAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
          <button type="button" onClick={() => link.mutate()} className="btn-discret min-h-9 px-2 text-sm">
            Autre lien
          </button>
        </p>
      </div>
    )
  }
  return (
    <div className={`flex flex-col gap-2 ${centered ? 'items-center' : 'items-start'}`}>
      <button type="button" onClick={() => link.mutate()} disabled={link.isPending} className="btn-secondaire">
        <UserPlus size={16} aria-hidden="true" />
        {label}
      </button>
      {link.isError && <ErrorBanner message={link.error.message} />}
    </div>
  )
}
