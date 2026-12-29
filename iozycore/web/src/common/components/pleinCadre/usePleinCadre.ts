import { createContext, useContext, useEffect } from 'react'
import type { RaisonRepli } from '@/common/lib/teinte/useTeinteJaquette'

/** What the shell shares with the pages (see PleinCadre). */
export interface EtatPleinCadre {
  url: string | null
  declarer: (url: string | null, fondSeul?: boolean) => void
  repli: RaisonRepli | null
}

export const Contexte = createContext<EtatPleinCadre>({ url: null, declarer: () => {}, repli: null })

/**
 * Declares the cover of the moment, for as long as the calling page is on
 * screen. `null`: this page has no cover, the brand tones apply. `fondSeul`: the
 * cover only colours the backdrop, the accent stays the brand's.
 */
export function usePleinCadre(url: string | null | undefined, { fondSeul = false } = {}): void {
  const { declarer } = useContext(Contexte)
  const valeur = url ?? null
  useEffect(() => {
    declarer(valeur, fondSeul)
    return () => declarer(null)
  }, [declarer, valeur, fondSeul])
}

