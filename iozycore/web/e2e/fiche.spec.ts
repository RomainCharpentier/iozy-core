import { expect, test } from '@playwright/test'
import { jetonCsrf, serieAvecEdition } from './amorcage'

/**
 * <b>"X / Y", and the gesture that makes it move.</b>
 *
 * <p>Two of the ten structuring journeys, and the most frequent of all:
 * reading where a series stands, and ticking the volume we just bought. What
 * is checked here and nowhere else is the <b>complete chain</b> - the grid
 * draws a missing volume, a click adds it, the server writes, the count
 * follows. Each of these links has its unit test; their sequence had none.
 *
 * <p>Since lot 213 the page reads the work from the works read model
 * (GET /works/{id}): the count in very large figures, and a grid where a click
 * chooses a volume; the row above the grid acts on it.
 *
 * <p>The starting state is set by the API (see `amorcage.ts`): a manga cannot
 * be added by hand without a metadata provider, and it is precisely on a
 * manga that "X / Y" exists.
 */

test('read the progress of an edition, then tick a missing volume', async ({ page }) => {
  const titre = `Vagabond ${Date.now()}`
  const { entityId } = await serieAvecEdition(page, {
    titre,
    edition: 'Standard',
    totalVolumes: 6,
    tomePossede: 1,
  })

  await page.goto(`/entity/${entityId}`)
  await expect(page.getByRole('heading', { name: titre })).toBeVisible()

  // --- The count, and what is missing: the total comes from the edition, never guessed.
  await expect(page.getByText('1 sur 6', { exact: true })).toBeVisible()
  // Read aloud in words, not "1 slash 6".
  await expect(page.getByText('1 possédé sur 6')).toBeAttached()
  await expect(page.getByText('Il t’en manque 5')).toBeVisible()

  // --- The grid: a click chooses a volume, the row above it acts.
  await expect(page.getByRole('button', { name: 'Tome 1', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Tome 2, manquant' }).click()
  await page.getByRole('button', { name: 'J’ai le 2' }).click()

  // The count followed - this is the link that breaks silently when a cache
  // invalidation is missing: the volume changes state, the counter does not.
  await expect(page.getByRole('button', { name: 'Tome 2', exact: true })).toBeVisible()
  await expect(page.getByText('2 sur 6', { exact: true })).toBeVisible()
  await expect(page.getByText('Il t’en manque 4')).toBeVisible()

  // --- Removing takes two clicks, in place, and no dialog.
  await page.getByRole('button', { name: 'Tome 2', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: 'Retirer', exact: true }).click()
  await page.getByRole('button', { name: 'Confirmer le retrait' }).click()
  await expect(page.getByRole('button', { name: 'Tome 2, manquant' })).toBeVisible()
  await expect(page.getByText('1 sur 6', { exact: true })).toBeVisible()
  // --- "Annuler" puts the same copy back
  await page.getByRole('button', { name: 'Annuler' }).click()
  await expect(page.getByRole('button', { name: 'Tome 2', exact: true })).toBeVisible()
  await expect(page.getByText('2 sur 6', { exact: true })).toBeVisible()

  // --- And Ma collection knows it too, without a manual reload
  await page.goto('/collection')
  await expect(page.getByRole('button', { name: new RegExp(`${titre}.*2/6 tomes`) })).toBeVisible()
})

test('a paused series keeps its gaps drawn, no longer counts them, and asks on an add', async ({ page }) => {
  const titre = `Berserk ${Date.now()}`
  const { entityId } = await serieAvecEdition(page, {
    titre,
    edition: 'Prestige',
    totalVolumes: 4,
    tomePossede: 1,
  })

  await page.goto(`/entity/${entityId}`)
  await expect(page.getByText('Il t’en manque 3')).toBeVisible()

  await page.getByRole('button', { name: 'Notes, tags et outils' }).click()
  await page.getByRole('button', { name: 'Mettre en pause' }).click()
  await expect(page.getByRole('button', { name: 'Je la complète' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByText('en pause', { exact: true })).toBeVisible()
  await expect(page.getByText('Il t’en manque 3')).toBeVisible()
  // Still drawn, still a click away.
  await expect(page.getByRole('button', { name: 'Tome 2, manquant' })).toBeVisible()

  // The status is the collector's word, kept by the server.
  await page.reload()
  await expect(page.getByText('en pause', { exact: true })).toBeVisible()

  // A volume added to a series left as it is: the message asks, it does not decide (A-19.5).
  await page.getByRole('button', { name: 'Tome 2, manquant' }).click()
  await page.getByRole('button', { name: 'J’ai le 2' }).click()
  await expect(page.getByText(`Tome 2 ajouté. Tu complètes ${titre} ?`)).toBeVisible()
  await expect(page.getByText('en pause', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Oui, je la complète' }).click()
  await expect(page.getByText('en pause', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Il t’en manque 2')).toBeVisible()
})

/**
 * "Je l'ai" on a whole game keeps its console: the only one the source lists,
 * or the one picked in place when it lists several. Without it, every game
 * waited under "Console à préciser".
 */
test('own a whole game on its console', async ({ page }) => {
  await page.goto('/')
  const types = (await (await page.request.get('/api/entity-types')).json()) as { id: string; code: string }[]
  const jeuVideo = types.find((type) => type.code === 'VIDEO_GAME')
  expect(jeuVideo).toBeDefined()

  async function jeuNonPossede(titre: string, platforms: string): Promise<string> {
    const csrf = { 'X-XSRF-TOKEN': await jetonCsrf(page) }
    const ajout = await page.request.post('/api/entities/quick-add', {
      headers: csrf,
      data: { entityTypeId: jeuVideo?.id, title: titre, condition: 'NEW', attributes: { platforms } },
    })
    expect(ajout.ok()).toBe(true)
    const { entityId } = (await ajout.json()) as { entityId: string }
    const copies = (await (await page.request.get(`/api/ownerships?entityId=${entityId}`)).json()) as { id: string }[]
    for (const copie of copies) {
      expect((await page.request.delete(`/api/ownerships/${copie.id}`, { headers: csrf })).ok()).toBe(true)
    }
    return entityId
  }

  async function consoleDe(entityId: string) {
    const copies = (await (await page.request.get(`/api/ownerships?entityId=${entityId}`)).json()) as {
      platform: string | null
      status: string
    }[]
    return copies.find((copie) => copie.status === 'OWNED')?.platform
  }

  // --- One console: it is that one, no question.
  const seul = `Jeu seul ${Date.now()}`
  const idSeul = await jeuNonPossede(seul, 'Console A')
  await page.goto(`/entity/${idSeul}`)
  await page.getByRole('button', { name: 'Je l’ai', exact: true }).click()
  await expect.poll(() => consoleDe(idSeul)).toBe('Console A')

  // --- Several: the page asks which one, in place, before adding.
  const double = `Jeu double ${Date.now()}`
  const idDouble = await jeuNonPossede(double, 'Console A, Console B')
  await page.goto(`/entity/${idDouble}`)
  await page.getByRole('button', { name: 'Je l’ai', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('radio', { name: 'Console B' }).click()
  await page.getByRole('button', { name: "Je l'ai", exact: true }).click()
  await expect.poll(() => consoleDe(idDouble)).toBe('Console B')
})
