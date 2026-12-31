import { expect, type Browser } from '@playwright/test'

/**
 * The account in whose name the journeys are played, and where its session is stored.
 *
 * <p>A separate module, and not a constant exported by
 * {@code compte.setup.ts}: Playwright refuses that a test file imports
 * another one, and it is right - two files that import each other start each
 * other, and the order becomes an accident.
 */
export const COMPTE = {
  email: 'e2e@iozycore.test',
  motDePasse: 'un-mot-de-passe-e2e',
  // A username, so no space and no at sign (see AppUser on the server side): "Compte E2E" would be refused.
  pseudo: 'compte-e2e',
}

/** Stored on the disk, replayed by each journey (see playwright.config.ts). */
export const FICHIER_DE_SESSION = 'e2e/.auth/session.json'

/**
 * The invitation code of the throwaway stack (see backend/docker-compose.e2e.yml).
 *
 * <p>The first account does not need one; every FOLLOWING account requires it,
 * and this is what allows a journey to create a second one - the import of a
 * backup is checked on an account that can be deleted, which the administrator
 * of the suite cannot do to itself. A wrong code is still refused (see
 * porte.spec.ts): the door is not open, it has a key, and the key is known to
 * the suite.
 */
export const CODE_INVITATION = 'code-e2e'

/** A new account in its own browser context, on its empty home page. */
export async function nouveauCompte(browser: Browser, pseudo: string) {
  const contexte = await browser.newContext({ storageState: { cookies: [], origins: [] } })
  const page = await contexte.newPage()
  await page.goto('/')
  await page.getByRole('button', { name: 'Créer un compte avec une invitation' }).click()
  await page.getByLabel('Adresse e-mail').fill(`${pseudo}@iozycore.test`)
  await page.getByLabel('Mot de passe').fill('un-mot-de-passe-amis')
  await page.getByLabel('Pseudo').fill(pseudo)
  await page.getByLabel('Code d’invitation').fill(CODE_INVITATION)
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  await page.getByRole('button', { name: 'Passer', exact: true }).click()
  await expect(page.getByRole('heading', { name: /Qu’est-ce que tu as/ })).toBeVisible()
  return { contexte, page }
}
