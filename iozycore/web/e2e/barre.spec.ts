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

  // --- The four destinations, Accueil lit at home. IozyTest is a neighbour app since lot
  //     234: the brand's app switcher leads there, not the bar. "Mes manques" took the
  //     place of Sorties and À acheter; its count depends on what other specs left.
  await expect(nav.getByRole('link')).toHaveText(['Accueil', 'Collection', /^Mes manques/, 'Partager'])
  await expect(nav.getByRole('link', { name: 'Accueil' })).toHaveAttribute('aria-current', 'page')

  await nav.getByRole('link', { name: /^Mes manques/ }).click()
  await expect(page).toHaveURL(/\/to-buy$/)
  await expect(nav.getByRole('link', { name: /^Mes manques/ })).toHaveAttribute('aria-current', 'page')

  // --- The old Sorties address opens the Frise view of the same destination
  await page.goto('/releases')
  await expect(page).toHaveURL(/\/to-buy\?vue=frise$/)
  await expect(page.getByRole('link', { name: 'Frise' })).toHaveAttribute('aria-current', 'page')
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
