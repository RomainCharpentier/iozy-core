import { useMemo, useState } from 'react'

/**
 * One error for several gestures of a screen: the last failure, gone as soon as another gesture starts.
 * Spread `suivi` in each mutation. Resetting the other mutations instead would lose the end of one still running.
 */
export function useErreurDuGeste() {
  const [erreur, setErreur] = useState<Error | null>(null)
  const suivi = useMemo(
    () => ({
      onMutate: () => setErreur(null),
      onError: (echec: Error) => setErreur(echec),
    }),
    [],
  )
  return { erreur, suivi }
}
