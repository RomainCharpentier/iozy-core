import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { CheckCheck, CopyCheck, Tags, ChevronRight, BookMarked, Users, Hash, Lock } from 'lucide-react'
import { EtatVide } from '@/common/components/EtatVide'
import { EnTeteSection } from '@/common/components/EnTeteSection'
import { useAuth } from '@/common/hooks/useAuth'
import { listWorksToCheck } from '@/common/api/toCheck'
import { queryKeys } from '@/common/lib/queryKeys'
import { BackupCard } from './BackupCard'
import { CatalogueCard } from './CatalogueCard'
import { HealthCard } from './HealthCard'

interface AdminLink {
  to: string
  label: string
  icon: typeof Tags
  /** What waits behind the link; nothing is shown for zero. */
  count?: number
}

/**
 * What is neither an account setting, nor a device setting.
 *
 * <h2>Two sections, two scales</h2>
 * <b>Ma collection</b>: what DESCRIBES it - the categories it accepts, the
 * reference editions that make the "X/Y" possible, and the tags set
 * on the works. It is configured once and then forgotten, unlike the
 * theme or the language of the titles, which stay in Paramètres.
 * <p>
 * The <b>tags</b> are only there for an administrator, unlike the two
 * others: they describe a work of the SHARED catalog, and setting them therefore
 * commits all the accounts (see TagController). Reading them, on the other hand, is
 * open - it is what makes the filter of Ma collection usable.
 *
 * <p><b>Cette instance</b>: the machine, not the data - the state of the nightly
 * backup (lot 249), the state of the instance (F-05), then the accounts. It only appears for an administrator.
 *
 * <h2>What left this screen</h2>
 * The <b>export</b>: it lived here, next to the collection categories, as
 * if downloading one's collection were technical configuration. It is the
 * opposite - it is the guarantee of being able to leave with one's data, and it
 * belongs to the account that owns it, therefore to <b>Paramètres ▸ Mon compte</b>.
 *
 * <p>The <b>BGG import</b>: getting one's games from BoardGameGeek is
 * ADDING to one's collection - the same intention as typing a title or scanning a
 * barcode, with a third source. It joined <b>Rechercher</b>, next
 * to Scanner. Nothing administrative in it.
 *
 * <p>These two departures say the same thing: this screen describes or configures, it
 * does nothing in the place of the user.
 */
const MA_COLLECTION: AdminLink[] = [
  {
    to: '/types',
    label: 'Catégories',
    icon: Tags,
  },
  {
    to: '/editions',
    label: 'Éditions de référence',
    icon: BookMarked,
  },
]

/**
 * Reserved for administrators, and absent for the others.
 * <p>
 * Hiding it is NOT what protects: the server answers 403 on
 * {@code /api/admin/**} whatever the screen (see SecurityConfig). What is
 * at stake here is something else - not offering a door that will not open.
 */
/** Reserved for administrators, like the accounts - and for the same reason:
 *  what one does there commits the others. */
const TAGS: AdminLink = {
  to: '/administration/tags',
  label: 'Tags',
  icon: Hash,
}

const DUPLICATES: AdminLink = {
  to: '/administration/doublons',
  label: 'Œuvres en double',
  icon: CopyCheck,
}

const TO_CHECK: AdminLink = {
  to: '/administration/a-verifier',
  label: 'Corriger les œuvres',
  icon: CheckCheck,
}

const CETTE_INSTANCE: AdminLink[] = [
  {
    to: '/administration/comptes',
    label: 'Comptes',
    icon: Users,
  },
]

export function AdministrationPage() {
  const { compte } = useAuth()
  const toCheck = useQuery({
    queryKey: queryKeys.admin.toCheck,
    queryFn: listWorksToCheck,
    enabled: compte?.admin === true,
  })

  return (
    <div className="flex flex-col gap-5">
      <EnTeteSection
        niveau={1}
        titre="Administration"
      />

      {compte?.admin === true ? (
        <>
          <Groupe titre="Ma collection" liens={[...MA_COLLECTION, TAGS, { ...TO_CHECK, count: toCheck.data?.length }, DUPLICATES]}>
            <CatalogueCard />
          </Groupe>
          <Groupe titre="Cette instance" liens={CETTE_INSTANCE}>
            <BackupCard />
            <HealthCard />
          </Groupe>
        </>
      ) : (
        <EtatVide
          icone={Lock}
          titre="Réservé à l’administrateur"
        />
      )}
    </div>
  )
}

function Groupe({ titre, liens, children }: { titre: string; liens: AdminLink[]; children?: ReactNode }) {
  // `aria-labelledby` and not a simple visual title: without an accessible name, a
  // <section> is not a landmark - a screen reader goes through it without being able to
  // jump from one group to another, and the two scales become a single flat
  // list again, exactly what we have just untangled.
  const id = `groupe-${titre.replace(/\s+/g, '-').toLowerCase()}`
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <h2 id={id} className="font-display text-section font-bold tracking-[-0.02em] text-textPrimary">
        {titre}
      </h2>
      {children}
      <ul className="flex flex-col gap-2">
        {liens.map(({ to, label, icon: Icon, count }) => (
          <li key={to}>
            <Link
              to={to}
              className="flex items-center gap-3 rounded-2xl barre-verre p-4 ring-1 ring-ligneVerre transition hover:ring-textDim"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface2 text-accentText">
                <Icon size={18} />
              </span>
              <span className="flex-1 font-medium text-textPrimary">{label}</span>
              {!!count && (
                <span className="rounded-full bg-accentTint px-2.5 py-0.5 text-sm font-semibold text-accentText">{count}</span>
              )}
              <ChevronRight size={16} className="shrink-0 text-textDim" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
