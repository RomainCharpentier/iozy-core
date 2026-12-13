import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { SharedFavoriteDto, SharedMomentDto, SharedSpaceDto } from '@/common/types/share'
import { TexteCoupe } from '@/common/components/TexteCoupe'
import { Jaquette } from '@/common/components/Jaquette'
import { AvatarCompte } from '@/common/components/AvatarCompte'
import { publicAvatarAddress } from '@/common/api/share'
import { lignesCollection, moisDe, nombreDe, plusAvancees, seriesCompletes } from '@/common/lib/espacePartage'
import { formaterDateCourte } from '@/common/lib/formats'
import { TierBadge } from '@/common/components/TierBadge'

/**
 * The profile of an account, the same for its owner (on Profil, with their
 * controls in `actions`) and for anyone (at /u/pseudo).
 *
 * <h2>The journal (2026-12-11)</h2>
 * Chosen by the owner from three compositions: laid out like a magazine. The
 * pseudo as a masthead; the first favorite on the front page, the next ones
 * numbered; the figures of each category on the one flat color of the screen;
 * the series closest to complete, said in words ("6 tomes sur 16"); then an
 * index of covers per category, each in its own shape, and the wishes as a
 * list of titles.
 *
 * <h2>A cover opens the work (2026-12-12)</h2>
 * For anyone signed in (`lienFiche`), each cover leads to the page of the work
 * in the shared catalog, which shows the data of the one who reads it, never
 * the prices or notes of the profile's owner. A visitor without an account has
 * no such page: their covers stay still. What arrives is already filtered by
 * the server.
 */
