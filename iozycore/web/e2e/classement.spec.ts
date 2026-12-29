import { expect, test } from '@playwright/test'
import { serieAvecEdition, TYPE_MANGA } from './amorcage'
import { COMPTE } from './compte'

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

  // --- The ratings reach the public page only once the account says so.
  await page.goto(`/u/${COMPTE.pseudo}`)
  await expect(page.getByRole('heading', { level: 1, name: COMPTE.pseudo })).toBeVisible()
  const tris = page.getByRole('group', { name: 'Trier' })
  await expect(tris.getByRole('button', { name: 'Note' })).toHaveCount(0)
  const choix = page.getByRole('radiogroup', { name: 'Classement par notes' })
  await page.goto('/settings')
  // A drawn pill covers the real button: a click on its word is what a person does.
  await choix.getByText('Sur mon profil').click()
  await expect(choix.getByRole('radio', { name: 'Sur mon profil' })).toBeChecked()
  await page.goto(`/u/${COMPTE.pseudo}`)
  await expect(tris.getByRole('button', { name: 'Note' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('region', { name: 'Activité' }).getByRole('listitem').filter({ hasText: `A noté ${titre}` })).toContainText('8')
  await page.goto('/settings')
  await choix.getByText('Juste moi').click()
  await expect(choix.getByRole('radio', { name: 'Juste moi' })).toBeChecked()

  await page.goto('/collection?vue=classement')
  await page.getByRole('radio', { name: 'Étagères' }).click()
  await expect(page).toHaveURL(/\/collection$/)
})
