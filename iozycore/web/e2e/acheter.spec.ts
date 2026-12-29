import { expect, test } from '@playwright/test'
import { jetonCsrf, serieAvecEdition } from './amorcage'

/**
 * <b>"À acheter" (lot 216): wish something, see it to buy, then choose it and say "Je l'ai".</b>
 *
 * The starting state goes through the API, with a type created for the
 * occasion: the list is read from the generic works, so a type nobody
 * delivered must reach it like the others. What is checked goes through the
 * screen: the line, the gesture in place, and the copy it creates.
 */
test('a wish is on the list, and "Je l\'ai" moves it to the collection', async ({ page }) => {
  const suffixe = Date.now()
  const titre = `Envie e2e ${suffixe}`
  await page.goto('/')
  const entetes = { 'X-XSRF-TOKEN': await jetonCsrf(page) }

  const type = await page.request.post('/api/entity-types', {
    headers: entetes,
    data: { code: `ACHAT_${suffixe}`, label: `Achats ${suffixe}`, allowedExperienceTypes: [], customFieldKeys: [] },
  })
  expect(type.ok()).toBe(true)
  const { id: entityTypeId } = (await type.json()) as { id: string }

  const envie = await page.request.post('/api/wishlist', { headers: entetes, data: { entityTypeId, title: titre } })
  expect(envie.ok()).toBe(true)
  const { entityId } = (await envie.json()) as { entityId: string }

  // --- The bar leads to the page, and the page lists the wish
  await page.getByRole('navigation').getByRole('link', { name: /^Mes manques/ }).first().click()
  await expect(page).toHaveURL(/\/to-buy$/)
  await expect(page.getByRole('region', { name: 'Pour tout avoir' })).toBeVisible()
  const jeLAi = page.getByRole('button', { name: `Je l’ai : ${titre}` })

  // --- One click: the card leaves at once, and the copy exists
  await jeLAi.click()
  await expect(jeLAi).toHaveCount(0)
  await expect(page.getByText(`${titre} : dans ta collection`)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Annuler' })).toBeVisible()

  // --- No price is asked (owner, 2026-12-10): the copy exists, with no price the providers know
  await expect(page.getByRole('button', { name: 'Ajouter le prix' })).toHaveCount(0)
  await expect
    .poll(async () => {
      const copies = (await (await page.request.get(`/api/ownerships?entityId=${entityId}`)).json()) as { purchasePrice: number | null }[]
      return copies.map((c) => c.purchasePrice)
    })
    .toEqual([null])
  // The wish it closed is gone too: it no longer comes back on reload.
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Mes manques', level: 1 })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Pour tout avoir' })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: `Choisir ${titre}` })).toHaveCount(0)
})

test('the listing analysis opens beside the list, and closes back to it', async ({ page }) => {
  await page.goto('/to-buy')
  await page.getByRole('link', { name: /^Analyser une annonce/ }).click()
  await expect(page).toHaveURL(/\/to-buy\/analyse$/)
  const panneau = page.getByRole('dialog', { name: 'Analyser une annonce' })
  await expect(panneau.getByRole('textbox', { name: 'Série' })).toBeVisible()

  await panneau.getByRole('button', { name: 'Fermer l’analyse' }).click()
  await expect(page).toHaveURL(/\/to-buy$/)
  await expect(page.getByRole('dialog')).toHaveCount(0)

  // The analysis keeps its own address.
  await page.goto('/purchase-analysis')
  await expect(page.getByRole('heading', { name: 'Analyser une annonce' })).toBeVisible()
})

test('a series to continue shows its next volume, all it lacks, and what it costs', async ({ page }) => {
  // Two volumes at 9 € of reference price, with no market reading; the basis
  // is NAMED for a screen reader (lot 223).
  const titre = `Pluto ${Date.now()}`
  await serieAvecEdition(page, { titre, edition: 'Standard', totalVolumes: 8, tomesPossedes: [1, 2, 3, 4, 5, 6], prixNeufAuTome: 9 })

  await page.goto('/to-buy')
  const ligne = page.getByRole('region', { name: /^Bientôt complètes/ }).getByRole('listitem').filter({ hasText: titre })
  await expect(ligne).toContainText('Tome 7')
  await expect(ligne).toContainText(/puis 1 autre · ≈ 18,00\s€ \(théorique\)/)

  // --- The series opens beside the page with all it lacks
  await ligne.getByRole('button', { name: new RegExp(`^${titre}`) }).click()
  const volet = page.getByRole('dialog', { name: `Ce qui manque de ${titre}` })
  await expect(volet).toContainText('6 sur 8, il en manque 2')
  await volet.getByRole('button', { name: `Tome 8, ${titre}` }).click()
  await expect(volet).toContainText('1 choisi')
  await page.keyboard.press('Escape')
  await expect(volet).toHaveCount(0)

  // --- The next volume is searched second-hand by a plain link, ready-filled
  await ligne.getByRole('button', { name: `Autres choix pour ${titre}` }).click()
  await expect(page.getByRole('menuitem', { name: 'Chercher sur Vinted' })).toHaveAttribute(
    'href',
    `https://www.vinted.fr/catalog?search_text=${encodeURIComponent(`${titre} tome 7`)}`,
  )

  // --- "Pas ce tome": volume 8 leaves the list, and comes back from "Écarté"
  await page.getByRole('menuitem', { name: /Pas ce tome/ }).click()
  const dialogue = page.getByRole('dialog', { name: `Pas ce tome : ${titre}` })
  await dialogue.getByRole('checkbox', { name: 'Tome 8' }).check()
  await dialogue.getByRole('button', { name: 'Écarter' }).click()
  await expect(page.getByText(`${titre} : 1 écarté`)).toBeVisible()
  await page.reload()
  await expect(ligne).toContainText('le dernier qui te manque')
  await page.getByText(/^Écartés? · /).first().click()
  await page.getByRole('button', { name: `Je reprends ${titre}, Tome 8` }).click()
  await expect(page.getByRole('button', { name: `Je reprends ${titre}, Tome 8` })).toHaveCount(0)
})
