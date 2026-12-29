import { expect, test } from '@playwright/test'
import { serieAvecEdition, TYPE_MANGA } from './amorcage'

/**
 * <b>My ratings make the ranking (owner, 2026-12-29).</b>
 *
 * <p>A cover, then a rating: the work moves to its row, and its page shows the
 * same rating. The old address of the general ranking lands there.
 */
test('the Classement view of Collection rates an owned work with two clicks', async ({ page }) => {
  const titre = `Notée ${Date.now()}`
  const { entityId } = await serieAvecEdition(page, { titre, edition: 'Standard', totalVolumes: 3, tomePossede: 1 })

  await page.goto('/collection')
  await page.getByRole('radio', { name: 'Classement' }).click()
  await expect(page).toHaveURL(/vue=classement/)
  await page.getByRole('button', { name: `${titre}, à noter` }).click()
  await page.getByRole('region', { name: `Note de ${titre}` }).getByRole('button', { name: '8', exact: true }).click()
  await expect(page.getByRole('listitem', { name: 'Noté 8' }).getByRole('button', { name: `${titre}, noté 8` })).toBeVisible()

  // The message of this rating never hides the ratings of the next one.
  await page.getByRole('button', { name: `${titre}, noté 8` }).click()
  const barre = page.getByRole('region', { name: `Note de ${titre}` })
  for (const taille of [{ width: 390, height: 844 }, { width: 1280, height: 720 }]) {
    await page.setViewportSize(taille)
    const message = (await page.getByRole('status').filter({ hasText: 'Noté 8' }).boundingBox())!
    expect(message.y + message.height).toBeLessThanOrEqual((await barre.boundingBox())!.y)
  }

  await page.goto(`/entity/${entityId}`)
  await expect(page.getByRole('group', { name: 'Ma note sur 10' }).getByRole('button', { name: '8', exact: true })).toHaveAttribute('aria-pressed', 'true')

  await page.goto(`/tier-lists/general/${TYPE_MANGA}`)
  await expect(page).toHaveURL(new RegExp(`/collection\\?vue=classement&categorie=${TYPE_MANGA}$`))
  await expect(page.getByRole('button', { name: `${titre}, noté 8` })).toBeVisible()

  await page.getByRole('radio', { name: 'Étagères' }).click()
  await expect(page).toHaveURL(/\/collection$/)
})
