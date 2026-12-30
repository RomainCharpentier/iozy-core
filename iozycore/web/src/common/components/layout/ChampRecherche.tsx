import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { Search } from 'lucide-react'
import { useAuth } from '@/common/hooks/useAuth'
import type { SearchState } from '@/common/lib/searchState'

const PAGE = '/add'
/** The sources are asked once the typing pauses. */
const PAUSE_MS = 400

/**
 * "Chercher ou ajouter": the one search field of the app, in the top bar, and
 * on the search page itself on a phone. What is typed lives in the address
 * (`/add?q=…`), so it survives a reload and a trip to a work; the page only
 * reads it there.
 */
export function ChampRecherche({ className = '' }: { className?: string }) {
  const { estInvite } = useAuth()
  const navigate = useNavigate()
  const { pathname, search, state } = useLocation()
  const arrival = useNavigationType()
  const input = useRef<HTMLInputElement>(null)

  const onPage = pathname === PAGE
  const asked = onPage ? (new URLSearchParams(search).get('q') ?? '') : ''
  const place = onPage ? `${PAGE} ${asked}` : pathname
  const [text, setText] = useState(asked)
  /** The last text this field wrote in the address. */
  const [sent, setSent] = useState(asked)
  const [seen, setSeen] = useState(place)
  // The address moved without this field (Back, a link, another page): the field follows it.
  if (place !== seen) {
    setSeen(place)
    if (!onPage || asked !== sent) {
      setText(asked)
      setSent(asked)
    }
  }

  function go(q: string, state?: SearchState) {
    const params = new URLSearchParams(onPage ? search : '')
    if (q) params.set('q', q)
    else params.delete('q')
    setSent(q)
    const query = params.toString()
    // One search is one step of the history, not one per pause.
    navigate(`${PAGE}${query ? `?${query}` : ''}`, { replace: onPage, state })
  }

  const typed = text.trim()
  const latest = useRef(go)
  useEffect(() => {
    latest.current = go
  })
  useEffect(() => {
    if (typed === sent) return
    const timer = setTimeout(() => latest.current(typed), PAUSE_MS)
    return () => clearTimeout(timer)
  }, [typed, sent])

  // Asked for by Ctrl K or the button of the phone; coming Back must not open the keyboard.
  const focus = arrival === 'POP' ? undefined : (state as SearchState | null)?.focus
  useEffect(() => {
    if (focus) input.current?.select()
  }, [focus])

  const name = estInvite ? 'Chercher' : 'Chercher ou ajouter'
  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault()
        go(typed, { confirmed: Date.now() })
      }}
      className={`iozy-recherche bg-surface [&_input]:text-base! ${className}`}
    >
      <Search size={18} aria-hidden="true" className="shrink-0" />
      <input
        ref={input}
        type="search"
        value={text}
        onChange={(event) => setText(event.target.value)}
        // The ideas and the other ways to add are on the page: a click opens it, the Tab key only passes by.
        onClick={() => !onPage && go('')}
        placeholder={name}
        aria-label={name}
        aria-keyshortcuts="Control+K"
        autoComplete="off"
        enterKeyHint="search"
      />
    </form>
  )
}
