import { useQuery } from '@tanstack/react-query'
import { BookOpenText } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { fetchWorkStory } from '@/common/api/works'
import { useAuth } from '@/common/hooks/useAuth'
import { queryKeys } from '@/common/lib/queryKeys'

/**
 * What the work is about, and where the collector stopped. A language model
 * writes it (GET /api/works/{id}/story). The panel is open from the start, so
 * the text is asked when the page opens - never for a visitor, who has no
 * collection and whose session the server refuses on this route. The reminder
 * stops at the last volume owned; the text says that an AI wrote it and that it
 * may be wrong. When no text can be given, the reason is shown instead.
 */
/** "3 décembre 2026": the day a kept text was written. */
function dateDeRedaction(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function ResumeOeuvre({ entityId, avis, column = false }: { entityId: string; /** My rating, as the first column. */ avis?: ReactNode; /** Beside a cover: one under the other. */ column?: boolean }) {
  const { estInvite } = useAuth()
  // Open from the start since lot 227 (the detail page "les tomes d'abord"): what the
  // work is about reads under its volumes, not behind a button. The server keeps
  // each text for months, so a page opened twice asks the model once.
  const [ouvert, setOuvert] = useState(true)
  const histoire = useQuery({
    queryKey: queryKeys.works.story(entityId),
    queryFn: () => fetchWorkStory(entityId),
    // The hook runs before the visitor return below: without this, the request
    // left anyway and its answer was thrown away.
    enabled: ouvert && !estInvite,
    staleTime: Infinity,
    retry: false,
  })
  if (estInvite) return avis

  if (!ouvert) {
    return (
      <button type="button" onClick={() => setOuvert(true)} className="btn-secondaire self-start">
        <BookOpenText size={16} aria-hidden="true" /> De quoi ça parle, et où j’en étais
      </button>
    )
  }

  return (
    <section aria-label="Résumé de l’œuvre" aria-busy={histoire.isPending} className={`grid gap-x-12 gap-y-6 ${column ? '' : avis ? (histoire.data?.soFar ? 'lg:grid-cols-[1fr_1.15fr_1.15fr]' : 'lg:grid-cols-[1fr_1.5fr]') : histoire.data?.soFar ? 'md:grid-cols-2' : ''}`}>
      {avis}
      {histoire.isPending ? (
        <p className="text-corps text-textDim">Rédaction du résumé…</p>
      ) : histoire.isError ? (
        <p className="text-corps text-dangerText">Le résumé n’a pas pu être chargé : {histoire.error.message}</p>
      ) : !histoire.data.summary ? (
        <p className="text-corps text-textDim">{histoire.data.note ? `Résumé · ${histoire.data.note}` : 'Pas de résumé pour cette œuvre.'}</p>
      ) : (
        <>
          <div>
            <h2 className="font-display text-bloc font-bold tracking-[-0.03em] text-textPrimary">De quoi ça parle</h2>
            <p className="mt-2 max-w-[70ch] text-corps text-textDim">{histoire.data.summary}</p>
          </div>
          {histoire.data.soFar && (
            <div>
              <h2 className="font-display text-bloc font-bold tracking-[-0.03em] text-textPrimary">
                Où j’en étais{histoire.data.upTo !== null && <span className="text-corps font-normal tracking-normal text-textDim"> tome {histoire.data.upTo}</span>}
              </h2>
              <p className="mt-2 max-w-[70ch] text-corps text-textDim">{histoire.data.soFar}</p>
            </div>
          )}
          <p className="text-mention text-faint col-span-full">
            {histoire.data.cachedAt ? `Écrit par une IA le ${dateDeRedaction(histoire.data.cachedAt)}` : 'Écrit par une IA'} : le texte
            peut contenir des erreurs, surtout sur le découpage par tome.
          </p>
        </>
      )}
    </section>
  )
}
