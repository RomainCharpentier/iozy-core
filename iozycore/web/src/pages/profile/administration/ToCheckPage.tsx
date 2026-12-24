import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, CheckCheck, Pencil, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { listEntityTypes } from '@/common/api/entityTypes'
import { confirmWork, listWorksToCheck, type WorkToCheck } from '@/common/api/toCheck'
import { CLASSE_CARTE } from '@/common/components/Carte'
import { EnTeteSection } from '@/common/components/EnTeteSection'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { EtatVide } from '@/common/components/EtatVide'
import { Jaquette } from '@/common/components/Jaquette'
import { LienRetour } from '@/common/components/LienRetour'
import { ReserveeAdministrateur } from '@/common/components/ReserveeAdministrateur'
import { Squelette } from '@/common/components/Squelette'
import { useAuth } from '@/common/hooks/useAuth'
import { coverImageUrlFrom } from '@/common/lib/coverImage'
import { getEntityTypeVisual } from '@/common/lib/entityTypeVisuals'
import { queryKeys } from '@/common/lib/queryKeys'
import { formatReleaseDate, RELEASE_DATE_ATTRIBUTE_KEY } from '@/common/lib/releaseDate'
import { gradientFor } from '@/common/theme/gradient'
import type { EntityResponse, EntityTypeDto } from '@/common/types/api'
import { FixWorkForm } from './FixWorkForm'
import { WorkCover, WorkPicker } from '@/common/components/WorkPicker'

/**
 * What is wrong in the shared catalogue: the works typed by hand that the language model did not
 * recognize, or has not read yet, then any other work, found by its title.
 */
export function ToCheckPage() {
  const { compte } = useAuth()
  if (compte?.admin !== true) return <ReserveeAdministrateur titre="Corriger les œuvres" />
  return <ToCheck />
}

function ToCheck() {
  const works = useQuery({ queryKey: queryKeys.admin.toCheck, queryFn: listWorksToCheck })
  const types = useQuery({ queryKey: queryKeys.entityTypes.all, queryFn: listEntityTypes })

  return (
    <div className="flex flex-col gap-5">
      <LienRetour parDefaut={{ to: '/administration', libelle: 'Administration' }} />
      <EnTeteSection niveau={1} titre="Corriger les œuvres" />
      {works.isError && <ErrorBanner message={works.error.message} />}
      {works.isLoading && <Squelette lignes={3} />}
      {works.data?.length === 0 && <EtatVide icone={CheckCheck} titre="Rien à vérifier" />}
      <ul className="flex flex-col gap-3">
        {works.data?.map((work) => (
          <li key={work.id}>
            <Line work={work} type={types.data?.find((type) => type.id === work.entityTypeId)} />
          </li>
        ))}
      </ul>
      <OtherWork />
    </div>
  )
}

function OtherWork() {
  const [chosen, setChosen] = useState<EntityResponse | null>(null)
  return (
    <section aria-labelledby="autre-oeuvre" className="flex flex-col gap-3">
      <h2 id="autre-oeuvre" className="font-display text-section font-bold tracking-[-0.02em] text-textPrimary">
        Une autre œuvre
      </h2>
      {chosen ? (
        <div className="flex flex-wrap gap-4">
          <WorkCover work={chosen} className="w-24 self-start" />
          <div className="min-w-0 flex-1 basis-60">
            <FixWorkForm work={chosen} onClose={() => setChosen(null)} />
          </div>
        </div>
      ) : (
        <WorkPicker label="Titre de l’œuvre" onPick={setChosen} />
      )}
    </section>
  )
}

function Line({ work, type }: { work: WorkToCheck; type: EntityTypeDto | undefined }) {
  const queryClient = useQueryClient()
  const [fixing, setFixing] = useState(false)
  const confirm = useMutation({
    mutationFn: () => confirmWork(work.id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.works.detail(work.id) })
      return queryClient.invalidateQueries({ queryKey: queryKeys.admin.toCheck })
    },
  })
  const facts = [type?.label, formatReleaseDate(work.attributes[RELEASE_DATE_ATTRIBUTE_KEY])].filter(Boolean).join(' · ')

  return (
    <div className={`${CLASSE_CARTE} flex flex-wrap items-center gap-4`}>
      <Link
        to={`/entity/${work.id}`}
        state={{ retour: { to: '/administration/a-verifier', libelle: 'Corriger les œuvres' } }}
        className="flex min-w-0 flex-1 basis-60 items-center gap-4 text-textPrimary hover:text-accentText"
      >
        <span className={`relative w-16 shrink-0 overflow-hidden rounded-lg ${getEntityTypeVisual(type).aspectClassName}`}>
          <Jaquette
            src={coverImageUrlFrom(work.attributes)}
            repli={<span className="absolute inset-0" style={{ background: gradientFor(work.title) }} />}
            className="absolute inset-0 h-full w-full object-cover"
          />
        </span>
        <span className="flex min-w-0 flex-col gap-1">
          <span className="font-medium">{work.title}</span>
          <span className="text-sm text-textDim">{facts}</span>
          <span className="text-sm text-warning">{work.doubt ?? "L’IA n’a pas encore répondu"}</span>
        </span>
      </Link>
      <button
        type="button"
        onClick={() => confirm.mutate()}
        disabled={confirm.isPending}
        aria-label={`Valider ${work.title}`}
        className="btn-secondaire"
      >
        <Check size={16} />
        Valider
      </button>
      <button
        type="button"
        onClick={() => setFixing(!fixing)}
        aria-expanded={fixing}
        aria-label={`Corriger ${work.title}`}
        className="btn-secondaire"
      >
        {fixing ? <X size={16} /> : <Pencil size={16} />}
        Corriger
      </button>
      {fixing && (
        <FixWorkForm
          work={work}
          label="Enregistrer et valider"
          after={() => confirmWork(work.id)}
          onClose={() => setFixing(false)}
        />
      )}
      {confirm.isError && <ErrorBanner message={confirm.error.message} />}
    </div>
  )
}
