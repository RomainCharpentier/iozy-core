import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ShieldMinus, ShieldPlus, Trash2 } from 'lucide-react'
import { listerComptes, setAdministrator, supprimerCompte, type CompteAdministre } from '@/common/api/admin'
import { queryKeys } from '@/common/lib/queryKeys'
import { useAuth } from '@/common/hooks/useAuth'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { EnTeteSection } from '@/common/components/EnTeteSection'
import { CLASSE_CARTE } from '@/common/components/Carte'
import { LienRetour } from '@/common/components/LienRetour'
import { Squelette } from '@/common/components/Squelette'
import { createInvitation } from '@/common/api/admin'
import { InvitationLink } from '@/common/components/InvitationLink'
import { ResetLink } from './ResetLink'

/**
 * The accounts of the instance - for whoever answers for them.
 *
 * <h2>What this screen does not show</h2>
 * No data of any person. A username, an address, a date, and
 * <b>numbers</b>: the isolation by owner is complete, and nothing here
 * opens it. An administrator answers for the machine, not for the collections that
 * live on it.
 *
 * <h2>Why the numbers are there, and not small</h2>
 * They do not decorate: they are what one reads before deleting. "412
 * possessions" and "aucune donnée" are not deleted with the same gesture, and a
 * screen that only showed usernames would make the decision
 * blindly.
 *
 * <h2>The deletion is final</h2>
 * It takes away ownerships, wishes, experiences, rankings and analyses. No
 * trash, no undo - hence the two-step confirmation, same
 * pattern as the deletion of a work page, and the sentence that names what goes away.
 * The <b>catalog</b>, for its part, is shared and is not touched.
 */
export function ComptesPage() {
  const { compte: moi } = useAuth()
  const queryClient = useQueryClient()
  const [asked, setAsked] = useState<{ id: string; gesture: Gesture } | null>(null)

  const comptesQuery = useQuery({ queryKey: queryKeys.admin.comptes, queryFn: listerComptes })

  const action = useMutation({
    mutationFn: ({ compte, gesture }: { compte: CompteAdministre; gesture: Gesture }) =>
      gesture === 'delete' ? supprimerCompte(compte.id) : setAdministrator(compte.id, !compte.admin),
    onSuccess: () => {
      setAsked(null)
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.comptes })
    },
  })

  function ask(id: string, gesture: Gesture) {
    action.reset()
    setAsked({ id, gesture })
  }

  return (
    <div className="flex flex-col gap-5">
      <LienRetour parDefaut={{ to: '/administration', libelle: 'Administration' }} />

      <EnTeteSection
        niveau={1}
        titre="Comptes"
      />
      <InvitationLink label="Inviter quelqu’un" path="invitation" create={createInvitation} />

      {comptesQuery.isError && <ErrorBanner message={comptesQuery.error.message} />}
      {comptesQuery.isLoading && <Squelette lignes={3} />}

      <ul className="flex flex-col gap-2">
        {(comptesQuery.data ?? []).map((compte) => (
          <li key={compte.id} className={CLASSE_CARTE}>
            <LigneCompte
              compte={compte}
              cestMoi={compte.id === moi?.id}
              asked={asked?.id === compte.id ? asked.gesture : null}
              onDemander={(gesture) => ask(compte.id, gesture)}
              onAnnuler={() => setAsked(null)}
              onConfirmer={(gesture) => action.mutate({ compte, gesture })}
              enCours={action.isPending}
            />
            {asked?.id === compte.id && action.isError && <ErrorBanner message={action.error.message} />}
          </li>
        ))}
      </ul>
    </div>
  )
}

type Gesture = 'delete' | 'role'

