import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, CheckCheck } from 'lucide-react'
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
import type { EntityTypeDto } from '@/common/types/api'

/** The works typed by hand that the language model did not recognize, or has not read yet: an administrator settles. */
export function ToCheckPage() {
  const { compte } = useAuth()
  if (compte?.admin !== true) return <ReserveeAdministrateur titre="Œuvres à vérifier" />
  return <ToCheck />
}

function ToCheck() {
  const works = useQuery({ queryKey: queryKeys.admin.toCheck, queryFn: listWorksToCheck })
  const types = useQuery({ queryKey: queryKeys.entityTypes.all, queryFn: listEntityTypes })

  return (
    <div className="flex flex-col gap-5">
      <LienRetour parDefaut={{ to: '/administration', libelle: 'Administration' }} />
      <EnTeteSection niveau={1} titre="Œuvres à vérifier" />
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
    </div>
  )
}

function Line({ work, type }: { work: WorkToCheck; type: EntityTypeDto | undefined }) {
  const queryClient = useQueryClient()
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
        state={{ retour: { to: '/administration/a-verifier', libelle: 'Œuvres à vérifier' } }}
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
      {confirm.isError && <ErrorBanner message={confirm.error.message} />}
    </div>
  )
}
