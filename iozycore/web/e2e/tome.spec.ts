/**
 * <b>The page of one volume.</b> An owned volume opens beside its
 * series, with its own address: its prices and the copy owned are there, and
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

  // A click on an owned volume unfolds what can be done with it.
  await page.getByRole('button', { name: 'Tome 2', exact: true }).click()
  await page.getByRole('button', { name: 'Voir le tome 2' }).click()

  await expect(page).toHaveURL(/[?&]tome=2/)
  const panneau = page.getByRole('complementary', { name: 'Tome 2' })
  await expect(panneau.getByText('7,00 €')).toBeVisible()
  await expect(panneau.getByText(/Dans ta collection depuis le/)).toBeVisible()

  await page.goBack()
  await expect(panneau).toBeHidden()
})
