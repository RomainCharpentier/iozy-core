import { useId, type ReactNode } from 'react'
import type { SharedSpaceDto } from '@/common/types/share'
import { TexteCoupe } from '@/common/components/TexteCoupe'
import { Jaquette } from '@/common/components/Jaquette'
import { AvatarCompte } from '@/common/components/AvatarCompte'
import { lignesCollection, nombreDe } from '@/common/lib/espacePartage'

/**
 * The profile of an account, the same for its owner (on Profil, with their
 * controls in `actions`) and for anyone (at /u/pseudo).
 *
 * <h2>Readable by anyone (2026-12-11)</h2>
 * The figures first, in words; a contents line that leads to each part; then
 * everything on one page - the favorites, each category, the wishes - with
 * no tab to find. Covers in a dense grid, like the shelf; titles on two
 * lines; the progress said in words ("6 tomes sur 16"), never "6/16".
 *
 * <h2>Read-only</h2>
 * No card is clickable: there is no public detail page, and sending an
 * anonymous visitor to a private one would expose prices and notes. What
 * arrives is already filtered by the server.
 */
export function EspacePartage({
  pseudo,
  data,
  avatar,
  proprietaire = false,
  actions,
}: {
  pseudo: string
  data: SharedSpaceDto
  /** The address of the photo, null without one. */
  avatar: string | null
  /** Its owner looks at it: the page says how to fill it. */
  proprietaire?: boolean
  actions?: ReactNode
}) {
  const base = useId()
  const nombreOeuvres = data.collection.reduce((n, u) => n + u.items.length, 0)
  const parties = [
    ...(data.favorites.length > 0 ? [{ id: `${base}-favoris`, titre: 'Favoris', nombre: data.favorites.length }] : []),
    ...data.collection.map((u, i) => ({ id: `${base}-u${i}`, titre: u.label, nombre: u.items.length })),
    ...(data.wishlist.length > 0 ? [{ id: `${base}-envies`, titre: 'Envies', nombre: data.wishlist.length }] : []),
  ]

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7">
        <span className="iozy-teinte flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-vive font-display text-3xl font-bold text-encreVive sm:h-32 sm:w-32 sm:text-4xl">
          <AvatarCompte pseudo={pseudo} src={avatar} />
        </span>
        <div className="flex min-w-0 flex-col gap-4">
          <h1 className="font-display text-[clamp(44px,9vw,84px)] leading-[0.92] font-bold tracking-[-0.035em] [overflow-wrap:anywhere] text-textPrimary">
            {pseudo}
          </h1>
          <ul className="flex flex-wrap gap-x-6 gap-y-1 text-base text-textDim">
            <Chiffre nombre={nombreOeuvres} mot="œuvre" />
            <Chiffre nombre={data.wishlist.length} mot="envie" />
            {data.favorites.length > 0 && <Chiffre nombre={data.favorites.length} mot="favori" />}
          </ul>
          {actions}
        </div>
      </header>

      {parties.length > 1 && (
        <nav aria-label="Sommaire du profil" className="flex flex-wrap gap-2">
          {parties.map((partie) => (
            <button
              key={partie.id}
              type="button"
              onClick={() => document.getElementById(partie.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="iozy-verre flex min-h-11 items-center gap-2 rounded-full px-4 text-[15px] font-semibold text-textPrimary transition-colors hover:text-accentText"
            >
              {partie.titre}
              <span className="font-normal text-textDim">{partie.nombre}</span>
            </button>
          ))}
        </nav>
      )}

      {data.favorites.length > 0 ? (
        <Partie id={`${base}-favoris`} titre="Favoris" nombre={data.favorites.length}>
          {data.favorites.map((item) => (
            <CarteOeuvre key={item.title} title={item.title} coverImageUrl={item.coverImageUrl} />
          ))}
        </Partie>
      ) : (
        proprietaire && (
          <p className="text-base text-textDim">
            Mets une œuvre en favori avec l’étoile de sa fiche : tes favoris passent en tête de ton profil.
          </p>
        )
      )}

      {data.collection.map((universe, i) => (
        <Partie key={universe.label} id={`${base}-u${i}`} titre={universe.label} nombre={universe.items.length}>
          {universe.items.map((item) => (
            <CarteOeuvre
              key={`${universe.label}-${item.title}`}
              title={item.title}
              coverImageUrl={item.coverImageUrl}
              lignes={lignesCollection(item)}
            />
          ))}
        </Partie>
      ))}

      {data.wishlist.length > 0 && (
        <Partie id={`${base}-envies`} titre="Envies" nombre={data.wishlist.length}>
          {data.wishlist.map((item) => (
            <CarteOeuvre key={item.title} title={item.title} coverImageUrl={item.coverImageUrl} />
          ))}
        </Partie>
      )}

      {nombreOeuvres === 0 && data.wishlist.length === 0 && (
        <p className="text-base text-textDim">Rien dans la collection ni dans les envies pour l’instant.</p>
      )}
    </div>
  )
}

function Chiffre({ nombre, mot }: { nombre: number; mot: string }) {
  const [chiffre, ...reste] = nombreDe(nombre, mot).split(' ')
  return (
    <li>
      <span className="font-display text-2xl font-bold text-textPrimary">{chiffre}</span> {reste.join(' ')}
    </li>
  )
}

/** One part of the profile: its name and its count, then its covers. */
function Partie({ id, titre, nombre, children }: { id: string; titre: string; nombre: number; children: ReactNode }) {
  return (
    // scroll-mt: the floating top bar must not cover the title reached from the contents.
    <section aria-labelledby={id} className="flex scroll-mt-28 flex-col gap-4">
      <h2 id={id} className="font-display text-section font-bold text-textPrimary">
        {titre} <span className="text-base font-normal text-textDim">· {nombreDe(nombre, 'œuvre')}</span>
      </h2>
      <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7">{children}</div>
    </section>
  )
}

function CarteOeuvre({
  title,
  coverImageUrl,
  lignes = [],
}: {
  title: string
  coverImageUrl: string | null
  /** Under the title: the progress first, then the edition. */
  lignes?: string[]
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="aspect-[2/3] w-full overflow-hidden rounded-xl bg-surface2">
        <Jaquette
          src={coverImageUrl}
          loading="lazy"
          className="h-full w-full object-cover"
          repli={<span className="flex h-full w-full items-center justify-center px-2 text-center text-xs text-textDim">{title}</span>}
        />
      </div>
      <TexteCoupe as="p" texte={title} className="line-clamp-2 text-sm leading-snug font-semibold text-textPrimary" />
      {lignes.map((ligne) => (
        <p key={ligne} className="-mt-0.5 text-[13px] leading-snug text-textDim">
          {ligne}
        </p>
      ))}
    </div>
  )
}
