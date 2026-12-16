import { expect, test, type Browser } from '@playwright/test'
import { CODE_INVITATION, COMPTE } from './compte'
import { jetonCsrf } from './amorcage'

async function nouveauCompte(browser: Browser, pseudo: string) {
  const contexte = await browser.newContext({ storageState: { cookies: [], origins: [] } })
  const page = await contexte.newPage()
  await page.goto('/')
  await page.getByRole('button', { name: 'Créer un compte avec une invitation' }).click()
  await page.getByLabel('Adresse e-mail').fill(`${pseudo}@iozycore.test`)
  await page.getByLabel('Mot de passe').fill('un-mot-de-passe-amis')
  await page.getByLabel('Pseudo').fill(pseudo)
  await page.getByLabel('Code d’invitation').fill(CODE_INVITATION)
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  await expect(page.getByRole('heading', { name: /Ta première jaquette/ })).toBeVisible()
  return { contexte, page }
}

/**
 * Friends (2026-12-12): one asks from the other's page, the other answers from
 * the home page, and only then does each show on the other's profile. A new
 * account asks the suite's account, so nothing stays on it after the journey.
 */
test('ask from a page, accept from the home page, and both profiles list each other', async ({ page, browser }) => {
  const suffixe = Date.now()
  const pseudo = `ami${String(suffixe).slice(-6)}`
  // An empty page answers "n'existe pas": one wish is enough to open it.
  await page.goto('/')
  const entetes = { 'X-XSRF-TOKEN': await jetonCsrf(page) }
  const type = await page.request.post('/api/entity-types', {
    headers: entetes,
    data: { code: `VOEUX_${suffixe}`, label: `Vœux ${suffixe}`, allowedExperienceTypes: [], customFieldKeys: [] },
  })
  expect(type.ok()).toBe(true)
  const { id: entityTypeId } = (await type.json()) as { id: string }
  expect((await page.request.post('/api/wishlist', { headers: entetes, data: { entityTypeId, title: `Envie ${suffixe}` } })).ok()).toBe(true)

  const lui = await nouveauCompte(browser, pseudo)

  // --- He finds the suite's account by its pseudo, from the search, and asks from its page
  await lui.page.getByRole('button', { name: 'Chercher ou ajouter' }).click()
  await lui.page.getByRole('combobox', { name: 'Chercher ou ajouter' }).fill(COMPTE.pseudo)
  await lui.page.getByRole('combobox', { name: 'Chercher ou ajouter' }).press('Enter')
  await lui.page.getByRole('region', { name: 'Membres' }).getByRole('link', { name: COMPTE.pseudo }).click()
  await expect(lui.page).toHaveURL(new RegExp(`/u/${COMPTE.pseudo}$`))
  await lui.page.getByRole('button', { name: 'Ajouter en ami' }).click()
  await expect(lui.page.getByRole('button', { name: 'Annuler la demande' })).toBeVisible()

  // --- The request waits on the home page of the suite's account
  await page.goto('/')
  const demandes = page.getByRole('region', { name: 'Demandes d’amis' })
  await expect(demandes.getByRole('link', { name: new RegExp(pseudo) })).toBeVisible()
  await demandes.getByRole('button', { name: 'Accepter' }).click()
  await expect(page.getByRole('region', { name: 'Demandes d’amis' })).toHaveCount(0)

  // --- Each now shows on the other's profile
  await page.goto('/profile')
  await expect(page.getByRole('region', { name: 'Amis', exact: true }).getByRole('link', { name: new RegExp(pseudo) })).toBeVisible()
  await lui.page.goto(`/u/${COMPTE.pseudo}`)
  await expect(lui.page.getByRole('button', { name: 'Retirer de mes amis' })).toBeVisible()

  // --- What he adds shows on the wall of the suite's account once he opens his activity, not before
  const sesEntetes = { 'X-XSRF-TOKEN': await jetonCsrf(lui.page) }
  const work = `Mur ${suffixe}`
  expect((await lui.page.request.post('/api/entities/quick-add', { headers: sesEntetes, data: { entityTypeId, title: work, condition: 'NEW' } })).ok()).toBe(true)
  const tuile = page.getByRole('link', { name: new RegExp(`^${work}, ajouté par ${pseudo}`) })
  const wallIsRead = () => page.waitForResponse((r) => r.url().endsWith('/api/friends/activity') && r.ok())
  let read = wallIsRead()
  await page.goto('/')
  await read
  await expect(page.getByRole('link', { name: 'Mon activité : juste moi' })).toBeVisible()
  await expect(tuile).toHaveCount(0)
  await lui.page.goto('/settings')
  await lui.page.getByRole('radiogroup', { name: 'Ajouts et notes' }).getByText('Mes amis').click()
  await expect(lui.page.getByRole('radio', { name: 'Mes amis' })).toBeChecked()
  read = wallIsRead()
  await page.reload()
  await read
  await expect(tuile).toBeVisible()

  // --- He removes the link: gone on both sides
  await lui.page.goto(`/u/${COMPTE.pseudo}`)
  await lui.page.getByRole('button', { name: 'Retirer de mes amis' }).click()
  await expect(lui.page.getByRole('button', { name: 'Ajouter en ami' })).toBeVisible()
  await page.goto('/profile')
  await expect(page.getByRole('region', { name: 'Amis', exact: true })).toHaveCount(0)

  // --- He asks again, then his account is deleted: the request goes with it
  await lui.page.getByRole('button', { name: 'Ajouter en ami' }).click()
  await expect(lui.page.getByRole('button', { name: 'Annuler la demande' })).toBeVisible()
  await lui.contexte.close()
  await page.goto('/')
  await expect(page.getByRole('region', { name: 'Demandes d’amis' })).toBeVisible()
  await page.goto('/administration/comptes')
  await page.getByRole('listitem').filter({ hasText: pseudo }).getByRole('button', { name: 'Supprimer' }).click()
  await page.getByRole('button', { name: 'Confirmer la suppression' }).click()
  await expect(page.getByText(pseudo, { exact: true })).toHaveCount(0)
  await page.goto('/')
  await expect(page.getByRole('region', { name: 'Demandes d’amis' })).toHaveCount(0)
})
