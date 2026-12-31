import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Download, Upload, Wrench } from 'lucide-react'
import type { AccentCompte, Compte } from '@/common/api/auth'
import { useAuth } from '@/common/hooks/useAuth'
import { useReleaseReminder } from '@/common/hooks/useReleaseReminder'
import { useModifierCompte } from '@/common/hooks/usePreferencesCompte'
import { setAccent, useAccent } from '@/common/lib/accent'
import { mouvementReduit, setMouvement, useMouvement, type PreferenceMouvement } from '@/common/lib/motion'
import { useEtatEnregistrement } from '@/common/lib/preferencesCompte'
import { useTheme, type PreferenceTheme } from '@/common/lib/theme'
import { useTitleComposition } from '@/common/lib/titleLanguage'
import { getActivitySharing, getProfileVisibility, getRatingsSharing, setActivitySharing, setProfileVisibility, setRatingsSharing } from '@/common/api/share'
import { listEntityTypes } from '@/common/api/entityTypes'
import { queryKeys } from '@/common/lib/queryKeys'
import { CHOICE_STEP, chosenTypes, stepPath } from '@/common/lib/arrivalSteps'
import { BoutonCopier } from '@/common/components/BoutonCopier'
import { ChangeEmail } from './ChangeEmail'
import { ChangePassword } from './ChangePassword'
import { DeleteAccount } from './DeleteAccount'
import { PhotoProfil } from './PhotoProfil'
import { ChoixTitres } from './ChoixTitres'
import { resumeTitres } from './resumeTitres'

/**
 * The settings of the account (lot 218), on their own screen since
 * 2026-12-11: the account, the public page, the color, the appearance, the
 * title languages, the blindtest sound, and the data. Profil is the public
 * page itself.
 *
 * <h2>One place, for both apps</h2>
 * These settings live on the ACCOUNT: IozyCore and IozyTest read them, on
 * any browser. Each one applies at once on this device, which keeps a copy:
 * without an answer from the server, the choice stays here and the panel
 * says so (see usePreferencesCompte). The sound has no local copy in this
 * app: it is saved directly, and a refusal is said on its row.
 *
 * <h2>What is not here</h2>
 * The sign-out is in the header, the same button everywhere. The
 * administration of the instance is a discreet link under the panel, for an
 * administrator only.
 */
export function Reglages({ ouvrirTitres = false }: { ouvrirTitres?: boolean }) {
  const { compte } = useAuth()
  const etat = useEtatEnregistrement()

  if (!compte) return null

  return (
    <div className="flex flex-col gap-3">
      <section
        aria-labelledby="section-mon-compte"
        // Lot 229, the tool template: the rows sit on the backdrop, a rule between them, no pane.
        className="flex flex-col border-t border-ligneVerre"
      >
        <h2 id="section-mon-compte" className="sr-only">
          Mon compte
        </h2>
        <LigneCompte compte={compte} />
        <Ligne titre="Mot de passe" idTitre="ligne-mot-de-passe">
          <ChangePassword email={compte.email} />
        </Ligne>
        <LignePagePublique pseudo={compte.pseudo} avatarVersion={compte.avatarVersion ?? null} />
        <LignePartage
          titre="Ajouts et notes"
          nom="activite"
          ouvert="Mes amis"
          cle={queryKeys.activitySharing}
          lire={getActivitySharing}
          ecrire={setActivitySharing}
        />
        <LignePartage
          titre="Classement par notes"
          nom="notes"
          ouvert="Sur mon profil"
          cle={queryKeys.ratingsSharing}
          lire={getRatingsSharing}
          ecrire={setRatingsSharing}
        />
        <LigneCollections choisies={compte.preferences?.collections ?? []} />
        <LigneCouleur />
        <LigneApparence />
        <LigneAnimations />
        <LigneTitres ouvrir={ouvrirTitres} />
        <LigneSon compte={compte} />
        <LigneRappel />
        <LigneDonnees />
        <Ligne titre="Suppression" idTitre="ligne-suppression">
          <DeleteAccount email={compte.email} />
        </Ligne>
      </section>
      <p role="status" className="px-2 text-sm text-textDim">
        {etat === 'en-cours'
          ? 'Enregistrement sur ton compte…'
          : etat === 'appareil'
            ? 'Ton compte n’a pas répondu : ce réglage reste sur cet appareil pour l’instant.'
            : null}
      </p>
      {compte.admin && (
        <Link to="/administration" className="btn-discret self-start">
          <Wrench size={15} aria-hidden="true" />
          Administration de l’instance
        </Link>
      )}
    </div>
  )
}