/** What the account would destroy, in full words - "rien" when it is nothing. */
function resumeDuVolume(compte: CompteAdministre): string {
  if (compte.volume.total === 0) return 'Aucune donnée'
  const morceaux = [
    [compte.volume.possessions, 'possession', 'possessions'],
    [compte.volume.envies, 'envie', 'envies'],
    [compte.volume.experiences, 'expérience', 'expériences'],
    [compte.volume.classements, 'classement', 'classements'],
    [compte.volume.analyses, 'analyse', 'analyses'],
  ] as const
  return morceaux
    .filter(([combien]) => combien > 0)
    .map(([combien, singulier, pluriel]) => `${combien} ${combien > 1 ? pluriel : singulier}`)
    .join(' · ')
}

function LigneCompte({
  compte,
  cestMoi,
  asked,
  onDemander,
  onAnnuler,
  onConfirmer,
  enCours,
}: {
  compte: CompteAdministre
  cestMoi: boolean
  asked: Gesture | null
  onDemander: (gesture: Gesture) => void
  onAnnuler: () => void
  onConfirmer: (gesture: Gesture) => void
  enCours: boolean
}) {
  const creeLe = new Date(compte.creeLe).toLocaleDateString('fr-FR')

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-textPrimary">{compte.pseudo}</span>
            {compte.admin && (
              <span className="pastille bg-accentTint text-accentText">
                Administrateur
              </span>
            )}
            {/* Recognizing oneself in a list of accounts avoids looking for
                why the "Supprimer" button is missing on that row. */}
            {cestMoi && <span className="text-xs text-textDim">(toi)</span>}
          </span>
          <span className="text-xs text-textDim">{compte.email}</span>
          <span className="text-xs text-faint">
            Inscrit le {creeLe} · {resumeDuVolume(compte)}
          </span>
        </div>

        {/* No button on one's own row: the server refuses this gesture (409),
            and offering an action only to announce a refusal is a door
            painted on a wall. */}
        {!cestMoi && !asked && (
          <div className="flex flex-wrap gap-2">
            <ResetLink accountId={compte.id} />
            <button type="button" onClick={() => onDemander('role')} className="btn-discret">
              {compte.admin ? <ShieldMinus size={14} /> : <ShieldPlus size={14} />}
              {compte.admin ? 'Retirer le rôle' : 'Nommer administrateur'}
            </button>
            <button
              type="button"
              onClick={() => onDemander('delete')}
              className="flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-danger/35 px-3 text-secondaire font-medium text-dangerText hover:border-dangerText hover:bg-dangerText hover:text-dangerInk"
            >
              <Trash2 size={14} />
              Supprimer
            </button>
          </div>
        )}
      </div>

      {asked === 'role' && (
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm text-textPrimary">
            {compte.admin
              ? `Retirer le rôle d’administrateur à « ${compte.pseudo} » ?`
              : `Nommer « ${compte.pseudo} » administrateur ? Ce compte pourra supprimer les autres, le tien compris.`}
          </p>
          <button type="button" onClick={() => onConfirmer('role')} disabled={enCours} className="btn-primaire">
            Confirmer
          </button>
          <button type="button" onClick={onAnnuler} className="btn-discret">
            Annuler
          </button>
        </div>
      )}

      {asked === 'delete' && (
        <div className="flex flex-col gap-2.5">
          <p className="text-sm text-dangerText">
            Supprimer définitivement le compte « {compte.pseudo} » et tout ce qu'il contient
            {compte.volume.total > 0 ? ` (${resumeDuVolume(compte).toLowerCase()})` : ''} ? Les œuvres du catalogue
            restent, elles sont partagées. Cette action est irréversible.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onConfirmer('delete')}
              disabled={enCours}
              className="rounded-xl bg-danger px-3.5 py-2.5 text-secondaire font-semibold text-dangerInk disabled:opacity-50"
            >
              {enCours ? 'Suppression...' : 'Confirmer la suppression'}
            </button>
            <button type="button" onClick={onAnnuler} className="rounded-xl px-3.5 py-2.5 text-secondaire text-textDim">
              Annuler
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
