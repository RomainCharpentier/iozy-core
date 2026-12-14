import { expect, test } from '@playwright/test'
import { jetonCsrf } from './amorcage'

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
  await expect(options.last()).toHaveText(`Chercher « lanterne ${suffixe} » dans le catalogue`)

  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: titre })).toBeVisible()
  await expect(palette).toBeHidden()
})
