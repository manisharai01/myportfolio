import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, before, describe, test } from 'node:test'
import { ALSO, LAB } from '../../src/data/content.js'
import { atOnce, launch, open, serve } from './browser.mjs'

let site, browser
before(async () => {
  site = await serve()
  browser = await launch()
})
after(async () => {
  await browser?.close()
  site?.close()
})

describe('résumé and long lists', atOnce, () => {
  test('every résumé button downloads the PDF', async () => {
    const { page, problems, close } = await open(browser, site.url)
    const buttons = page.getByRole('link', { name: 'Résumé' })
    assert.equal(await buttons.count(), 2)
    for (const button of await buttons.all()) {
      const [file] = await Promise.all([page.waitForEvent('download'), button.click()])
      assert.equal(file.suggestedFilename(), 'Manisha-Rai-Resume.pdf')
      assert.equal((await readFile(await file.path())).subarray(0, 5).toString(), '%PDF-')
    }
    assert.deepEqual(problems, [])
    await close()
  })

  test('the lists open and close, and the keyboard focus stays on the button', async () => {
    const { page, problems, close } = await open(browser, site.url)
    for (const [list, item, all] of [['.also', '.also__row', ALSO.length], ['.lab', '.lcard', LAB.length]]) {
      const items = page.locator(item)
      const button = page.locator(`${list} .show-all`)
      const few = await items.count()
      assert.ok(few < all)
      await button.focus()
      await page.keyboard.press('Enter')
      assert.equal(await items.count(), all)
      assert.equal(await button.getAttribute('aria-expanded'), 'true')
      assert.ok(await button.evaluate((el) => el === document.activeElement))
      await page.keyboard.press('Enter')
      assert.equal(await items.count(), few)
    }
    assert.deepEqual(problems, [])
    await close()
  })
})
