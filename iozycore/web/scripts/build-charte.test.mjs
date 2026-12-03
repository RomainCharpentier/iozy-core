/**
 * tokens.css says what tokens.json says.
 *
 * The CSS of the charter (src/common/theme/charte/) is generated from tokens.json.
 * A colour changed in one file and not the other would give the app one value and
 * the contrast checks another, and both would look right.
 */
import { execFileSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'

describe('the charter', () => {
  it('has a tokens.css generated from its tokens.json', () => {
    expect(() =>
      execFileSync(process.execPath, ['scripts/build-charte.mjs', '--check'], { stdio: 'pipe' }),
    ).not.toThrow()
  })
})
