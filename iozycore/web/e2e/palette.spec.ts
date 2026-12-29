import { expect, test } from '@playwright/test'
import { jetonCsrf, serieAvecEdition } from './amorcage'

/**
 * <b>Ctrl K finds what I have, from any screen, without a click (N-13).</b>
 *
 * <p>A work added for the test is found by a few letters of its title, before
 * the catalogue line, and Enter opens its page.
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
  await expect(page.getByRole('heading', { name: 'Ma collection' })).toBeVisible()
  await page.keyboard.press('Control+k')
  const palette = page.getByRole('dialog', { name: 'Chercher ou ajouter' })
  await expect(palette).toBeVisible()
  await page.getByRole('combobox').fill(`lanterne ${suffixe}`)
  const options = palette.getByRole('option')
  await expect(options.first()).toHaveText(new RegExp(titre))
  await expect(options.last()).toHaveText(`Chercher « lanterne ${suffixe} » hors du catalogue`)

  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: titre })).toBeVisible()
  await expect(palette).toBeHidden()
})

test('"titre 3" then Ctrl + Enter adds the volume 3, and Annuler takes it back', async ({ page }) => {
  const suffixe = Date.now()
  const titre = `Phare ${suffixe}`
  const { entityId } = await serieAvecEdition(page, { titre, edition: 'Standard', totalVolumes: 6, tomePossede: 1 })

  await page.goto(`/entity/${entityId}`)
  await expect(page.getByText('1 sur 6', { exact: true })).toBeVisible()
  await page.keyboard.press('Control+k')
  await page.getByRole('combobox').fill(`phare ${suffixe} 3`)
  const palette = page.getByRole('dialog', { name: 'Chercher ou ajouter' })
  await expect(palette.getByRole('option').first()).toHaveText(`Ajouter le tome 3 de ${titre} à ta collection`)
  await page.keyboard.press('Control+Enter')

  await expect(palette).toBeHidden()
  await expect(page.getByText('2 sur 6', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Annuler' }).click()
  await expect(page.getByText('1 sur 6', { exact: true })).toBeVisible()
})

test('on a phone, the search tab opens the palette full screen, with the scan at hand', async ({ page }) => {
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
  const palette = page.getByRole('dialog', { name: 'Chercher ou ajouter' })
  await expect(palette).toBeVisible()
  const boite = await palette.boundingBox()
  expect(boite?.width).toBe(390)
  await page.getByRole('button', { name: 'Fermer' }).click()
  await expect(palette).toBeHidden()

  await page.getByRole('button', { name: 'Chercher', exact: true }).click()
  await page.getByRole('button', { name: 'Scanner' }).click()
  await expect(page).toHaveURL(/\/scan$/)
})
