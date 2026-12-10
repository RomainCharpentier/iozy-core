import { expect, test } from '@playwright/test'

/**
 * <b>The glass top bar of the redesign (lot 210), for real.</b>
 *
 * The four destinations of the site, the "Chercher ou ajouter" field that
 * lands on the catalog search, and its two other ways to add. Each link is
 * the kind of thing that breaks in silence: the bar keeps drawing, a screen
 * simply stops being reachable.
 */
test('the top bar leads to each intention, and the search lands on the catalog', async ({ page }) => {
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Navigation principale' })

  // --- The four destinations, Accueil lit at home. "Mes manques" took the place of
  //     Sorties and À acheter, and carries no count (owner, 2026-12-10).
  await expect(nav.getByRole('link')).toHaveText(['Accueil', 'Collection', 'Mes manques', 'Partager'])
  await expect(nav.getByRole('link', { name: 'Accueil' })).toHaveAttribute('aria-current', 'page')

  await nav.getByRole('link', { name: /^Mes manques/ }).click()
  await expect(page).toHaveURL(/\/to-buy$/)
  await expect(nav.getByRole('link', { name: /^Mes manques/ })).toHaveAttribute('aria-current', 'page')

  // --- The calendar opens from a card on the left of the list, and comes back from its title
  await page.getByRole('link', { name: /^Calendrier des sorties/ }).click()
  await expect(page).toHaveURL(/\/to-buy\?vue=frise$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Calendrier des sorties' })).toBeVisible()
  await page.getByRole('link', { name: 'Mes manques', exact: true }).first().click()
  await expect(page).toHaveURL(/\/to-buy$/)

  // --- The old Sorties address opens the calendar of the same destination
  await page.goto('/releases')
  await expect(page).toHaveURL(/\/to-buy\?vue=frise$/)
  await expect(nav.getByRole('link', { name: /^Mes manques/ })).toHaveAttribute('aria-current', 'page')

  // --- "Partager" opens its own page (lot 217)
  await nav.getByRole('link', { name: 'Partager' }).click()
  await expect(page).toHaveURL(/\/share$/)
  await expect(page.getByRole('heading', { name: 'Ta page publique' })).toBeVisible()
  await expect(nav.getByRole('link', { name: 'Partager' })).toHaveAttribute('aria-current', 'page')

  // --- The search sends its text to the catalog
  const champ = page.getByRole('searchbox', { name: 'Chercher ou ajouter' }).first()
  await champ.fill('Berserk')
  await champ.press('Enter')
  await expect(page).toHaveURL(/\/add\?q=Berserk$/)

  // --- And its menu offers the two other ways to add
  await page.getByRole('button', { name: "Autres façons d'ajouter" }).first().click()
  await expect(page.getByRole('link', { name: 'Scanner un code' })).toHaveAttribute('href', '/scan')
  await page.getByRole('link', { name: 'Depuis une photo' }).click()
  await expect(page).toHaveURL(/\/import-photo$/)
})
