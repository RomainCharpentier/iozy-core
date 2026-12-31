import { expect, test } from '@playwright/test'
import { CODE_INVITATION } from './compte'

/** A 1x1 PNG: the server crops it to a square JPEG. */
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)

/**
 * Profil is the public page (2026-12-11): a photo sent from Réglages (since
 * 2026-12-12) shows at once in the avatar of the top bar and on the profile,
 * still after a reload, and goes away again. The pseudo, chosen at sign-up,
 * cannot change.
 *
 * <p>An account created for the occasion: the photo of the suite's account
 * would show in every other journey.
 */
test('send a photo, and the avatar shows it; the pseudo stays', async ({ browser }) => {
  const pseudo = `photo-test${String(Date.now()).slice(-6)}`

  const contexte = await browser.newContext({ storageState: { cookies: [], origins: [] } })
  const page = await contexte.newPage()
  await page.goto('/')
  await page.getByRole('button', { name: 'Créer un compte avec une invitation' }).click()
  await page.getByLabel('Adresse e-mail').fill(`${pseudo}@iozycore.test`)
  await page.getByLabel('Mot de passe').fill('un-mot-de-passe-profil')
  await page.getByLabel('Pseudo').fill(pseudo)
  await page.getByLabel('Code d’invitation').fill(CODE_INVITATION)
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  await page.getByRole('button', { name: 'Passer', exact: true }).click()
  await expect(page.getByRole('heading', { name: /Qu’est-ce que tu as/ })).toBeVisible()

  // By the avatar, as a person would.
  const avatar = page.getByRole('link', { name: `Mon profil — ${pseudo}` }).first()
  await avatar.click()
  await expect(page.getByRole('heading', { level: 1, name: pseudo })).toBeVisible()
  await expect(avatar).toHaveText('PT')

  await page.goto('/settings')
  await page.locator('input[type=file]').setInputFiles({ name: 'moi.png', mimeType: 'image/png', buffer: PNG })
  await expect(page.getByRole('button', { name: 'Changer la photo' })).toBeVisible()
  await expect(avatar.locator('img')).toBeVisible()

  // Saved on the account, not only in the page.
  await page.reload()
  await expect(page.getByRole('link', { name: `Mon profil — ${pseudo}` }).first().locator('img')).toBeVisible()

  await page.goto('/profile')
  await expect(page.getByRole('heading', { level: 1, name: pseudo }).locator('xpath=..').locator('img')).toBeVisible()

  await page.goto('/settings')
  await page.getByRole('button', { name: 'Retirer la photo' }).click()
  await expect(page.getByRole('link', { name: `Mon profil — ${pseudo}` }).first()).toHaveText('PT')

  // Réglages reads the pseudo and offers no way to change it.
  const ligneCompte = page.getByRole('heading', { name: 'Compte', exact: true }).locator('xpath=..')
  await expect(ligneCompte.getByText(pseudo, { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /pseudo/i })).toHaveCount(0)

  await contexte.close()
})
