import { Bell, BellRing } from 'lucide-react'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { useReleaseReminder } from '@/common/hooks/useReleaseReminder'

/** A notification the day a missing volume comes out, on this browser. Nothing where a browser cannot show one. */
export function ReminderButton() {
  const { on, change, pending, error } = useReleaseReminder()
  if (on === undefined || on === null) return null
  const Icon = on ? BellRing : Bell
  return (
    <>
      <button type="button" aria-pressed={on} disabled={pending} onClick={() => change(!on)} className={`${on ? 'btn-primaire' : 'btn-secondaire'} flex items-center gap-2 self-start`}>
        <Icon size={16} aria-hidden="true" />
        Me prévenir le jour même
      </button>
      {error && <ErrorBanner message={error.message} />}
    </>
  )
}
