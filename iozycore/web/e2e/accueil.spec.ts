import { expect, test, type Browser } from '@playwright/test'
import { serieAvecEdition } from './amorcage'
import { CODE_INVITATION } from './compte'

/**
 * The home page, "la scène" (lot 258), on an account of its own.
 *
 * <p>The account of the suite is shared by every journey: its home is
 * whatever the other files added before this one. A new account is the only
 * place where the home is surely empty, then surely filled by what this test
 * adds. It is deleted at the end, by the administrator, as in
 * import.spec.ts - which counts on being the only account to delete.
 *
 * <p>The stack has no model key: no idea comes. What is checked is the
 * journey of a series to complete: it arrives, the scene shows it with its
 * volumes and the place of the next, and "J'ai le tome 4" fills that place.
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

test('a new home is empty, then shows a series that arrived until it is complete', async ({ page, browser }) => {
  const titre = `Scène ${Date.now()}`
  const compte = await creerLeCompte(browser)
  try {
    const accueil = compte.page

    // --- A new account: one big place, and where to start
    await expect(accueil.getByRole('heading', { name: /Ta première jaquette/ })).toBeVisible()
    await expect(accueil.getByRole('link', { name: 'Chercher un titre' })).toBeVisible()

    // --- Three volumes out of four: the fourth is missing
    await serieAvecEdition(accueil, { titre, edition: 'Standard', totalVolumes: 4, tomesPossedes: [1, 2, 3], administrateur: page })
    await accueil.goto('/')

    // The scene: the series that just arrived, what is at home, the place of the next.
    const scene = accueil.getByRole('region', { name: `À la une : ${titre}` })
    await expect(scene.getByRole('heading', { name: titre })).toBeVisible()
    await expect(scene.getByText('Arrivé aujourd’hui')).toBeVisible()
    await expect(scene.getByRole('list', { name: 'Chez toi : 3 sur 4' })).toBeVisible()
    await expect(scene.getByRole('listitem', { name: 'Le prochain : 4' })).toBeVisible()
    // It is new, and it is in the collection.
    await expect(accueil.getByRole('region', { name: 'Nouveau' }).getByRole('link', { name: new RegExp(titre) })).toBeVisible()

    // --- Its one gesture: the next volume
    await scene.getByRole('button', { name: 'J’ai le tome 4' }).click()
    await expect(accueil.getByText(`${titre}, tome 4 : dans ta collection`)).toBeVisible()
    await expect(scene.getByRole('list', { name: 'Chez toi : 4 sur 4' })).toBeVisible()
    await expect(scene.getByRole('button', { name: 'J’ai le tome 4' })).toHaveCount(0)

    // "Ouvrir la fiche" opens the work.
    await scene.getByRole('link', { name: 'Ouvrir la fiche' }).click()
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