export function EspacePartage({
  pseudo,
  data,
  avatar,
  lienFiche = false,
  actions,
}: {
  pseudo: string
  data: SharedSpaceDto
  /** The address of the photo, null without one. */
  avatar: string | null
  /** Whether the covers open the page of their work: only for someone signed in. */
  lienFiche?: boolean
  /** The gestures of a signed-in visitor toward this account (ask to be friends...). */
  actions?: ReactNode
}) {
  const fiche = (oeuvre: { entityId: string; title: string }, contenu: ReactNode, className = '') =>
    lienFiche ? (
      <Link to={`/entity/${oeuvre.entityId}`} aria-label={`${oeuvre.title} : ouvrir la fiche`} className={`block transition-opacity hover:opacity-85 ${className}`}>
        {contenu}
      </Link>
    ) : (
      contenu
    )
  const nombreOeuvres = data.collection.reduce((n, u) => n + u.items.length, 0)
  const avancees = plusAvancees(data, 5)
  const completes = seriesCompletes(data)
  const [une, ...suivants] = data.favorites

  return (
    <div className="@container flex flex-col gap-12">
      <header className="flex flex-col gap-5 border-b border-lineStrong pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 items-center gap-5 sm:gap-7">
          <span className="iozy-teinte flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-vive font-display text-2xl font-bold text-encreVive sm:h-28 sm:w-28 sm:text-4xl">
            <AvatarCompte pseudo={pseudo} src={avatar} />
          </span>
          <h1 className="min-w-0 font-display text-[clamp(48px,10vw,128px)] leading-[0.85] font-bold tracking-[-0.045em] [overflow-wrap:anywhere] text-textPrimary">
            {pseudo}
          </h1>
        </div>
        <div className="flex flex-col gap-3 sm:items-end">
          <p className="text-base text-textDim sm:text-right">
            {data.memberSince && <>Membre depuis {moisDe(data.memberSince)} · </>}
            {nombreDe(nombreOeuvres, 'œuvre')} · {nombreDe(data.wishlist.length, 'envie')}
          </p>
          {actions}
        </div>
      </header>

      {/* By the width of the profile itself, not of the screen: the visitor page and Profil differ. */}
      {/* Without a favorite, no front page: the figures take the whole width instead of facing a hole. */}
      <div
        className={
          une
            ? 'grid gap-12 @5xl:grid-cols-[minmax(0,1fr)_340px] @7xl:grid-cols-[minmax(0,1fr)_400px] @7xl:gap-16'
            : 'flex flex-col gap-8'
        }
      >
        {une ? (
          <section aria-labelledby="profil-favoris" className="flex min-w-0 flex-col gap-5">
            <h2 id="profil-favoris" className="text-sm font-semibold tracking-[0.14em] text-textDim uppercase">
              Favoris
            </h2>
            <div className="flex flex-col gap-8 @xl:flex-row @xl:items-end">
              <div className="w-44 shrink-0 @xl:w-52 @5xl:w-64 @7xl:w-72">
                {fiche(une, <Couverture oeuvre={une} className="aspect-[2/3] w-full shadow-2xl" loading="eager" />)}
              </div>
              <div className="flex min-w-0 flex-col gap-8">
                <p className="font-display text-[clamp(30px,3.4vw,60px)] leading-[0.95] font-bold tracking-[-0.03em] break-words text-textPrimary">
                  {une.title}
                </p>
                {suivants.length > 0 && (
                  <ol className="flex flex-wrap gap-5 border-t border-lineStrong pt-5">
                    {suivants.map((oeuvre, i) => (
                      <li key={oeuvre.title} className="flex w-32 flex-col gap-2 sm:w-40">
                        <span className="font-display text-xl font-bold text-textDim">{i + 2}</span>
                        {fiche(oeuvre, <Couverture oeuvre={oeuvre} className="aspect-[2/3] w-full" />)}
                        <TexteCoupe as="p" texte={oeuvre.title} className="line-clamp-2 text-sm leading-snug font-semibold text-textPrimary" />
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          </section>
        ) : null}

        <aside
          className={
            une
              ? 'flex flex-col gap-9 @2xl:grid @2xl:grid-cols-2 @2xl:items-start @5xl:flex @5xl:items-stretch'
              : 'grid gap-9 @2xl:grid-cols-2 @2xl:items-start'
          }
        >
          {data.collection.length > 0 && (
            <dl className="iozy-teinte flex flex-col bg-vive px-7 py-6 text-encreVive">
              {data.collection.map((u) => (
                <Chiffre key={u.label} libelle={u.label} nombre={u.items.length} />
              ))}
              <Chiffre libelle="Envies" nombre={data.wishlist.length} />
              <Chiffre libelle="Exemplaires" nombre={data.copies} />
              {completes > 0 && <Chiffre libelle={completes > 1 ? 'Séries complètes' : 'Série complète'} nombre={completes} />}
            </dl>
          )}
          {avancees.length > 0 && (
            <section aria-labelledby="profil-avancees" className="flex flex-col">
              <h2 id="profil-avancees" className="text-sm font-semibold tracking-[0.14em] text-textDim uppercase">
                Les plus avancées
              </h2>
              <ol className="mt-2">
                {avancees.map(({ item, part }) => (
                  <li key={item.title} className="flex items-center gap-4 border-b border-line py-3">
                    {fiche(item, <Couverture oeuvre={item} className="aspect-[2/3] w-10" />, 'shrink-0')}
                    <div className="min-w-0 flex-1">
                      <TexteCoupe as="p" texte={item.title} className="truncate text-base font-semibold text-textPrimary" />
                      <p className="text-sm text-textDim">{lignesCollection(item)[0]}</p>
                    </div>
                    <span className="font-display text-xl font-bold text-textPrimary">{Math.round(part * 100)} %</span>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </aside>
      </div>

      {(data.now.length > 0 || data.recent.length > 0) && (
        <div className="grid gap-12 border-t border-lineStrong pt-5 @5xl:grid-cols-2">
          {data.now.length > 0 && (
            <Rangee titre="En ce moment" id="profil-en-cours" oeuvres={data.now} date={(d) => `Depuis ${moisDe(d)}`} fiche={fiche} />
          )}
          {data.recent.length > 0 && (
            <Rangee titre="Derniers ajouts" id="profil-ajouts" oeuvres={data.recent} date={formaterDateCourte} fiche={fiche} />
          )}
        </div>
      )}

      {data.collection.map((universe) => (
        <section key={universe.label} aria-label={universe.label} className="flex flex-col gap-5 border-t border-lineStrong pt-5">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-bloc font-bold tracking-[-0.03em] text-textPrimary">{universe.label}</h2>
            <span className="text-base text-textDim">{nombreDe(universe.items.length, 'œuvre')}</span>
          </div>
          <ul className="flex flex-wrap gap-2.5 sm:gap-3.5">
            {universe.items.map((item) => (
              // The image's own height and width: each category keeps the shape of its covers.
              <li key={item.entityId} title={item.title} className="h-28 sm:h-40">
                {fiche(
                  item,
                  <>
                    <Jaquette
                      src={item.coverImageUrl}
                      className="h-full w-auto min-w-16 object-cover"
                      repli={<span className="flex h-full w-24 items-center justify-center bg-surface2 px-2 text-center text-xs text-textDim">{item.title}</span>}
                    />
                    <span className="sr-only">{[item.title, ...lignesCollection(item)].join(', ')}</span>
                  </>,
                  'h-full',
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}

      {data.tierLists.length > 0 && (
        <section aria-labelledby="profil-tier-lists" className="flex flex-col gap-6 border-t border-lineStrong pt-5">
          <h2 id="profil-tier-lists" className="font-display text-bloc font-bold tracking-[-0.03em] text-textPrimary">
            Tier Lists
          </h2>
          <div className="grid gap-x-16 gap-y-10 @5xl:grid-cols-2">
            {data.tierLists.map((liste, i) => (
              <section key={`${liste.name}-${i}`} aria-label={liste.name} className="flex flex-col gap-3">
                <h3 className="text-lg font-semibold text-textPrimary">{liste.name}</h3>
                <ol className="flex flex-col gap-2">
                  {liste.rows.map((ligne) => (
                    <li key={ligne.rank} className="flex items-start gap-3">
                      <TierBadge rank={ligne.rank} />
                      <ul className="flex flex-wrap gap-1.5">
                        {ligne.works.map((oeuvre) => (
                          <li key={oeuvre.entityId} title={oeuvre.title}>
                            {fiche(oeuvre, <Couverture oeuvre={oeuvre} className="aspect-[2/3] w-10" />)}
                            <span className="sr-only">{oeuvre.title}</span>
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
        </section>
      )}

      {data.wishlist.length > 0 && (
        <section aria-labelledby="profil-envies" className="flex flex-col gap-4 border-t border-lineStrong pt-5">
          <h2 id="profil-envies" className="font-display text-bloc font-bold tracking-[-0.03em] text-textPrimary">
            Envies
          </h2>
          <ul className="gap-x-16 sm:columns-2">
            {data.wishlist.map((item) => (
              <li key={item.title} className="flex break-inside-avoid items-center gap-4 py-2">
                {fiche(item, <Couverture oeuvre={item} className="aspect-[2/3] w-9" />, 'shrink-0')}
                <span className="text-base font-semibold text-textPrimary">{item.title}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.friends.length > 0 && (
        <section aria-labelledby="profil-amis" className="flex flex-col gap-4 border-t border-lineStrong pt-5">
          <h2 id="profil-amis" className="font-display text-bloc font-bold tracking-[-0.03em] text-textPrimary">
            Amis
          </h2>
          <ul className="flex flex-wrap gap-5">
            {data.friends.map((ami) => (
              <li key={ami.pseudo}>
                <Link to={`/u/${encodeURIComponent(ami.pseudo)}`} className="flex w-24 flex-col items-center gap-2 transition-opacity hover:opacity-85">
                  <span className="iozy-teinte flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-vive font-display text-lg font-bold text-encreVive">
                    <AvatarCompte pseudo={ami.pseudo} src={publicAvatarAddress(ami.pseudo, ami.avatarVersion)} />
                  </span>
                  <TexteCoupe as="span" texte={ami.pseudo} className="w-full truncate text-center text-sm font-semibold text-textPrimary" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {nombreOeuvres === 0 && data.wishlist.length === 0 && (
        <p className="text-base text-textDim">Rien dans la collection ni dans les envies pour l’instant.</p>
      )}
    </div>
  )
}

/** A rail of works with one date under each: what is in progress, what arrived last. */
function Rangee({
  titre,
  id,
  oeuvres,
  date,
  fiche,
}: {
  titre: string
  id: string
  oeuvres: SharedMomentDto[]
  date: (iso: string) => string
  fiche: (oeuvre: SharedMomentDto, contenu: ReactNode, className?: string) => ReactNode
}) {
  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col gap-4">
      <h2 id={id} className="text-sm font-semibold tracking-[0.14em] text-textDim uppercase">
        {titre}
      </h2>
      <ol className="flex flex-wrap gap-4">
        {oeuvres.map((oeuvre) => (
          <li key={oeuvre.entityId} className="flex w-24 flex-col gap-1.5 sm:w-28">
            {fiche(oeuvre, <Couverture oeuvre={oeuvre} className="aspect-[2/3] w-full" />)}
            <TexteCoupe as="p" texte={oeuvre.title} className="line-clamp-2 text-sm leading-snug font-semibold text-textPrimary" />
            <p className="text-xs text-textDim">{date(oeuvre.date)}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Chiffre({ libelle, nombre }: { libelle: string; nombre: number }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-encreVive/20 py-3 last:border-b-0">
      <dt className="font-display text-xl font-medium">{libelle}</dt>
      <dd className="font-display text-[44px] leading-none font-bold">{nombre}</dd>
    </div>
  )
}

function Couverture({
  oeuvre,
  className,
  loading,
}: {
  oeuvre: SharedFavoriteDto
  className: string
  loading?: 'eager'
}) {
  return (
    <div className={`overflow-hidden bg-surface2 ${className}`}>
      <Jaquette
        src={oeuvre.coverImageUrl}
        loading={loading}
        className="h-full w-full object-cover"
        repli={<span className="flex h-full w-full items-center justify-center px-1 text-center text-xs text-textDim">{oeuvre.title}</span>}
      />
    </div>
  )
}