/** One row of the panel: its name on the left, what it holds on the right. */
function Ligne({ titre, idTitre, children }: { titre: string; idTitre: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 border-b border-ligneVerre py-4 last:border-b-0 sm:flex-row sm:items-start sm:gap-6">
      <h3 id={idTitre} className="shrink-0 pt-2.5 text-base font-semibold text-textPrimary sm:w-44">
        {titre}
      </h3>
      <div className="flex min-w-0 flex-1 flex-col gap-2">{children}</div>
    </div>
  )
}

function messageDe(erreur: unknown): string {
  return erreur instanceof Error && erreur.message ? erreur.message : 'Ton compte n’a pas répondu.'
}

/**
 * The public page at /u/pseudo (owner, 2026-12-10): open by default, it shows
 * the favorites, the collection and the wishes. Its address is the pseudo, so
 * it sits just under it. The photo too: the profile shows only what anyone sees (2026-12-12).
 */
function LignePagePublique({ pseudo, avatarVersion }: { pseudo: string; avatarVersion: number | null }) {
  const queryClient = useQueryClient()
  const visibilite = useQuery({ queryKey: queryKeys.profileVisibility, queryFn: getProfileVisibility })
  const changer = useMutation({
    mutationFn: (open: boolean) => setProfileVisibility(open),
    onSuccess: (etat) => queryClient.setQueryData(queryKeys.profileVisibility, etat),
  })
  const adresse = `${window.location.origin}${import.meta.env.BASE_URL}u/${encodeURIComponent(pseudo)}`
  const erreur = visibilite.error ?? changer.error
  return (
    <Ligne titre="Mon profil" idTitre="ligne-page-publique">
      <PhotoProfil aUnePhoto={avatarVersion !== null} />
      {visibilite.data && (
        <Pastilles<'ouverte' | 'fermee'>
          nom="page-publique"
          idTitre="ligne-page-publique"
          valeur={visibilite.data.open ? 'ouverte' : 'fermee'}
          options={[
            { valeur: 'ouverte', libelle: 'Public' },
            { valeur: 'fermee', libelle: 'Privé' },
          ]}
          onChoix={(choix) => changer.mutate(choix === 'ouverte')}
        />
      )}
      {visibilite.data?.open && (
        <div className="flex flex-wrap items-center gap-2">
          <a href={adresse} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-sm break-all text-accentText underline">
            {adresse}
          </a>
          <BoutonCopier texte={adresse} libelle="Copier l’adresse" />
        </div>
      )}
      {erreur && (
        <p role="alert" className="text-sm text-dangerText">
          {messageDe(erreur)}
        </p>
      )}
    </Ligne>
  )
}

/**
 * What others see, closed until this says so: friends, the wall of their home page
 * (owner, 2026-12-16); any visitor, the ratings on the public page (2026-12-29).
 */
function LignePartage({
  titre,
  nom,
  ouvert,
  cle,
  lire,
  ecrire,
}: {
  titre: string
  nom: string
  /** The name of the open choice: who sees it, or where. */
  ouvert: string
  cle: readonly string[]
  lire: () => Promise<{ shared: boolean }>
  ecrire: (shared: boolean) => Promise<{ shared: boolean }>
}) {
  const queryClient = useQueryClient()
  const partage = useQuery({ queryKey: cle, queryFn: lire })
  const changer = useMutation({
    mutationFn: ecrire,
    onSuccess: (etat) => {
      queryClient.setQueryData(cle, etat)
      queryClient.invalidateQueries({ queryKey: queryKeys.mySpace })
      queryClient.invalidateQueries({ queryKey: ['share', 'profile'] })
    },
  })
  const erreur = partage.error ?? changer.error
  return (
    <Ligne titre={titre} idTitre={`ligne-${nom}`}>
      {partage.data && (
        <Pastilles<'ouvert' | 'moi'>
          nom={nom}
          idTitre={`ligne-${nom}`}
          valeur={partage.data.shared ? 'ouvert' : 'moi'}
          options={[
            { valeur: 'moi', libelle: 'Juste moi' },
            { valeur: 'ouvert', libelle: ouvert },
          ]}
          onChoix={(choix) => changer.mutate(choix === 'ouvert')}
        />
      )}
      {erreur && (
        <p role="alert" className="text-sm text-dangerText">
          {messageDe(erreur)}
        </p>
      )}
    </Ligne>
  )
}

/**
 * The account: the pseudo, then the address that signs in. The pseudo is
 * chosen at sign-up and never changes (2026-12-11): it is the address of the
 * public page, and a link given out must keep working.
 */
