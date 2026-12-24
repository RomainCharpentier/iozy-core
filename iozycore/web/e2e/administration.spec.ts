import { expect, test } from '@playwright/test'

/**
 * <b>Administration says the state of the nightly backup (lot 249).</b>
 *
 * <p>The card reads GET /api/admin/backup. A wrong route, or a call that the server
 * refuses, breaks no unit test: the card would only say that the state cannot be
 * read. The test stack sets no backup folder, so the screen must say that none is
 * set up here - never a date.
 */
test('the administrator reads that no backup is set up on this stack', async ({ page }) => {
  await page.goto('/administration')

  const instance = page.getByRole('region', { name: 'Cette instance' })
  await expect(instance.getByText('Aucune sauvegarde réglée ici')).toBeVisible()
  await expect(instance.getByRole('listitem').filter({ hasText: 'Gemini' })).toContainText('Clé absente')
})
