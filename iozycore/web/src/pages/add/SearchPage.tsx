import { useState } from 'react'
import { Link, useLocation, useNavigationType, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Camera, Check, CheckSquare, ClipboardList, Heart, Languages, ListFilter, Loader2, PenLine, Plus, ScanLine, SearchX, Upload } from 'lucide-react'
import { listTags } from '@/common/api/tags'
import { EtatVide } from '@/common/components/EtatVide'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { GrandTitre } from '@/common/components/GrandTitre'
import { ChampRecherche } from '@/common/components/layout/ChampRecherche'
import { PickFromCatalogue } from '@/common/components/pickFromCatalogue/PickFromCatalogue'
import { Rangee, type Objet } from '@/common/components/Rangee'
import { Squelette } from '@/common/components/Squelette'
import { useAuth } from '@/common/hooks/useAuth'
import { queryKeys } from '@/common/lib/queryKeys'
import type { EtatRetour } from '@/common/lib/retour'
import type { SearchState } from '@/common/lib/searchState'
import { collecteParTome } from '@/common/lib/typeDeCollection'
import type { EntityTypeDto } from '@/common/types/api'
import { Answer } from './Answer'
import { factsOf, type Found } from './found'
import { MembresTrouves } from './MembresTrouves'
import { choicePill, PILL, PILL_VIVID, roundPill } from '@/common/lib/pill'
import { QuickReply } from './QuickReply'
import { useGestures } from './useGestures'
import { useSearch } from './useSearch'

/** Covers of one row when nothing is typed: a category shows all of its own. */
const ROW = 24

/**
 * Search and add (lot 513): the answer first. The field of the top bar writes
 * the address, this page reads it. Typed, the work one most likely means is
 * large, ready to be registered, and the other results stand in rows. With
 * nothing typed, an idea takes its place, then what the installation knows.
 */
