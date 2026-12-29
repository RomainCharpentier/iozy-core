import { expect, test } from '@playwright/test'
import { nouveauCompte } from './compte'
import { jetonCsrf } from './amorcage'

/**
 * A new account says what it has from what the installation already knows
 * (lot 506): nothing is written before "Ajouter", and what is owned is not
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
    expect((await page.request.post('/api/entities/quick-add', { headers, data: { entityTypeId, title, condition: 'NEW', attributes: { coverImageUrl: 'https://covers.example/x.jpg' } } })).ok()).toBe(true)

  const { contexte, page: theirs } = await nouveauCompte(browser, pseudo)
  try {
    const known = theirs.getByRole('list', { name: 'Titres connus' })
    await known.getByRole('button', { name: first }).click()
    const bar = theirs.getByRole('dialog', { name: first })
    await bar.getByRole('button', { name: '8' }).click()
    expect(await (await theirs.request.get('/api/ownerships')).json()).toEqual([])
    await bar.getByRole('button', { name: 'Ajouter' }).click()

    await expect(theirs.getByText(`${first} ajouté`)).toBeVisible()
    await expect(theirs.getByRole('heading', { name: 'Et quoi d’autre ?' })).toBeVisible()
    await expect(theirs.getByRole('link', { name: `${first}, 8 sur 10` })).toBeVisible()

    // --- "Annuler" takes back the work and its rating
    await theirs.getByRole('button', { name: 'Annuler' }).click()
    await expect(theirs.getByRole('heading', { name: 'Qu’est-ce que tu as chez toi ?' })).toBeVisible()
    await expect.poll(async () => (await theirs.request.get('/api/experiences')).json()).toEqual([])
    expect(await (await theirs.request.get('/api/ownerships')).json()).toEqual([])

    // --- Found by its title this time
    await theirs.getByLabel('Chercher ce que tu as').fill(first)
    await theirs.getByRole('list', { name: 'Titres trouvés' }).getByRole('button', { name: first }).click()
    await theirs.getByRole('dialog', { name: first }).getByRole('button', { name: 'Ajouter' }).click()
    await expect(theirs.getByRole('link', { name: first, exact: true })).toBeVisible()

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
