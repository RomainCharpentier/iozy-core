import { useAmis } from '@/common/hooks/useAmis'

/**
 * Opens one comment to friends, off until asked for. The rating next to it goes
 * with it, and the label says so. Not there without a friend, unless the
 * comment is already open: it must still be possible to close it.
 */
export function ShareWithFriends({
  comment,
  rated,
  shared,
  onChange,
}: {
  comment: string
  rated: boolean
  shared: boolean
  onChange: (shared: boolean) => void
}) {
  const { amis } = useAmis()
  if (comment.trim() === '' || (!shared && !amis.data?.friends.length)) return null
  return (
    <label className="flex min-h-11 items-center gap-2 text-sm text-textDim">
      <input type="checkbox" checked={shared} onChange={(e) => onChange(e.target.checked)} className="accent-accent" />
      {rated ? 'Montrer la note et le commentaire à mes amis' : 'Montrer le commentaire à mes amis'}
    </label>
  )
}