export function SearchPage() {
  const { search, state } = useLocation()
  const arrival = useNavigationType()
  const { estInvite } = useAuth()
  const [address, setAddress] = useSearchParams()
  const text = (address.get('q') ?? '').trim()
  const typeId = address.get('type') ?? undefined
  const tagId = address.get('tag') ?? undefined
  const s = useSearch({ text, typeId, tagId })
  const act = useGestures(s.readAt)
  const tags = useQuery({ queryKey: queryKeys.tags.all, queryFn: listTags }).data ?? []
  const [picking, setPicking] = useState(false)
  const [filtering, setFiltering] = useState(false)
  /** The cover clicked in a row takes the large place, for this search only. */
  const [chosen, setChosen] = useState<{ text: string; key: string; asking: boolean }>()

  if (picking) {
    return (
      <div className="flex flex-col gap-5">
        <GrandTitre
          titre="Cocher ce que j’ai"
          action={
            <button type="button" onClick={() => setPicking(false)} className="btn-secondaire">
              Terminer
            </button>
          }
        />
        <PickFromCatalogue whenEmpty="Tu as déjà tout ce que le catalogue connaît." />
      </div>
    )
  }

  function filter(name: 'type' | 'tag', value: string | undefined) {
    const next = new URLSearchParams(address)
    if (value) next.set(name, value)
    else next.delete(name)
    setAddress(next, { replace: true })
  }

  const typed = text !== ''
  const back: EtatRetour = { retour: { to: `/add${search}`, libelle: estInvite ? 'Catalogue' : 'Recherche' } }
  const everything = typed ? s.all : [...s.ideas, ...s.all]
  const picked = chosen?.text === text ? everything.find((w) => w.key === chosen.key) : undefined
  const volume = picked ? undefined : s.volume
  // No idea came (no key, a source down, nothing owned yet): a work of the installation keeps the place.
  const known = s.searchingIdeas ? undefined : s.all.find((w) => w.cover && !w.mine)
  const large = picked ?? volume?.work ?? (typed ? s.best : estInvite ? undefined : (s.ideas[0] ?? known))
  const ideas = typed ? [] : s.ideas.filter((w) => w !== large)
  const shelves = s.code
    ? []
    : s.shelves.map(({ type, works }) => ({ type, works: works.filter((w) => w.key !== large?.key) })).filter((shelf) => shelf.works.length > 0)
        // The other works of the category one searches come first.
        .sort((a, b) => (typed ? Number(b.type.id === large?.type.id) - Number(a.type.id === large?.type.id) : 0))
  const byHand = s.types.filter((t) => !typeId || t.id === typeId)
  const nothing = !s.waiting && s.failed.length === 0 && s.silent.length === 0 && s.all.length === 0 && !volume && (!s.code || estInvite)
  // Enter was pressed: the caret goes to the first gesture, once, when the answer is there.
  const confirmed = arrival === 'POP' ? undefined : (state as SearchState | null)?.confirmed

  /** Its page here, or what its source says of it: reading writes nothing. */
  function pageOf(work: Found) {
    if (work.entityId) return { to: `/entity/${work.entityId}`, state: back }
    return {
      to: `/apercu?type=${encodeURIComponent(work.type.id)}&titre=${encodeURIComponent(work.title)}`,
      state: { ...(work.candidate && { candidat: work.candidate }), ...back },
    }
  }
  function feature(work: Found, asking = false) {
    setChosen({ text, key: work.key, asking })
    window.scrollTo({ top: 0 })
  }
  function row(works: Found[], wrap = false) {
    const find = (key: string) => works.find((w) => w.key === key)!
    return (
      <Rangee
        wrap={wrap}
        objets={works.map(
          (w): Objet => ({
            cle: w.key,
            titre: w.longTitle,
            sousTitre: s.hasNoVolume(w) ? 'Aucun tome connu' : factsOf(w),
            couverture: w.cover,
            entityTypeId: w.type.id,
            lien: '',
          }),
        )}
        onPick={(key) => feature(find(key))}
        action={
          s.canWrite
            ? (key) => (
                <Discs
                  work={find(key)}
                  busy={act.busy}
                  // A series asks how many volumes: the large place does.
                  onHave={(w) => (collecteParTome(w.type.code) ? feature(w, true) : act.have(w))}
                  onWant={act.want}
                />
              )
            : undefined
        }
      />
    )
  }

  const choices = s.types.length > 0 && (
    <div className="flex flex-col gap-2.5">
      <div className="defilement-discret flex gap-2 -m-0.5 overflow-x-auto p-0.5 sm:flex-wrap lg:gap-2.5">
        <div role="group" aria-label="Catégorie" className="flex shrink-0 gap-2 sm:shrink sm:flex-wrap lg:gap-2.5">
          {[undefined, ...s.types].map((t) => (
            <button key={t?.id ?? 'all'} type="button" aria-pressed={typeId === t?.id} onClick={() => filter('type', t?.id)} className={choicePill(typeId === t?.id)}>
              {t?.label ?? 'Tout'}
            </button>
          ))}
        </div>
        {tags.length > 0 && (
          <button type="button" aria-label="Filtrer par tag" title="Filtrer par tag" aria-expanded={filtering || !!tagId} onClick={() => (tagId ? filter('tag', undefined) : setFiltering(!filtering))} className={roundPill(!!tagId)}>
            <ListFilter size={18} aria-hidden="true" />
          </button>
        )}
        {typed && !estInvite && (
          <Link to="/settings" state={{ focusAppareil: true }} aria-label="Langue des titres" title="Langue des titres" className={roundPill()}>
            <Languages size={18} aria-hidden="true" />
          </Link>
        )}
      </div>
      {tags.length > 0 && (filtering || tagId) && (
        <div role="group" aria-label="Tags" className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <button key={tag.id} type="button" aria-pressed={tagId === tag.id} onClick={() => filter('tag', tagId === tag.id ? undefined : tag.id)} className={choicePill(tagId === tag.id)}>
              {tag.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )

  return (
    <div className="flex flex-col gap-8 lg:gap-9">
      <ChampRecherche className="w-full! lg:hidden!" />
      {estInvite && !typed ? <GrandTitre titre="Catalogue" /> : <h1 className="sr-only">{estInvite ? 'Catalogue' : 'Chercher ou ajouter'}</h1>}
      {typed || estInvite ? choices : <Ways onPick={() => setPicking(true)} />}

      {s.failed.length > 0 && (
        <div className="flex flex-col items-start gap-3">
          <ErrorBanner message={`Tout n'a pas pu être chargé : ${s.failed[0].error?.message}`} />
          <button type="button" onClick={() => s.failed.forEach((q) => void q.refetch())} className="btn-secondaire">
            Réessayer
          </button>
        </div>
      )}
      {!estInvite && <QuickReply text={text} />}
      {s.code && !estInvite && (
        <Link to={`/scan?code=${s.code}`} className={`${PILL_VIVID} w-fit`}>
          <ScanLine size={18} aria-hidden="true" />
          Chercher le code-barres {s.code}
        </Link>
      )}

      {large ? (
        <Answer
          key={`${large.key} ${volume?.element.key ?? ''} ${picked && chosen?.asking}`}
          work={large}
          idea={!typed}
          forYou={!typed && s.ideas.includes(large)}
          element={volume?.element}
          focus={picked ? (chosen?.asking ? 'gesture' : 'title') : confirmed ? 'gesture' : undefined}
          focusedAt={confirmed}
          asking={!!picked && chosen?.asking}
          busy={act.busy}
          canWrite={s.canWrite}
          page={pageOf(large)}
          onHave={act.have}
          onHaveVolume={act.haveVolume}
          onWant={act.want}
        />
      ) : (
        ((typed && s.waiting && !s.code) || (!typed && !estInvite && s.searchingIdeas)) && (
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4.5 sm:gap-x-11">
            <div className="squelette aspect-[2/3] w-[8.25rem] rounded-[9px] sm:w-[14.75rem]" />
            <p aria-live="polite" className="flex items-center gap-2 text-textDim">
              <Loader2 size={16} aria-hidden="true" className="animate-spin" />
              {typed ? 'Recherche…' : 'Recherche d’idées…'}
            </p>
          </div>
        )
      )}

      {ideas.length > 0 && (
        <section aria-labelledby="autres-idees">
          <Heading id="autres-idees">D’autres idées</Heading>
          {row(ideas)}
        </section>
      )}
      {!typed && !estInvite && choices}
      <MembresTrouves texte={text} />

      {s.loading && !typed && s.failed.length === 0 && <Squelette lignes={4} />}
      {shelves.map(({ type, works }) => (
        <section key={type.id} aria-labelledby={`rayon-${type.id}`}>
          <Heading id={`rayon-${type.id}`} count={works.length}>
            {type.label}
          </Heading>
          {typeId ? row(works, true) : row(typed ? works : works.slice(0, ROW))}
        </section>
      ))}

      {s.silent.map((source) => (
        <p key={source.type.id} className="flex flex-wrap items-center gap-2 text-sm text-textDim">
          La recherche de métadonnées a échoué pour {source.type.label}.
          <button type="button" onClick={source.retry} className="btn-discret">
            Réessayer
          </button>
        </p>
      ))}
      {nothing && <EtatVide compact icone={SearchX} titre={typed ? (text.length < 3 ? 'Aucun résultat dans le catalogue.' : 'Aucun résultat pour ce titre.') : typeId || tagId ? 'Aucune œuvre ne correspond à ces filtres.' : 'Le catalogue est encore vide.'} />}
      {/* After everything that was found, never before. */}
      {typed && !estInvite && !s.code && !tagId && !s.waiting && byHand.length > 0 && <ByHand key={`${text} ${typeId}`} title={text} types={byHand} state={back} />}
    </div>
  )
}

/** The other ways to add than a title. */
function Ways({ onPick }: { onPick: () => void }) {
  return (
    <nav aria-label="Ajouter autrement" className="defilement-discret flex gap-2 -m-0.5 overflow-x-auto p-0.5 sm:flex-wrap lg:gap-2.5">
      <Link to="/scan" className={PILL}>
        <ScanLine size={18} aria-hidden="true" />
        Scanner
      </Link>
      <Link to="/import-photo" className={PILL}>
        <Camera size={18} aria-hidden="true" />
        Photo d’étagère
      </Link>
      <button type="button" onClick={onPick} className={PILL}>
        <CheckSquare size={18} aria-hidden="true" />
        Cocher ce que j’ai
      </button>
      <Link to="/import-bgg" className={PILL}>
        <Upload size={18} aria-hidden="true" />
        BoardGameGeek
      </Link>
      <Link to="/to-buy/analyse" className={PILL}>
        <ClipboardList size={18} aria-hidden="true" />
        Analyser une annonce
      </Link>
    </nav>
  )
}

function Heading({ id, count, children }: { id: string; count?: number; children: string }) {
  return (
    <h2 id={id} className="mb-3.5 font-display text-2xl font-bold tracking-[-0.03em] lg:text-[1.625rem]">
      {children}
      {count !== undefined && (
        <span aria-hidden="true" className="ml-2 text-xl font-medium text-textDim">
          {count}
        </span>
      )}
    </h2>
  )
}

const DISC = 'relative flex size-[38px] items-center justify-center rounded-full after:absolute after:-inset-[3px] disabled:opacity-60'

/** On the corner of a cover: I have it, I want it. */
function Discs({ work, busy, onHave, onWant }: { work: Found; busy: boolean; onHave: (work: Found) => void; onWant: (work: Found) => void }) {
  if (work.mine?.ownedCount) {
    return (
      <span role="img" aria-label="Chez toi" className={`${DISC} pointer-events-none! bg-textPrimary text-background`}>
        <Check size={17} strokeWidth={3} aria-hidden="true" />
      </span>
    )
  }
  const wished = !!work.mine?.wishedCount
  return (
    <>
      <button type="button" aria-label={`J’ai ${work.title}`} title="Je l’ai" disabled={busy} onClick={() => onHave(work)} className={`${DISC} bg-black/80 text-white`}>
        <Plus size={17} strokeWidth={3} aria-hidden="true" />
      </button>
      <button type="button" aria-label={`Je veux ${work.title}`} title="Je le veux" aria-pressed={wished} disabled={busy} onClick={() => onWant(work)} className={`${DISC} bg-black/80 text-white`}>
        <Heart size={16} aria-hidden="true" className={wished ? 'fill-current' : ''} />
      </button>
    </>
  )
}

/** A title no source knows: its page is written by hand, in the category one says. */
function ByHand({ title, types, state }: { title: string; types: EntityTypeDto[]; state: unknown }) {
  const [asking, setAsking] = useState(false)
  const to = (type: EntityTypeDto) => `/apercu?type=${encodeURIComponent(type.id)}&titre=${encodeURIComponent(title)}&manuel=1`
  const label = (
    <>
      <PenLine size={18} aria-hidden="true" />
      Ajouter « {title} » à la main
    </>
  )
  if (types.length === 1) {
    return (
      <Link to={to(types[0])} state={state} className={`${PILL} w-fit max-w-full whitespace-normal`}>
        {label}
      </Link>
    )
  }
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <button type="button" aria-expanded={asking} onClick={() => setAsking(!asking)} className={`${PILL} max-w-full whitespace-normal`}>
        {label}
      </button>
      {asking && (
        <div role="group" aria-label={`Ajouter « ${title} » dans`} className="flex flex-wrap gap-2.5">
          {types.map((type) => (
            <Link key={type.id} to={to(type)} state={state} className={PILL}>
              {type.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
