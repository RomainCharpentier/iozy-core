import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link2 } from 'lucide-react'
import { mergeEntityAttributes } from '@/common/api/entities'
import { detailsOeuvre, rechercherOeuvrePossedee } from '@/common/api/metadata'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { WorkCover } from '@/common/components/WorkPicker'
import { useDebouncedValue } from '@/common/hooks/useDebouncedValue'
import { creatorFrom } from '@/common/lib/creatorInfo'
import { COVER_IMAGE_ATTRIBUTE_KEY } from '@/common/lib/coverImage'
import { invalidateAfterWorkLooks } from '@/common/lib/invalidations'
import { avecDetails, identifiantsSource } from '@/common/lib/sourceDetails'
import type { EntityResponse, MetadataCandidateDto } from '@/common/types/api'
import { attributsARecharger } from './rechargerSource'

const SHOWN = 6

/** A work typed by hand that a source knows after all: one picks which one, and only its empty fields are filled. */
export function LinkToSource({ work }: { work: EntityResponse }) {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState(work.title)
  const wanted = useDebouncedValue(query.trim(), 400)
  const found = useQuery({
    queryKey: ['linkToSource', work.entityTypeId, wanted],
    queryFn: ({ signal }) => rechercherOeuvrePossedee(work.entityTypeId, wanted, signal),
    enabled: open && wanted !== '',
  })
  // Without an id, nothing would recognize the work next time.
  const candidates = (found.data ?? []).filter((c) => Object.keys(identifiantsSource(c.attributes)).length > 0).slice(0, SHOWN)
  const link = useMutation({
    mutationFn: async (candidate: MetadataCandidateDto) => {
      const details = await detailsOeuvre(work.entityTypeId, identifiantsSource(candidate.attributes)).catch(() => ({}))
      await mergeEntityAttributes(work.id, attributsARecharger(avecDetails(candidate, details), work), 'source')
    },
    onSuccess: () => invalidateAfterWorkLooks(queryClient),
  })

  return (
    <div className="flex flex-col gap-3">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="btn-secondaire w-fit">
        <Link2 size={15} aria-hidden="true" />
        Relier à une source
      </button>
      {open && (
        <>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Titre à la source" className="champ" />
          {found.isError && <ErrorBanner message={found.error.message} />}
          {link.isError && <ErrorBanner message={link.error.message} />}
          {found.isSuccess && candidates.length === 0 && <p className="text-secondaire text-textDim">Aucun résultat</p>}
          <ul className="grid grid-cols-3 gap-3">
            {candidates.map((candidate) => (
              <li key={`${candidate.source} ${candidate.externalId}`}>
                <button
                  type="button"
                  disabled={link.isPending}
                  onClick={() => link.mutate(candidate)}
                  className="flex w-full flex-col gap-1 rounded-xl text-left text-sm font-medium text-textPrimary hover:text-accentText"
                >
                  <WorkCover
                    work={{ title: candidate.title, attributes: { [COVER_IMAGE_ATTRIBUTE_KEY]: candidate.imageUrl } }}
                    className="w-full"
                  />
                  <span className="line-clamp-2">{candidate.title}</span>
                  <span className="line-clamp-2 text-textDim">
                    {[candidate.attributes.yearPublished ?? candidate.attributes.releaseDate ?? candidate.attributes.startYear,
                      creatorFrom(candidate.attributes) ?? candidate.attributes.publisher].filter(Boolean).join(' · ')}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
