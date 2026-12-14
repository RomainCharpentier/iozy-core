import { expect, test } from '@playwright/test'
import { serieAvecEdition, TYPE_MANGA } from './amorcage'

/**
 * <b>Collection ranks in place (A-26).</b>
 *
 * <p>The Classement view shows the general ranking of a category: a cover,
 * then a rank, no drag. The old address of that ranking lands there.
 */
test('the Classement view of Collection ranks an owned work with two clicks', async ({ page }) => {
  const titre = `Classée ${Date.now()}`
  await serieAvecEdition(page, { titre, edition: 'Standard', totalVolumes: 3, tomePossede: 1 })

  await page.goto('/collection')
  await page.getByRole('radio', { name: 'Classement' }).click()
  await expect(page).toHaveURL(/vue=classement/)
  await page.getByRole('button', { name: 'Manga', exact: true }).click()
  await page.getByRole('button', { name: `${titre}, non classée` }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'S', exact: true }).click()
  await expect(page.getByRole('button', { name: `${titre}, rang S` })).toBeVisible()

  await page.goto(`/tier-lists/general/${TYPE_MANGA}`)
  await expect(page).toHaveURL(new RegExp(`/collection\\?vue=classement&categorie=${TYPE_MANGA}$`))
  await expect(page.getByRole('button', { name: `${titre}, rang S` })).toBeVisible()

  await page.getByRole('radio', { name: 'Étagères' }).click()
  await expect(page).toHaveURL(/\/collection$/)
})
