import { useState, type ReactNode } from 'react'
import type { SharedCollectionItemDto, SharedSpaceDto, SharedWishlistItemDto } from '@/common/types/share'
import { TexteCoupe } from '@/common/components/TexteCoupe'
import { Jaquette } from '@/common/components/Jaquette'
import { AvatarCompte } from '@/common/components/AvatarCompte'
import { resumeEspace } from '@/common/lib/espacePartage'

/**
 * The public page of an account: the photo and the pseudo, the favorites,
 * then the collection and the wishes on glass, one tab each. Its owner sees
 * the same page on Profil (2026-12-11), with their own controls in `actions`.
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
  const [onglet, setOnglet] = useState<'collection' | 'wishlist'>('collection')
  const nombreOeuvres = data.collection.reduce((n, u) => n + u.items.length, 0)

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
        <span className="iozy-teinte flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-vive font-display text-3xl font-bold text-encreVive sm:h-32 sm:w-32 sm:text-4xl">
          <AvatarCompte pseudo={pseudo} src={avatar} />
        </span>
        <div className="flex min-w-0 flex-col gap-3">
          <span className="iozy-teinte text-[13px] font-semibold tracking-[0.16em] text-accentText uppercase">
            IozyCore · page publique
          </span>
          <h1 className="font-display text-[clamp(44px,9vw,84px)] leading-[0.92] font-bold tracking-[-0.035em] [overflow-wrap:anywhere] text-textPrimary">
            {pseudo}
          </h1>
          <p className="text-base text-textDim">{resumeEspace(data, !proprietaire)}</p>
          {actions}
        </div>
      </header>

      {data.favorites.length > 0 ? (
        <section aria-labelledby="titre-favoris" className="flex flex-col gap-3">
          <h2 id="titre-favoris" className="font-display text-section font-bold text-textPrimary">
            Favoris
          </h2>
          <GrilleOeuvres>
            {data.favorites.map((item) => (
              <CarteOeuvre key={item.title} title={item.title} coverImageUrl={item.coverImageUrl} sousTitre={null} />
            ))}
          </GrilleOeuvres>
        </section>
      ) : (
        proprietaire && (
          <p className="text-sm text-textDim">
            Mets une œuvre en favori avec l’étoile de sa fiche : tes favoris passent en tête de cette page.
          </p>
        )
      )}

      <nav aria-label="Sections" className="iozy-verre flex w-fit gap-1 rounded-full p-1">
        {(
          [
            ['collection', 'Collection', nombreOeuvres],
            ['wishlist', 'Envies', data.wishlist.length],
          ] as const
        ).map(([cle, libelle, nombre]) => (
          <button
            key={cle}
            type="button"
            onClick={() => setOnglet(cle)}
            aria-current={onglet === cle ? 'page' : undefined}
            aria-label={`${libelle}, ${nombre} œuvre${nombre > 1 ? 's' : ''}`}
            className={`iozy-teinte min-h-11 rounded-full px-4 text-sm font-semibold transition-colors ${
              onglet === cle ? 'bg-vive text-encreVive' : 'text-textDim hover:text-textPrimary'
            }`}
          >
            {libelle}
            <span className="ml-1.5 text-xs font-normal opacity-80">{nombre}</span>
          </button>
        ))}
      </nav>

      {onglet === 'collection' ? (
        <CollectionPartagee universes={data.collection} />
      ) : (
        <EnviesPartagees items={data.wishlist} />
      )}
    </div>
  )
}

function CollectionPartagee({ universes }: { universes: SharedSpaceDto['collection'] }) {
  if (universes.length === 0) {
    return <p className="text-textDim">Cette collection est vide pour l'instant.</p>
  }
  return (
    <div className="flex flex-col gap-6">
      {universes.map((universe) => (
        <section key={universe.label} className="iozy-verre flex flex-col gap-3 rounded-3xl p-4">
          <h2 className="font-display text-lg font-semibold text-textPrimary">
            {universe.label} <span className="text-sm font-normal text-textDim">({universe.items.length})</span>
          </h2>
          <GrilleOeuvres>
            {universe.items.map((item) => (
              <CarteOeuvre
                key={`${universe.label}-${item.title}`}
                title={item.title}
                coverImageUrl={item.coverImageUrl}
                sousTitre={sousTitreCollection(item)}
              />
            ))}
          </GrilleOeuvres>
        </section>
      ))}
    </div>
  )
}

function EnviesPartagees({ items }: { items: SharedWishlistItemDto[] }) {
  if (items.length === 0) {
    return <p className="text-textDim">Rien dans cette liste pour l'instant.</p>
  }
  return (
    <section className="iozy-verre rounded-3xl p-4">
      <GrilleOeuvres>
        {items.map((item) => (
          <CarteOeuvre key={item.title} title={item.title} coverImageUrl={item.coverImageUrl} sousTitre={null} />
        ))}
      </GrilleOeuvres>
    </section>
  )
}

/** Progress only when the total is really known - never an "X/?" nor a guessed total. */
function sousTitreCollection(item: SharedCollectionItemDto): string | null {
  const progression =
    item.totalVolumes !== null
      ? `${item.ownedVolumeCount}/${item.totalVolumes}`
      : item.ownedVolumeCount > 0
        ? `${item.ownedVolumeCount} tome${item.ownedVolumeCount > 1 ? 's' : ''}`
        : null
  const texte = [item.editions.join(' · '), progression].filter(Boolean).join(' · ')
  return texte || null
}

function GrilleOeuvres({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{children}</div>
}

function Repli({ titre }: { titre: string }) {
  return (
    <span className="flex h-full w-full items-center justify-center px-2 text-center text-xs text-textDim">{titre}</span>
  )
}

function CarteOeuvre({
  title,
  coverImageUrl,
  sousTitre,
}: {
  title: string
  coverImageUrl: string | null
  sousTitre: string | null
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="aspect-[2/3] w-full overflow-hidden rounded-xl bg-surface2">
        <Jaquette src={coverImageUrl} loading="lazy" className="h-full w-full object-cover" repli={<Repli titre={title} />} />
      </div>
      <TexteCoupe as="p" texte={title} className="truncate text-sm font-semibold text-textPrimary" />
      {sousTitre && <p className="text-xs text-textDim">{sousTitre}</p>}
    </div>
  )
}
