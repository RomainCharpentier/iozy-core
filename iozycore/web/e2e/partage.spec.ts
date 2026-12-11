import { expect, test } from '@playwright/test'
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
  await page.getByLabel('Label').fill(univers)
  await page.getByRole('button', { name: 'Créer', exact: true }).click()
  await expect(page).toHaveURL(/\/types$/)

  await page.goto('/add')
  await page.getByRole('button', { name: univers }).click()
  await page.getByLabel(/Titre|Un titre/).fill(oeuvre)
  await page.getByRole('button', { name: `Ajouter « ${oeuvre} »` }).click()
  await page.getByRole('button', { name: 'Ajouter à ma collection' }).click()
  await expect(page.getByRole('heading', { name: oeuvre })).toBeVisible()
  // The star puts it first on the page.
  await page.getByRole('button', { name: 'Mettre en favori' }).click()
  await expect(page.getByRole('button', { name: 'Retirer des favoris' })).toBeVisible()

  // --- Réglages shows the address, open by default
  await page.goto('/settings')
  await expect(page.getByRole('radio', { name: 'Ouverte' })).toBeChecked()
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

  // --- "Fermée" closes it at once
  await page.getByRole('radiogroup', { name: 'Page publique' }).getByText('Fermée', { exact: true }).click()
  await expect(page.getByRole('radio', { name: 'Fermée' })).toBeChecked()
  await pageVisiteur.reload()
  await expect(pageVisiteur.getByText("Cette page n'existe pas ou n'est pas publique.")).toBeVisible()
  await expect(pageVisiteur.getByText(oeuvre)).toHaveCount(0)

  // --- An old secret link says it no longer works
  await pageVisiteur.goto('/public/share/ancien-lien')
  await expect(pageVisiteur.getByText("Ce lien n'existe plus.")).toBeVisible()

  // Back as it was.
  await page.getByRole('radiogroup', { name: 'Page publique' }).getByText('Ouverte', { exact: true }).click()
  await expect(page.getByRole('radio', { name: 'Ouverte' })).toBeChecked()
  await visiteur.close()
})