function LigneCompte({ compte }: { compte: Compte }) {
  return (
    <Ligne titre="Compte" idTitre="ligne-compte">
      <div className="flex min-w-0 flex-col pt-2.5">
        <span className="truncate text-base text-textPrimary">{compte.pseudo}</span>
        {/* The address signs in, it is never shown as a name. */}
        <span className="truncate text-xs text-textDim">{compte.email}</span>
      </div>
      <ChangeEmail />
    </Ligne>
  )
}

/** A choice among a few values: real radio buttons, drawn as glass pills. */
function Pastilles<T extends string>({
  nom,
  idTitre,
  valeur,
  options,
  onChoix,
}: {
  nom: string
  idTitre: string
  valeur: T
  options: { valeur: T; libelle: string }[]
  onChoix: (valeur: T) => void
}) {
  return (
    <div role="radiogroup" aria-labelledby={idTitre} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const choisi = option.valeur === valeur
        return (
          <label
            key={option.valeur}
            className={`iozy-teinte relative inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm font-semibold ring-1 transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent ${
              choisi ? 'bg-vive text-encreVive ring-transparent' : 'bg-verre text-textPrimary ring-ligneVerre'
            }`}
          >
            <input
              type="radio"
              name={nom}
              value={option.valeur}
              checked={choisi}
              onChange={() => onChoix(option.valeur)}
              className="sr-only"
            />
            {option.libelle}
          </label>
        )
      })}
    </div>
  )
}

function LigneCouleur() {
  const accent = useAccent()
  return (
    <Ligne titre="Couleur" idTitre="ligne-couleur">
      <Pastilles<AccentCompte>
        nom="accent"
        idTitre="ligne-couleur"
        valeur={accent}
        options={[
          { valeur: 'AUTO', libelle: 'Suit la jaquette' },
          { valeur: 'TERRACOTTA', libelle: 'Vert-bleu' },
        ]}
        onChoix={(choix) => setAccent(choix)}
      />
    </Ligne>
  )
}

function LigneApparence() {
  const { preference, setPreference } = useTheme()
  return (
    <Ligne titre="Apparence" idTitre="ligne-apparence">
      <Pastilles<PreferenceTheme>
        nom="apparence"
        idTitre="ligne-apparence"
        valeur={preference}
        options={[
          { valeur: 'system', libelle: 'Système' },
          { valeur: 'dark', libelle: 'Sombre' },
          { valeur: 'light', libelle: 'Clair' },
        ]}
        onChoix={setPreference}
      />
    </Ligne>
  )
}

/** What one collects, changed on the screen that first asked it. */
function LigneCollections({ choisies }: { choisies: string[] }) {
  const types = useQuery({ queryKey: queryKeys.entityTypes.all, queryFn: listEntityTypes })
  if (!types.data || types.data.length < 2) return null
  return (
    <Ligne titre="Mes collections" idTitre="ligne-collections">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-textPrimary">{chosenTypes(types.data, choisies).map((type) => type.label).join(', ')}</p>
        <Link to={stepPath(CHOICE_STEP)} className="btn-secondaire">
          Changer
        </Link>
      </div>
    </Ligne>
  )
}

function LigneAnimations() {
  const preference = useMouvement()
  return (
    <Ligne titre="Animations" idTitre="ligne-animations">
      <Pastilles<PreferenceMouvement>
        nom="animations"
        idTitre="ligne-animations"
        valeur={preference}
        options={[
          { valeur: 'system', libelle: 'Système' },
          { valeur: 'reduced', libelle: 'Réduites' },
        ]}
        onChoix={(choix) => setMouvement(choix)}
      />
    </Ligne>
  )
}

function LigneRappel() {
  const { on, change, error } = useReleaseReminder()
  if (on === undefined || on === null) return null
  return (
    <Ligne titre="Rappel de sortie" idTitre="ligne-rappel">
      <Pastilles<'jamais' | 'jour'>
        nom="rappel"
        idTitre="ligne-rappel"
        valeur={on ? 'jour' : 'jamais'}
        options={[
          { valeur: 'jamais', libelle: 'Jamais' },
          { valeur: 'jour', libelle: 'Le jour même' },
        ]}
        onChoix={(choix) => change(choix === 'jour')}
      />
      {error && (
        <p role="alert" className="text-sm text-dangerText">
          {error.message}
        </p>
      )}
    </Ligne>
  )
}

