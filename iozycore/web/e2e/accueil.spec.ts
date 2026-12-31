import { expect, test, type Browser } from '@playwright/test'
import { serieAvecEdition } from './amorcage'
import { CODE_INVITATION } from './compte'

/**
 * The home page (lot 506), on an account of its own.
 *
 * <p>The account of the suite is shared by every journey: its home is
 * whatever the other files added before this one. A new account is the only
 * place where the home is surely empty, then surely filled by what this test
 * adds. It is deleted at the end, by the administrator, as in
 * import.spec.ts - which counts on being the only account to delete.
 *
 * <p>The stack has no model key and no source: no idea comes. What is checked
 * is the way from the question of the first works to the full page, and that
 * the page says why it has no idea.
 */
const COMPTE_ACCUEIL = {
  email: 'accueil-e2e@iozycore.test',
  motDePasse: 'un-mot-de-passe-accueil',
  pseudo: 'accueil-e2e',
}

async function creerLeCompte(browser: Browser) {
  const contexte = await browser.newContext({ storageState: { cookies: [], origins: [] } })
  const page = await contexte.newPage()
  await page.goto('/')
  await page.getByRole('button', { name: 'Créer un compte avec une invitation' }).click()
  await page.getByLabel('Adresse e-mail').fill(COMPTE_ACCUEIL.email)
  await page.getByLabel('Mot de passe').fill(COMPTE_ACCUEIL.motDePasse)
  await page.getByLabel('Pseudo').fill(COMPTE_ACCUEIL.pseudo)
  await page.getByLabel('Code d’invitation').fill(CODE_INVITATION)
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  return { contexte, page }
}

test('a new home asks what one has, then shows the collection from the third work', async ({ page, browser }) => {
  const titre = `Scène ${Date.now()}`
  const compte = await creerLeCompte(browser)
  try {
    const accueil = compte.page

    // --- What one collects first, then the covers to sort
    await expect(accueil.getByRole('heading', { name: 'Qu’est-ce que tu collectionnes ?' })).toBeVisible()
    await accueil.getByRole('list', { name: 'Collections' }).getByRole('button', { name: 'Manga', exact: true }).click()
    await accueil.getByRole('button', { name: 'Continuer' }).click()
    await expect(accueil.getByRole('heading', { name: 'One Piece', exact: true })).toBeVisible()
    await expect(accueil.getByRole('navigation', { name: 'Navigation principale' })).toBeHidden()
    await accueil.keyboard.press('ArrowLeft')
    await expect(accueil.getByRole('heading', { name: 'Naruto', exact: true })).toBeVisible()
    await expect.poll(async () => (await accueil.request.get('/api/home/dismissed-ideas')).json()).toEqual(['One Piece'])
    await accueil.getByRole('button', { name: 'Revenir en arrière' }).click()
    await expect.poll(async () => (await accueil.request.get('/api/home/dismissed-ideas')).json()).toEqual([])

    // --- Left in the middle: the home page goes on with the sort, until "Terminer"
    await accueil.goto('/')
    await expect(accueil.getByRole('heading', { name: 'One Piece', exact: true })).toBeVisible()
    await accueil.getByRole('button', { name: 'Terminer' }).click()

    // --- A new account: one question, and three ways to answer
    await expect(accueil.getByRole('heading', { name: 'Qu’est-ce que tu as chez toi ?' })).toBeVisible()
    await expect(accueil.getByLabel('Chercher ce que tu as')).toBeVisible()
    await expect(accueil.getByRole('link', { name: 'Scanner' })).toBeVisible()
    await expect(accueil.getByRole('link', { name: 'Photographier' })).toBeVisible()

    // --- One work: the same question goes on
    await serieAvecEdition(accueil, { titre, edition: 'Standard', totalVolumes: 4, tomesPossedes: [1, 2, 3], administrateur: page })
    await accueil.goto('/')
    await expect(accueil.getByRole('heading', { name: 'Et quoi d’autre ?' })).toBeVisible()
    await expect(accueil.getByRole('list', { name: 'Déjà ajoutés' }).getByRole('link', { name: titre })).toBeVisible()

    // --- Three works: the full page
    for (const n of [2, 3]) await serieAvecEdition(accueil, { titre: `${titre} ${n}`, edition: 'Standard', totalVolumes: 1, tomesPossedes: [1], administrateur: page })
    await accueil.goto('/')
    const collection = accueil.getByRole('region', { name: 'Ta collection' })
    await expect(collection.getByRole('link', { name: `${titre} 2` })).toBeVisible()
    await expect(accueil.getByText(/^Idées · /)).toBeVisible()
    await collection.getByRole('link', { name: /3 sur 4/ }).click()
    await expect(accueil).toHaveURL(/\/entity\/[0-9a-f-]{36}$/)
    await expect(accueil.getByRole('heading', { name: titre })).toBeVisible()
  } finally {
    await compte.contexte.close()
    // --- Leave the instance as it was: one account to delete for import.spec.ts
    await page.goto('/administration/comptes')
    await page.getByRole('button', { name: 'Supprimer' }).click()
    await expect(page.getByText(`Supprimer définitivement le compte « ${COMPTE_ACCUEIL.pseudo} »`)).toBeVisible()
    await page.getByRole('button', { name: 'Confirmer la suppression' }).click()
    await expect(page.getByText(COMPTE_ACCUEIL.pseudo, { exact: true })).toHaveCount(0)
  }
})
