import { expect, test, type Page } from '@playwright/test'
import { COMPTE } from './compte'

/**
 * <b>The page at my pseudo: public by default, closed in one choice.</b>
 *
 * <p>The only surface a third party sees. What the HTTP contract tests cannot
 * say, and what is checked here: that the address shown on Profil is the one
 * that works, that it opens <b>without any session</b> (a new browser
 * context, no inherited cookie), that it shows the collection, and that
 * "Fermée" closes it at once.
 *
 * <p>The "Partager" screen and its secret links left on 2026-12-11: an old
 * link says it no longer works.
 */
test('the page at my pseudo shows my collection, and closes from Profil', async ({ page, browser }) => {
  const univers = `Vinyle ${Date.now()}`
  const oeuvre = `Random Access Memories ${Date.now()}`

  // --- A collection to show
  await page.goto('/types/new')
  await page.getByLabel('Nom').fill(univers)
  await page.getByRole('button', { name: 'Créer', exact: true }).click()
  await expect(page).toHaveURL(/\/types$/)

  await page.goto('/add')
  await page.getByRole('button', { name: univers }).click()
  await page.getByLabel(/Titre|Un titre/).fill(oeuvre)
  await page.getByRole('button', { name: `Ajouter « ${oeuvre} »` }).click()
  await page.getByRole('button', { name: 'Ajouter à ma collection' }).click()
  await expect(page.getByRole('heading', { name: oeuvre })).toBeVisible()
  // The star puts it first on the page.
  await page.getByRole('button', { name: 'Notes, tags et outils' }).click()
  await page.getByRole('button', { name: 'Mettre en favori' }).click()
  await expect(page.getByRole('button', { name: 'Retirer des favoris' })).toBeVisible()

  // --- Réglages shows the address, open by default
  await page.goto('/settings')
  await expect(page.getByRole('radio', { name: 'Public' })).toBeChecked()
  const adresse = await page.getByRole('link', { name: new RegExp(`/u/${COMPTE.pseudo}$`) }).getAttribute('href')
  expect(adresse).toMatch(new RegExp(`/u/${COMPTE.pseudo}$`))

  // --- A visitor WITHOUT a session opens it
  const visiteur = await browser.newContext({ storageState: { cookies: [], origins: [] } })
  const pageVisiteur = await visiteur.newPage()
  await pageVisiteur.goto(adresse!)
  await expect(pageVisiteur.getByRole('heading', { level: 1, name: COMPTE.pseudo })).toBeVisible()
  await expect(pageVisiteur.getByRole('heading', { name: 'Favoris' })).toBeVisible()
  // Several occurrences: the title and the fallback in place of the missing cover.
  await expect(pageVisiteur.getByText(oeuvre).first()).toBeVisible()
  // What a visitor must never see: the owner's private navigation.
  await expect(pageVisiteur.getByRole('navigation', { name: 'Navigation principale' })).toHaveCount(0)
  // Without an account there is no page of the work to open: the covers stay still.
  await expect(pageVisiteur.getByRole('link', { name: /ouvrir la fiche/ })).toHaveCount(0)
  // A category shows its works in place, at the same address; a small one is among "Autres catégories".
  const menu = pageVisiteur.getByRole('group', { name: 'Parties du profil' })
  await openCategory(pageVisiteur, univers)
  await expect(pageVisiteur.getByRole('region', { name: univers }).getByText(oeuvre).first()).toBeVisible()
  await expect(pageVisiteur).toHaveURL(new RegExp(`/u/${COMPTE.pseudo}$`))
  await menu.getByRole('button', { name: 'Collection' }).click()
  await expect(pageVisiteur.getByRole('region', { name: 'Collection' })).toBeVisible()
  await expect(pageVisiteur.getByRole('button', { name: 'Choisir mes favoris' })).toHaveCount(0)

  // --- The favorites are chosen on the profile, from the covers
  await page.goto('/profile')
  await page.getByRole('button', { name: 'Choisir mes favoris' }).click()
  const choix = page.getByRole('dialog', { name: 'Favoris' })
  await choix.getByRole('searchbox').fill(oeuvre)
  await choix.getByRole('button', { name: oeuvre, pressed: true }).click()
  await choix.getByRole('button', { name: oeuvre, pressed: false }).click()
  await expect(choix.getByRole('button', { name: oeuvre, pressed: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.reload()
  await expect(page.getByRole('region', { name: 'Favoris' }).getByText(oeuvre).first()).toBeVisible()

  // --- Signed in, a cover of the profile opens the page of the work
  await openCategory(page, univers)
  await page.getByRole('region', { name: univers }).getByRole('link', { name: `${oeuvre} : ouvrir la fiche` }).click()
  await expect(page).toHaveURL(/\/entity\/[0-9a-f-]+$/)
  await expect(page.getByRole('heading', { name: oeuvre })).toBeVisible()
  // Back on the profile, the category is still the open one.
  await page.goBack()
  await expect(page.getByRole('region', { name: univers })).toBeVisible()
  await page.goto('/settings')

  // --- "Fermée" closes it at once
  await page.getByRole('radiogroup', { name: 'Mon profil' }).getByText('Privé', { exact: true }).click()
  await expect(page.getByRole('radio', { name: 'Privé' })).toBeChecked()
  await pageVisiteur.reload()
  await expect(pageVisiteur.getByText("Ce profil n'existe pas ou n'est pas public.")).toBeVisible()
  await expect(pageVisiteur.getByText(oeuvre)).toHaveCount(0)

  // --- An old secret link says it no longer works
  await pageVisiteur.goto('/public/share/ancien-lien')
  await expect(pageVisiteur.getByText("Ce lien n'existe plus.")).toBeVisible()

  // Back as it was.
  await page.getByRole('radiogroup', { name: 'Mon profil' }).getByText('Public', { exact: true }).click()
  await expect(page.getByRole('radio', { name: 'Public' })).toBeChecked()
  await visiteur.close()
})

/** By its own figure, or by its line in the index of the others when the account has many. */
async function openCategory(page: Page, name: string) {
  const menu = page.getByRole('group', { name: 'Parties du profil' })
  await expect(menu).toBeVisible()
  const others = menu.getByRole('button', { name: 'Autres catégories' })
  if ((await menu.getByRole('button', { name }).count()) === 0) await others.click()
  await page.getByRole('button', { name }).last().click()
}
