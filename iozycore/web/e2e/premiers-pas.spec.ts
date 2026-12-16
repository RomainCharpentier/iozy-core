import { expect, test } from '@playwright/test'
import { nouveauCompte } from './compte'
import { jetonCsrf } from './amorcage'

/**
 * A new account fills its wall from what the installation already knows
 * (N-15): nothing is written before "Je les ai", and what is owned is not
 * offered again.
 */
test('a new account ticks what it has in the catalogue', async ({ page, browser }) => {
  const suffix = Date.now()
  const pseudo = `neuf${String(suffix).slice(-6)}`
  await page.goto('/')
  const headers = { 'X-XSRF-TOKEN': await jetonCsrf(page) }
  const type = await page.request.post('/api/entity-types', {
    headers,
    data: { code: `FIG_${suffix}`, label: `Figurines ${suffix}`, allowedExperienceTypes: ['READ'], customFieldKeys: [] },
  })
  expect(type.ok()).toBe(true)
  const { id: entityTypeId } = (await type.json()) as { id: string }
  const [first, second] = [`Totoro ${suffix}`, `Kiki ${suffix}`]
  for (const title of [first, second])
    expect((await page.request.post('/api/entities/quick-add', { headers, data: { entityTypeId, title, condition: 'NEW' } })).ok()).toBe(true)

  const { contexte, page: theirs } = await nouveauCompte(browser, pseudo)
  try {
    const known = theirs.getByRole('region', { name: 'Déjà dans le catalogue' })
    await known.getByRole('button', { name: first }).click()
    expect(await (await theirs.request.get('/api/ownerships')).json()).toEqual([])
    await theirs.getByRole('region', { name: 'Ta sélection' }).getByRole('button', { name: 'Je les ai' }).click()

    await expect(theirs.getByText('1 objet dans ta collection')).toBeVisible()
    await expect(theirs.getByRole('region', { name: 'Ta collection' }).getByRole('link', { name: first })).toBeVisible()

    // --- The same tool later, from the Catalogue: only what is left
    await theirs.goto('/add')
    await theirs.getByRole('button', { name: 'Cocher ce que j’ai' }).click()
    await expect(theirs.getByRole('button', { name: second, exact: true })).toBeVisible()
    await expect(theirs.getByRole('button', { name: first, exact: true })).toHaveCount(0)
  } finally {
    await contexte.close()
    const accounts = (await (await page.request.get('/api/admin/comptes')).json()) as { id: string; pseudo: string }[]
    const account = accounts.find((a) => a.pseudo === pseudo)
    if (account) await page.request.delete(`/api/admin/comptes/${account.id}`, { headers })
  }
})