function LigneTitres({ ouvrir }: { ouvrir: boolean }) {
  const composition = useTitleComposition()
  const [ouvert, setOuvert] = useState(ouvrir)
  const ancre = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (ouvrir) ancre.current?.scrollIntoView?.({ behavior: mouvementReduit() ? 'auto' : 'smooth', block: 'start' })
  }, [ouvrir])
  return (
    <Ligne titre="Titres des mangas" idTitre="ligne-titres">
      <div ref={ancre} className="scroll-mt-4 lg:scroll-mt-24" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-base text-textPrimary">{resumeTitres(composition)}</span>
        <button
          type="button"
          className="btn-secondaire"
          aria-expanded={ouvert}
          aria-controls="choix-titres"
          onClick={() => setOuvert((o) => !o)}
        >
          {ouvert ? 'Fermer' : 'Changer l’ordre'}
        </button>
      </div>
      {ouvert && (
        <div id="choix-titres">
          <ChoixTitres />
        </div>
      )}
    </Ligne>
  )
}

/** IozyTest's own default, shown until the account has a sound setting. */
const SON_PAR_DEFAUT = { enabled: true, volume: 70 }

/**
 * The blindtest sound: read by IozyTest from the account when signed in. A
 * volume is saved once the slider rests (a drag is not twenty saves).
 */
function LigneSon({ compte }: { compte: Compte }) {
  const sauvegarde = useModifierCompte()
  const duCompte = compte.preferences?.blindtestSound ?? null
  // The choice that is on its way counts already: the next one starts from it.
  const son = (sauvegarde.isPending && sauvegarde.variables.preferences?.blindtestSound) || duCompte || SON_PAR_DEFAUT
  const [volume, setVolume] = useState(son.volume)
  const { mutate } = sauvegarde
  /** The volume that waits for the slider to rest. */
  const waiting = useRef<{ timer: ReturnType<typeof setTimeout>; save: () => void } | null>(null)

  // The account changed elsewhere (IozyTest, another tab): the slider follows.
  const [volumeLu, setVolumeLu] = useState(son.volume)
  if (volumeLu !== son.volume) {
    setVolumeLu(son.volume)
    setVolume(son.volume)
  }
  // Leaving the page is a rest too.
  useEffect(() => () => {
    if (!waiting.current) return
    clearTimeout(waiting.current.timer)
    waiting.current.save()
  }, [])

  function enregistrer(enabled: boolean, nouveauVolume: number) {
    // This one carries the volume: the waiting one would put the old switch back.
    if (waiting.current) clearTimeout(waiting.current.timer)
    waiting.current = null
    mutate({ preferences: { blindtestSound: { enabled, volume: nouveauVolume } } })
  }

  function surVolume(nouveau: number) {
    setVolume(nouveau)
    if (waiting.current) clearTimeout(waiting.current.timer)
    const save = () => enregistrer(son.enabled, nouveau)
    waiting.current = { timer: setTimeout(save, 400), save }
  }

  return (
    <Ligne titre="Son du blindtest" idTitre="ligne-son">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold text-textPrimary">
          <input
            type="checkbox"
            role="switch"
            checked={son.enabled}
            onChange={(e) => enregistrer(e.target.checked, volume)}
            className="h-5 w-5 accent-accent"
          />
          Effets sonores
        </label>
        <div className="flex min-w-[200px] flex-1 items-center gap-3 text-sm text-textPrimary">
          <input
            type="range"
            aria-label="Volume du blindtest"
            aria-valuetext={`${volume} %`}
            min={0}
            max={100}
            step={5}
            value={volume}
            disabled={!son.enabled}
            onChange={(e) => surVolume(Number(e.target.value))}
            className="h-11 flex-1 accent-accent disabled:opacity-40"
          />
          {/* Read by the eye; a screen reader hears the slider's own value. */}
          <span aria-hidden="true" className="w-14 text-right font-display text-lg font-bold tabular-nums">
            {volume} %
          </span>
        </div>
      </div>
      {sauvegarde.isError ? (
        <p role="alert" className="text-sm text-dangerText">
          Pas enregistré : {messageDe(sauvegarde.error)}
        </p>
      ) : (
        !duCompte && (
          <p className="text-xs text-textDim">
            Pas encore réglé sur ton compte : IozyTest garde pour l’instant le réglage de chaque appareil.
          </p>
        )
      )}
    </Ligne>
  )
}

function LigneDonnees() {
  return (
    <Ligne titre="Mes données" idTitre="ligne-donnees">
      <p className="text-sm text-textDim">
        L’historique des analyses d’achat n’est pas exporté.
      </p>
      <div className="flex flex-wrap gap-2">
        <a href="/api/export/json" download className="btn-secondaire">
          <Download size={16} aria-hidden="true" />
          Télécharger en JSON
        </a>
        <a href="/api/export/csv" download className="btn-secondaire">
          Télécharger en CSV (.zip)
        </a>
        <Link to="/profile/import" className="btn-secondaire">
          <Upload size={16} aria-hidden="true" />
          Importer un fichier
        </Link>
      </div>
    </Ligne>
  )
}
