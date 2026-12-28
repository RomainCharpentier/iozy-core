import { expect, test } from '@playwright/test'
import { COMPTE, nouveauCompte } from './compte'
import { jetonCsrf } from './amorcage'

/**
 * Friends (2026-12-12): one asks from the other's page, the other answers from
 * the home page, and only then does each show on the other's profile. A new
 * account asks the suite's account, so nothing stays on it after the journey.
 */
test('ask from a page, accept from the home page, and both profiles list each other', async ({ page, browser }) => {
  // Two accounts, one long story: it takes about 28 s, too close to the common limit of 30.
  test.slow()
  const suffixe = Date.now()
  const pseudo = `ami${String(suffixe).slice(-6)}`
  // An empty page answers "n'existe pas": one work is enough to open it.
  await page.goto('/')
  const entetes = { 'X-XSRF-TOKEN': await jetonCsrf(page) }
  const type = await page.request.post('/api/entity-types', {
    headers: entetes,
    data: { code: `VOEUX_${suffixe}`, label: `Vœux ${suffixe}`, allowedExperienceTypes: ['READ'], customFieldKeys: [] },
  })
  expect(type.ok()).toBe(true)
  const { id: entityTypeId } = (await type.json()) as { id: string }
  expect((await page.request.post('/api/entities/quick-add', { headers: entetes, data: { entityTypeId, title: `Chez moi ${suffixe}`, condition: 'NEW' } })).ok()).toBe(true)

  const lui = await nouveauCompte(browser, pseudo)
  // His too, or his friends would not list a page that does not open.
  const sesEntetes = { 'X-XSRF-TOKEN': await jetonCsrf(lui.page) }
  expect((await lui.page.request.post('/api/entities/quick-add', { headers: sesEntetes, data: { entityTypeId, title: `Chez lui ${suffixe}`, condition: 'NEW' } })).ok()).toBe(true)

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

  // --- He gives a wish of the suite's account, which is not told
  expect((await page.request.post('/api/wishlist', { headers: entetes, data: { entityTypeId, title: `Cadeau ${suffixe}` } })).ok()).toBe(true)
  await lui.page.reload()
  await lui.page.getByRole('button', { name: /^\d+ Envies$/ }).click()
  const given = lui.page.getByRole('listitem').filter({ hasText: `Cadeau ${suffixe}` }).getByRole('button', { name: 'Je l’offre' })
  await given.click()
  await expect(given).toHaveAttribute('aria-pressed', 'true')
  await page.goto('/profile')
  await page.getByRole('button', { name: /^\d+ Envies$/ }).click()
  await expect(page.getByText(`Cadeau ${suffixe}`).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Je l’offre' })).toHaveCount(0)

  // --- What he adds shows on the wall of the suite's account once he opens his activity, not before
  const work = `Mur ${suffixe}`
  const added = await lui.page.request.post('/api/entities/quick-add', { headers: sesEntetes, data: { entityTypeId, title: work, condition: 'NEW' } })
  expect(added.ok()).toBe(true)
  const tuile = page.getByRole('link', { name: new RegExp(`^${pseudo} a ajouté .*${work}`) })
  const wallIsRead = () => page.waitForResponse((r) => r.url().endsWith('/api/friends/activity') && r.ok())
  let read = wallIsRead()
  await page.goto('/')
  await read
  await expect(tuile).toHaveCount(0)
  await lui.page.goto('/settings')
  await lui.page.getByRole('radiogroup', { name: 'Ajouts et notes' }).getByText('Mes amis').click()
  await expect(lui.page.getByRole('radio', { name: 'Mes amis' })).toBeChecked()
  read = wallIsRead()
  await page.reload()
  await read
  await expect(tuile).toBeVisible()

  // --- He comments the work: closed until he opens that comment, then read on the page of the work
  await tuile.click()
  await expect(page.getByRole('heading', { name: work, level: 1 })).toBeVisible()
  const workPath = new URL(page.url()).pathname
  const comments = page.getByRole('region', { name: 'Notes et commentaires' })
  await lui.page.goto(workPath)
  await lui.page.getByRole('button', { name: 'Noter', exact: true }).click()
  await lui.page.getByPlaceholder('Commentaire (optionnel)').fill('Une merveille')
  await lui.page.getByRole('button', { name: 'Enregistrer' }).click()
  const hisNotes = lui.page.getByRole('region', { name: 'Notes et commentaires' })
  await expect(hisNotes.getByText('Une merveille')).toBeVisible()
  const commentsAreRead = page.waitForResponse((r) => r.url().includes('/api/friends/comments') && r.ok())
  await page.reload()
  await commentsAreRead
  await expect(comments).toHaveCount(0)
  await lui.page.getByRole('button', { name: 'Notes, tags et outils' }).click()
  await lui.page.getByRole('button', { name: /^Noter une lecture/ }).click()
  await lui.page.getByRole('button', { name: /^Actions sur l'expérience/ }).click()
  await lui.page.getByRole('button', { name: 'Modifier la note et le commentaire' }).click()
  await lui.page.getByRole('checkbox', { name: 'Montrer le commentaire à mes amis' }).check()
  await lui.page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(hisNotes.getByRole('img', { name: 'Visible par mes amis' })).toBeVisible()
  await page.reload()
  await expect(comments.getByText('Une merveille')).toBeVisible()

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
