import { expect, test } from '@playwright/test'
import { jetonCsrf, serieAvecEdition } from './amorcage'

/**
 * <b>Ctrl K finds what I have, from any screen, without a click.</b>
 *
 * <p>A work added for the test is found by its title, large, and Enter twice
 * opens its page: once to reach the answer, once to follow it.
 */
test('Ctrl K finds an owned work and Enter opens it', async ({ page }) => {
  const suffixe = Date.now()
  const titre = `Lanterne ${suffixe}`
  await page.goto('/')
  const entetes = { 'Content-Type': 'application/json', 'X-XSRF-TOKEN': await jetonCsrf(page) }

  const type = await page.request.post('/api/entity-types', {
    headers: entetes,
    data: { code: `LANTERNE_${suffixe}`, label: `Lanternes ${suffixe}`, allowedExperienceTypes: [], customFieldKeys: [] },
  })
  expect(type.ok()).toBeTruthy()
  const { id: entityTypeId } = (await type.json()) as { id: string }
  const ajout = await page.request.post('/api/entities/quick-add', {
    headers: entetes,
    data: { entityTypeId, title: titre, condition: 'NEW', attributes: {} },
  })
  expect(ajout.ok()).toBeTruthy()

  await page.goto('/collection')
  await expect(page.getByRole('heading', { name: 'Collection' })).toBeVisible()
  await page.keyboard.press('Control+k')
  const field = page.getByRole('searchbox', { name: 'Chercher ou ajouter' })
  await expect(field).toBeFocused()
  await field.fill(`lanterne ${suffixe}`)
  await page.keyboard.press('Enter')
  const answer = page.getByRole('region', { name: titre })
  await expect(answer.getByText('Chez toi')).toBeVisible()
  await expect(answer.getByRole('link', { name: 'Voir la fiche' })).toBeFocused()

  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/entity\//)
  await expect(page.getByRole('heading', { name: titre })).toBeVisible()
})

test('"titre 3" adds the volume 3 in one click, and Annuler takes it back', async ({ page }) => {
  const suffixe = Date.now()
  const titre = `Phare ${suffixe}`
  const { entityId } = await serieAvecEdition(page, { titre, edition: 'Standard', totalVolumes: 6, tomePossede: 1 })

  await page.goto(`/entity/${entityId}`)
  await expect(page.getByText('1 sur 6', { exact: true })).toBeVisible()
  await page.keyboard.press('Control+k')
  await page.getByRole('searchbox', { name: 'Chercher ou ajouter' }).fill(`phare ${suffixe} 3`)
  const answer = page.getByRole('region', { name: titre })
  await answer.getByRole('button', { name: 'J’ai le 3' }).click()
  await expect(answer.getByText('Tu as le 3')).toBeVisible()
  await page.getByRole('button', { name: 'Annuler' }).click()
  await expect(answer.getByRole('button', { name: 'J’ai le 3' })).toBeVisible()
})

test('on a phone, the search tab opens the search ready to type, with the scan at hand', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/collection')
  // A-23: the search is the central button, between Collection and Manques; no target under 44 px, even at 320 px.
  const barre = page.getByRole('navigation', { name: 'Navigation principale' })
  await expect(barre.locator(':scope > *')).toHaveText(['Accueil', 'Collection', '', 'Manques'])
  for (const largeur of [390, 320]) {
    await page.setViewportSize({ width: largeur, height: 844 })
    for (const cible of await barre.locator('a, button').all()) {
      const taille = await cible.boundingBox()
      expect(Math.min(taille!.width, taille!.height)).toBeGreaterThanOrEqual(44)
    }
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Chercher', exact: true }).click()
  await expect(page).toHaveURL(/\/add$/)
  await expect(page.getByRole('searchbox', { name: 'Chercher ou ajouter' })).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0)
  await page.getByRole('link', { name: 'Scanner' }).click()
  await expect(page).toHaveURL(/\/scan$/)
})
