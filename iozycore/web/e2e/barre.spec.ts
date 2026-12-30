import { expect, test } from '@playwright/test'

/**
 * <b>The glass top bar of the redesign (lot 210), for real.</b>
 *
 * The four destinations of the site, and the "Chercher ou ajouter" field that
 * opens the search page: the catalog and the other ways to add. Each link is
 * the kind of thing that breaks in silence: the bar keeps drawing, a screen
 * simply stops being reachable.
 */
test('the top bar leads to each intention, and the search lands on the catalog', async ({ page }) => {
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Navigation principale' })

  // --- The three destinations, Accueil lit at home. "Mes manques" took the place of
  //     Sorties and À acheter, and carries no count (owner, 2026-12-10).
  await expect(nav.getByRole('link')).toHaveText(['Accueil', 'Collection', 'Mes manques'])
  await expect(nav.getByRole('link', { name: 'Accueil' })).toHaveAttribute('aria-current', 'page')

  await nav.getByRole('link', { name: /^Mes manques/ }).click()
  await expect(page).toHaveURL(/\/to-buy$/)
  await expect(nav.getByRole('link', { name: /^Mes manques/ })).toHaveAttribute('aria-current', 'page')

  // --- The calendar opens from a card on the left of the list, and comes back from its title
  await page.getByRole('link', { name: /^Calendrier des sorties/ }).click()
  await expect(page).toHaveURL(/\/to-buy\?vue=frise$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Calendrier des sorties' })).toBeVisible()
  await page.getByRole('button', { name: 'Mes manques', exact: true }).click()
  await expect(page).toHaveURL(/\/to-buy$/)

  // --- The old Sorties address opens the calendar of the same destination
  await page.goto('/releases')
  await expect(page).toHaveURL(/\/to-buy\?vue=frise$/)
  await expect(nav.getByRole('link', { name: /^Mes manques/ })).toHaveAttribute('aria-current', 'page')

  // --- The old "Partager" address leads to Profil, where the public page is set
  await page.goto('/share')
  await expect(page).toHaveURL(/\/profile$/)

  // --- The field opens the search page, and what is typed lives in its address
  const field = page.getByRole('searchbox', { name: 'Chercher ou ajouter' })
  await field.click()
  await expect(page).toHaveURL(/\/add$/)
  await field.fill('Vagabond inconnu')
  await expect(page).toHaveURL(/\/add\?q=Vagabond\+inconnu$/)

  // --- And, empty, the page offers the other ways to add
  await field.fill('')
  await expect(page.getByRole('link', { name: 'Scanner' })).toBeVisible()
  await page.getByRole('link', { name: 'Photo d’étagère' }).click()
  await expect(page).toHaveURL(/\/import-photo$/)
})

test('the whole bar fits from the width where it appears: the profile is never off the screen', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.goto('/')
  await expect(page.getByRole('link', { name: /^Mon profil/ })).toBeInViewport({ ratio: 1 })
  await page.goto('/add')
  // The filters come from the API: measured before them, the page always fits.
  await expect(page.getByRole('button', { name: 'Manga', exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0)
})
