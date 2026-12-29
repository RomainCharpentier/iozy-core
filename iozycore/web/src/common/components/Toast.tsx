import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ToastContext, type ToastAction } from '@/common/lib/toast'

interface ToastState {
  id: number
  message: string
  actions: ToastAction[]
}

const AUTO_DISMISS_MS = 6000

/**
 * Brief visual feedback, with at most two actions - "Annuler", and "Ajouter
 * le prix" after "Je l'ai".
 * <p>
 * Deliberately minimal: one message at a time (a new one replaces the
 * previous one), automatic disappearance, no queue. The app had
 * no feedback mechanism until now; this one only exists because a reversible
 * write must be able to offer its cancellation right after
 * the fact, without turning every action into a dialog box.
 * <p>
 * Rule: NEVER display "Annuler" if the cancellation does not really restore
 * the state. A decorative button would be worse than no button.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const nextId = useRef(0)

  const show = useCallback((message: string, action?: ToastAction | ToastAction[]) => {
    if (timerRef.current) clearTimeout(timerRef.current)
    nextId.current += 1
    setToast({ id: nextId.current, message, actions: action ? [action].flat() : [] })
  }, [])

  useEffect(() => {
    if (!toast) return
    timerRef.current = setTimeout(() => setToast(null), AUTO_DISMISS_MS)
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [toast])

  const value = useMemo(() => show, [show])

  async function act(action: ToastAction) {
    setToast(null)
    try {
      await action.onAction()
    } catch (error) {
      show(`« ${action.label} » a échoué : ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast && (
        <div
          // Above the thumb bar on mobile (see BarreOnglets), at the bottom on desktop.
          className="entree-douce fixed inset-x-4 bottom-[max(5.5rem,calc(env(safe-area-inset-bottom)+5.5rem))] z-[60] mx-auto flex w-fit max-w-[38rem] items-center gap-2 rounded-[2.125rem] bg-textPrimary p-2 pl-6 text-background shadow-token-elevated lg:bottom-5.5"
          data-toast=""
          role="status"
          aria-live="polite"
        >
          <span className={`min-w-0 flex-1 font-semibold ${toast.actions.length > 0 ? '' : 'py-2.5 pr-4'}`}>{toast.message}</span>
          {toast.actions.map((action) => (
            <button
              key={action.label}
              type="button"
              onClick={() => void act(action)}
              // 44 px like everywhere else. This button never shows up in
              // an automatic sweep - the toast is only in the DOM for
              // a few seconds - and it still carried py-1.5, which is 34 px.
              className="flex min-h-12.5 shrink-0 items-center rounded-full bg-background px-5.5 font-semibold text-textPrimary"
            >
              {action.label}
            </button>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  )
}
