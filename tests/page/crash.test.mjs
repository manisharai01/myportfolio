import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, describe, test } from 'node:test'
import { build } from 'vite'
import { launch, open, serve } from './browser.mjs'

// The real page, built so that the part named in window.__crash throws when it renders.
const SECTIONS = { Hero: 'top', About: 'about', Work: 'work', Signal: 'signal', Journey: 'journey', Toolbelt: 'toolbelt', Lab: 'lab', Contact: 'contact' }
const DECORATION = ['Preloader', 'Cursor', 'Nav', 'Toaster']
const PARTS = [...Object.keys(SECTIONS), ...DECORATION, 'Footer', 'App']
const EMAIL = readFileSync('src/data/content.js', 'utf8').match(/email: '([^']+)'/)[1]

const crashable = (seen) => ({
  name: 'crashable',
  enforce: 'pre',
  transform(code, id) {
    const part = PARTS.find((p) => id.endsWith(`/${p}.jsx`))
    if (!part) return
    return code.replace(`export default function ${part}() {`, (m) => {
      seen.push(part)
      return `${m} if (window.__crash === '${part}') throw new Error('test crash');`
    })
  },
})

const dir = mkdtempSync(join(tmpdir(), 'crash-test-'))
let site, browser
before(async () => {
  const seen = []
  await build({ logLevel: 'error', plugins: [crashable(seen)], build: { outDir: dir, emptyOutDir: true } })
  assert.deepEqual(seen.sort(), [...PARTS].sort())
  site = await serve(dir)
  browser = await launch()
})
after(async () => {
  await browser?.close()
  site?.close()
  rmSync(dir, { recursive: true, force: true })
})

const crash = (part, options) => open(browser, site.url, { init: `window.__crash = '${part}'`, ...options })
const others = (part) => Object.entries(SECTIONS).filter(([name]) => name !== part)

// each test has its own page, so a few can run at once
describe('a crash is contained', { concurrency: 4 }, () => {
  for (const [part, id] of Object.entries(SECTIONS)) {
    test(`${part} crashing leaves the rest of the page and the contact links`, async () => {
      const { page, problems, close } = await crash(part)
      const stand = page.locator(`#${id}.fallback`)
      assert.equal(await stand.count(), 1)
      assert.equal(await stand.locator(`a[href="mailto:${EMAIL}"]`).isVisible(), true)
      assert.equal(await stand.getByText('LinkedIn').isVisible(), true)
      assert.equal(await stand.getByText('GitHub').isVisible(), true)
      for (const [, other] of others(part)) assert.equal(await page.locator(`#${other}:not(.fallback)`).count(), 1, `#${other} is gone too`)
      assert.ok(problems.length > 0 && problems.every((p) => p.includes('test crash')), problems.join('\n'))
      await close()
    })
  }

  for (const part of DECORATION) {
    test(`${part} crashing leaves every section, uncovered and with a pointer`, async () => {
      const { page, close } = await crash(part, { reducedMotion: 'no-preference' })
      await page.waitForFunction(() => !document.querySelector('.boot'), null, { timeout: 10_000 })
      for (const [, id] of others()) assert.equal(await page.locator(`#${id}:not(.fallback)`).count(), 1, `${part}: #${id} is gone`)
      const root = await page.evaluate(() => document.documentElement.className)
      assert.doesNotMatch(root, /is-booting/, part)
      if (part === 'Cursor') assert.doesNotMatch(root, /has-cursor/)
      await close()
    })
  }

  test('the intro failing halfway lifts the curtain', async () => {
    const init = `const real = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function (...a) { if (this.canvas.className === 'boot__dots') throw new Error('test crash'); return real.apply(this, a) }`
    const { page, problems, close } = await open(browser, site.url, { init, reducedMotion: 'no-preference' })
    assert.ok(problems.some((p) => p.includes('test crash')))
    assert.equal(await page.locator('.boot').count(), 0)
    assert.doesNotMatch(await page.evaluate(() => document.documentElement.className), /is-booting/)
    assert.equal(await page.locator('#top:not(.fallback)').count(), 1)
    await close()
  })

  test('the footer or the whole app crashing still leaves the contact links', async () => {
    for (const [part, sel] of [['Footer', 'footer.fallback'], ['App', 'main.fallback']]) {
      const { page, close } = await crash(part)
      assert.equal(await page.locator(sel).locator(`a[href="mailto:${EMAIL}"]`).isVisible(), true, part)
      await close()
    }
  })
})
