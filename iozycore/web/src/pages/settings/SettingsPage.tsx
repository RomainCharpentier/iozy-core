import { useLocation } from 'react-router-dom'
import { EnTeteSection } from '@/common/components/EnTeteSection'
import { Reglages } from './Reglages'

/**
 * Réglages, apart from Profil since 2026-12-11: Profil is the public page,
 * this screen holds what only the account sees.
 */
export function SettingsPage() {
  const location = useLocation()
  // "Langue des titres" of the add search: the title row, open.
  const focusTitres = !!(location.state as { focusAppareil?: boolean } | null)?.focusAppareil
  return (
    <div className="flex flex-col gap-5">
      <EnTeteSection niveau={1} titre="Réglages" />
      <Reglages ouvrirTitres={focusTitres} />
    </div>
  )
}
