import { Fragment, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Plus, Trash2 } from 'lucide-react'
import { listEntityTypes, deleteEntityType } from '@/common/api/entityTypes'
import { queryKeys } from '@/common/lib/queryKeys'
import { ApiError } from '@/common/api/client'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { getEntityTypeVisual } from '@/common/lib/entityTypeVisuals'
import { EnTeteSection } from '@/common/components/EnTeteSection'
import { LienRetour } from '@/common/components/LienRetour'
import { Squelette } from '@/common/components/Squelette'
import { ReserveeAdministrateur } from '@/common/components/ReserveeAdministrateur'
import { useAuth } from '@/common/hooks/useAuth'

/** Dynamic type editor: list of the collection categories (the
 * 3 historical MVP types + any type created by the user). Reachable
 * from Paramètres > Administration avancée (see AdministrationPage) -
 * no 6th tab in the thumb bar, technical configuration touched once
 * then forgotten, not a tool consulted at every session. */
export function EntityTypesPage() {
  const { compte } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const entityTypesQuery = useQuery({ queryKey: queryKeys.entityTypes.all, queryFn: listEntityTypes })
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  /** The type whose deletion is waiting for confirmation - same idiom as
   * EditionsPage: an inline panel, under the concerned row, rather than a
   * window.confirm torn out of the application theme. */
  const [confirmingId, setConfirmingId] = useState<string | null>(null)

  const deleteMutation = useMutation({
    mutationFn: deleteEntityType,
    onSuccess: () => {
      setErrorMessage(null)
      setConfirmingId(null)
      queryClient.invalidateQueries({ queryKey: queryKeys.entityTypes.all })
    },
    onError: (error, id) => {
      // The panel closes: the error message lives at the top of the page, it
      // would stay hidden behind a confirmation that is still open.
      setConfirmingId(null)
      const type = entityTypesQuery.data?.find((t) => t.id === id)
      if (error instanceof ApiError && error.status === 409) {
        setErrorMessage(
          `« ${type?.label ?? 'Cette catégorie'} » est encore utilisée par des œuvres : impossible à supprimer.`,
        )
      } else {
        setErrorMessage(`Échec de la suppression de « ${type?.label ?? 'cette catégorie'} ».`)
      }
    },
  })

  if (compte?.admin !== true) return <ReserveeAdministrateur titre="Catégories" />

  return (
    <div className="flex flex-col gap-5">
      <LienRetour parDefaut={{ to: '/administration', libelle: 'Administration' }} />

      <EnTeteSection
        niveau={1}
        titre="Catégories"
        action={
          <button
            type="button"
            onClick={() => navigate('/types/new')}
            className="btn-primaire"
          >
            <Plus size={16} />
            Nouvelle catégorie
          </button>
        }
      />

      {errorMessage && <ErrorBanner message={errorMessage} />}
      {entityTypesQuery.isError && <ErrorBanner message={entityTypesQuery.error.message} />}
      {entityTypesQuery.isLoading && <Squelette lignes={3} />}

      {/* Without it, someone who deleted their types saw a title, a button,
          and nothing between the two - a page that looks unfinished rather than
          empty. The case is reachable: the three starting types can be
          deleted. */}
      {entityTypesQuery.isSuccess && entityTypesQuery.data.length === 0 && (
        <p className="text-textDim">
          Aucune catégorie pour l'instant.
        </p>
      )}

      <ul className="flex flex-col gap-2">
        {(entityTypesQuery.data ?? []).map((type) => {
          const { icon: Icon, color } = getEntityTypeVisual(type)
          return (
            <li key={type.id} className="flex flex-col gap-2 border-t border-ligneVerre pt-4">
              <div className="flex items-center gap-3">
                <Icon size={20} style={{ color }} className="shrink-0" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => navigate(`/types/${type.id}/edit`)}
                  className="flex min-h-11 flex-1 flex-col justify-center text-left"
                >
                  <p className="text-sm font-medium text-textPrimary">{type.label}</p>
                  <p className="text-xs text-textDim">
                    {type.code}
                    {type.sources.map((source) => (
                      <Fragment key={source.code}>
                        {' · '}
                        {source.enabled ? source.label : <s>{source.label}</s>}
                        {!source.enabled && <span className="sr-only"> (coupée)</span>}
                      </Fragment>
                    ))}
                  </p>
                </button>
                {/* Opens the confirmation, no longer deletes directly: the
                    trash can is one finger away from the edit button that takes
                    the whole row, and a deletion went through at the first click
                    without asking anything or leaving anything to undo. */}
                <button
                  type="button"
                  onClick={() => setConfirmingId(confirmingId === type.id ? null : type.id)}
                  aria-expanded={confirmingId === type.id}
                  aria-label={`Supprimer la catégorie ${type.label}`}
                  title={`Supprimer la catégorie ${type.label}`}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-textDim hover:bg-dangerTint hover:text-dangerText"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              {confirmingId === type.id && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg bg-dangerTint p-2.5">
                  <p className="flex-1 text-xs text-textPrimary">
                    Supprimer « {type.label} » ? Sa couleur, son icône, ses champs personnalisés et ses expériences
                    seront perdus. Une catégorie encore utilisée par des œuvres ne peut pas être supprimée.
                  </p>
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(type.id)}
                    disabled={deleteMutation.isPending}
                    className="rounded-lg bg-danger px-3 py-1.5 text-xs font-semibold text-dangerInk disabled:opacity-50"
                  >
                    Confirmer
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingId(null)}
                    className="rounded-lg px-2 py-1.5 text-xs text-textDim"
                  >
                    Annuler
                  </button>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
