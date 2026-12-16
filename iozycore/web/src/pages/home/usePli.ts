import { useState } from 'react'

const KEY = 'iozycore.accueil.plis'

/** The folded parts, by title. This device only: it is a way to look at the page, like the theme. */
function read(): string[] {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(kept) ? kept.filter((title) => typeof title === 'string') : []
  } catch {
    return []
  }
}

/** Whether a part of the home page is folded, and the gesture that folds or opens it. */
export function usePli(titre: string): [boolean, () => void] {
  const [plie, setPlie] = useState(() => read().includes(titre))
  function basculer() {
    const others = read().filter((other) => other !== titre)
    try {
      localStorage.setItem(KEY, JSON.stringify(plie ? others : [...others, titre]))
    } catch {
      // No storage (private window): folded until the next visit.
    }
    setPlie(!plie)
  }
  return [plie, basculer]
}
