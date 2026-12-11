import { useLocation } from 'react-router-dom'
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
    <div className="flex flex-col gap-10">
      <h1 className="font-display text-outil font-bold tracking-[-0.045em] text-textPrimary lg:pt-4">Réglages</h1>
      <Reglages ouvrirTitres={focusTitres} />
    </div>
  )
}
