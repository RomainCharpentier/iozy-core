import { expect, test } from '@playwright/test'

/**
 * <b>The figures unfold under the figure of Collection (A-26).</b>
 *
 * <p>The old Statistiques address lands there, and closing folds them away.
 */
test('the Statistiques address opens the figures of Collection, which fold back', async ({ page }) => {
  await page.goto('/stats')
  await expect(page).toHaveURL(/\/collection\?chiffres=1$/)
  await expect(page.getByRole('heading', { name: 'Par catégorie' })).toBeVisible()

  await page.getByRole('button', { name: 'Fermer les chiffres' }).click()
  await expect(page).toHaveURL(/\/collection$/)
  await expect(page.getByRole('heading', { name: 'Par catégorie' })).toBeHidden()

  await page.getByRole('button', { name: 'Les chiffres' }).click()
  await expect(page.getByRole('heading', { name: 'Par catégorie' })).toBeVisible()
})
