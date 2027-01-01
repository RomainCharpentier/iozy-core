import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { listEntityTypes } from '@/common/api/entityTypes'
import { readCatalogueCheck, type CatalogueQuestion } from '@/common/api/toCheck'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { queryKeys } from '@/common/lib/queryKeys'

const QUESTIONS: Record<CatalogueQuestion, string> = {
  IDENTITY: 'Identité',
  FRENCH_TITLE: 'Titre français',
  IMAGE: 'Image',
  COPY: 'Édition',
  TOTAL: 'Total',
  CODE: 'Code-barres',
}

/** How many works answer the six questions of a solid catalogue; a number opens the works that do not. */
export function CatalogueCard() {
  const check = useQuery({ queryKey: queryKeys.admin.catalogueCheck, queryFn: readCatalogueCheck })
  const types = useQuery({ queryKey: queryKeys.entityTypes.all, queryFn: listEntityTypes })
  const [open, setOpen] = useState<string | null>(null)

  if (check.isError) return <ErrorBanner message={check.error.message} />
  if (!check.data?.length) return null
  return (
    <div className="flex flex-col gap-4 rounded-2xl barre-verre p-4 ring-1 ring-ligneVerre">
      {check.data.map((category) => {
        const label = types.data?.find((type) => type.id === category.entityTypeId)?.label ?? ''
        const shown = category.answers.find(({ question }) => open === `${category.entityTypeId} ${question}`)
        return (
          <section key={category.entityTypeId} aria-label={label} className="flex flex-col gap-2">
            <h3 className="font-medium text-textPrimary">{label}</h3>
            <ul className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-2">
              {category.answers.map(({ question, asked, weak }) => {
                const key = `${category.entityTypeId} ${question}`
                const solid = asked - weak.length
                return (
                  <li key={question}>
                    <button
                      type="button"
                      disabled={weak.length === 0}
                      aria-expanded={weak.length > 0 ? open === key : undefined}
                      onClick={() => setOpen(open === key ? null : key)}
                      className={`flex min-h-11 w-full flex-col gap-1.5 rounded-xl px-3 py-2 text-left ring-1 enabled:hover:ring-textDim ${
                        open === key ? 'ring-textDim' : 'ring-ligneVerre'
                      }`}
                    >
                      <span className="text-sm text-textDim">{QUESTIONS[question]}</span>{' '}
                      <span className="font-semibold text-textPrimary tabular-nums">
                        {solid} / {asked}
                      </span>
                      <span aria-hidden="true" className="h-1 w-full overflow-hidden rounded-full bg-textPrimary/10">
                        <span
                          className={`block h-full ${weak.length === 0 ? 'bg-ok' : 'bg-warning'}`}
                          style={{ width: `${(solid / asked) * 100}%` }}
                        />
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
            {shown && (
              <ul aria-label={`${label}, ${QUESTIONS[shown.question]}`} className="flex max-h-72 flex-col overflow-y-auto">
                {shown.weak.map(({ id, title, frenchTitle }) => (
                  <li key={id}>
                    <Link
                      to={`/entity/${id}`}
                      state={{ retour: { to: '/administration', libelle: 'Administration' } }}
                      className="flex min-h-11 flex-wrap items-center gap-x-2 text-textPrimary hover:text-accentText"
                    >
                      {title}
                      {frenchTitle && <span className="text-sm text-textDim">« {frenchTitle} »</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}
