import { useMutation } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { learnBarcode } from '@/common/api/metadata'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { WorkPicker } from '@/common/components/WorkPicker'

/** An unknown code: the answer is kept for every account, and nothing enters the collection (N-08). */
export function AskWork({ code, onLearned, onClose }: { code: string; onLearned: () => void; onClose: () => void }) {
  const learn = useMutation({ mutationFn: (workId: string) => learnBarcode(code, workId) })

  return (
    <section aria-labelledby="ask-work-title" className="flex flex-col gap-3 rounded-2xl barre-verre p-4 ring-1 ring-ligneVerre">
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 id="ask-work-title" className="font-display text-section font-semibold">
            C’est quelle œuvre ?
          </h2>
          <span className="text-xs text-textDim tabular-nums">{code}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer sans répondre"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-textDim hover:bg-rowHover"
        >
          <X size={16} />
        </button>
      </div>
      <WorkPicker label="Titre de l’œuvre" disabled={learn.isPending} onPick={(work) => learn.mutate(work.id, { onSuccess: onLearned })} />
      {learn.isError && (
        <div role="alert">
          <ErrorBanner message={learn.error.message} />
        </div>
      )}
    </section>
  )
}
