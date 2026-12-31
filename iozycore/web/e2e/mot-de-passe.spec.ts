import { expect, test } from '@playwright/test'
import { CODE_INVITATION } from './compte'

/**
 * A password changes from the settings and closes the other devices; a
 * forgotten one is replaced with a link from the administrator, once.
 */
test('change a password, then forget it and come back with a link', async ({ page, browser }) => {
  const pseudo = `oubli${String(Date.now()).slice(-6)}`
  const device = async () => (await browser.newContext({ storageState: { cookies: [], origins: [] } })).newPage()
  const home = (p: typeof page) => p.getByRole('heading', { name: /Qu’est-ce que tu as/ })
  const signIn = async (p: typeof page, password: string) => {
    await p.goto('/')
    await p.getByLabel('Adresse e-mail').fill(`${pseudo}@iozycore.test`)
    await p.getByLabel('Mot de passe').fill(password)
    await p.getByRole('button', { name: 'Se connecter' }).click()
  }

  const computer = await device()
  await computer.goto('/')
  await computer.getByRole('button', { name: 'Créer un compte avec une invitation' }).click()
  await computer.getByLabel('Adresse e-mail').fill(`${pseudo}@iozycore.test`)
  await computer.getByLabel('Mot de passe').fill('un-premier-mot')
  await computer.getByLabel('Pseudo').fill(pseudo)
  await computer.getByLabel('Code d’invitation').fill(CODE_INVITATION)
  await computer.getByRole('button', { name: 'Créer mon compte' }).click()
  await computer.getByRole('button', { name: 'Passer', exact: true }).click()
  await expect(home(computer)).toBeVisible()
  const phone = await device()
  await signIn(phone, 'un-premier-mot')
  await expect(home(phone)).toBeVisible()

  // --- Changed on the computer: it stays signed in, the phone does not
  await computer.goto('/settings')
  await computer.getByRole('button', { name: 'Changer le mot de passe' }).click()
  await computer.getByLabel('Mot de passe actuel').fill('un-premier-mot')
  await computer.getByLabel('Nouveau mot de passe').fill('un-second-mot')
  await computer.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(computer.getByText(/tes autres appareils sont déconnectés/)).toBeVisible()
  await computer.goto('/')
  await expect(home(computer)).toBeVisible()
  await phone.reload()
  await expect(phone.getByRole('heading', { name: 'Se connecter' })).toBeVisible()

  // --- Forgotten: the administrator makes a link, the phone opens it
  await page.goto('/administration/comptes')
  const row = page.getByRole('listitem').filter({ hasText: `${pseudo}@iozycore.test` })
  await row.getByRole('button', { name: 'Mot de passe oublié' }).click()
  const link = (await row.getByText(/reset-password#/).textContent()) ?? ''
  await phone.goto(link)
  await phone.getByLabel('Mot de passe').fill('un-dernier-mot')
  await phone.getByRole('button', { name: 'Enregistrer et se connecter' }).click()
  await expect(home(phone)).toBeVisible()
  expect(phone.url()).not.toContain('reset-password')
  await computer.reload()
  await expect(computer.getByRole('heading', { name: 'Se connecter' })).toBeVisible()

  // --- Used: it opens nothing more
  await computer.goto(link)
  await computer.getByLabel('Mot de passe').fill('un-autre-mot')
  await computer.getByRole('button', { name: 'Enregistrer et se connecter' }).click()
  await expect(computer.getByText(/Ce lien n'est plus valable/)).toBeVisible()

  // Nothing stays on the stack after the journey.
  await row.getByRole('button', { name: 'Supprimer' }).click()
  await row.getByRole('button', { name: 'Confirmer la suppression' }).click()
  await expect(row).toHaveCount(0)
})
