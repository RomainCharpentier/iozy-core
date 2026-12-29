/**
 * <b>The page of one volume.</b> An owned volume opens in a popup beside
 * itself, with its own address: its prices and the copy owned are there, and
 * the back button puts it away.
 */
import { expect, test } from '@playwright/test'
import { serieAvecEdition } from './amorcage'

test('open an owned volume, read its price, close it with back', async ({ page }) => {
  const titre = `Tome seul ${Date.now()}`
  const { entityId } = await serieAvecEdition(page, {
    titre,
    edition: 'Standard',
    totalVolumes: 4,
    tomesPossedes: [1, 2],
    prixNeufAuTome: 7,
  })
  await page.goto(`/entity/${entityId}`)

  // A click on an owned volume chooses it; the row above the grid opens it.
  await page.getByRole('button', { name: 'Tome 2', exact: true }).click()
  await page.getByRole('button', { name: 'Voir le tome 2' }).click()

  await expect(page).toHaveURL(/[?&]tome=2/)
  const panneau = page.getByRole('dialog', { name: 'Tome 2' })
  await expect(panneau.getByText('7,00 €', { exact: true })).toBeVisible()
  // Nobody typed it: the copy got the new price of its edition when it was added.
  await expect(panneau.getByText('Payé 7,00 €')).toBeVisible()
  await expect(panneau.getByText(/Dans ta collection depuis le/)).toBeVisible()
  // Beside its volume, never over it, and inside the screen.
  const tuile = (await page.locator('[data-element-cle="volume-2"]').boundingBox())!
  await expect
    .poll(async () => {
      const boite = (await panneau.boundingBox())!
      const aCote = boite.x >= tuile.x + tuile.width || boite.x + boite.width <= tuile.x || boite.y >= tuile.y + tuile.height
      const dedans = boite.x >= 0 && boite.y >= 0 && boite.x + boite.width <= page.viewportSize()!.width
      return aCote && dedans
    })
    .toBe(true)

  await page.goBack()
  await expect(panneau).toBeHidden()
})
