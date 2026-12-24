import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { launch, open, serve } from './browser.mjs'

const SECTIONS = ['top', 'about', 'work', 'signal', 'journey', 'toolbelt', 'lab', 'contact']
const baked = JSON.parse(readFileSync('src/data/signal.json', 'utf8'))
const shown = (n) => n.toLocaleString('en-IN')

let site, browser
before(async () => {
  site = await serve()
  browser = await launch()
})
after(async () => {
  await browser?.close()
  site?.close()
})

for (const [name, options] of Object.entries({
  desktop: {},
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
  'with animations': { reducedMotion: 'no-preference' },
})) {
  test(`the page loads without errors: ${name}`, async () => {
    const { page, problems, close } = await open(browser, site.url, options)
    for (const id of SECTIONS) assert.equal(await page.locator(`#${id}`).count(), 1, `#${id} is missing`)
    assert.ok((await page.locator('#contact a[href^="mailto:"]').count()) > 0, 'no email link')
    assert.match(await page.locator('#signal').innerText(), new RegExp(shown(baked.commits)))
    for (const id of SECTIONS) {
      await page.locator(`#${id}`).evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
      await page.waitForTimeout(100)
    }
    assert.deepEqual(problems, [])
    await close()
  })
}

test('newer published stats replace the bundled ones', async () => {
  const live = { ...baked, commits: baked.commits + 1111, updatedAt: '2099-01-01T00:00:00.000Z' }
  const { page, problems, close } = await open(browser, site.url, { live })
  await page.locator('#signal', { hasText: shown(live.commits) }).waitFor({ timeout: 5000 })
  assert.deepEqual(problems, [])
  await close()
})

test('a photo that arrives while the portrait is hidden does not freeze the page', async () => {
  let release, asked
  const held = new Promise((ok) => (release = ok))
  const wanted = new Promise((ok) => (asked = ok))
  const { page, problems, close } = await open(browser, site.url, {
    waitUntil: 'domcontentloaded', // the load event would wait for the photo
    before: (p) => p.route('**/manisha*.jpg', async (route) => (asked(), await held, route.continue())),
  })
  await wanted
  await page.locator('#about').evaluate((el) => (el.style.display = 'none'))
  const arrived = page.waitForResponse('**/manisha*.jpg')
  release()
  await arrived
  await page.waitForTimeout(500)
  const answer = await Promise.race([page.evaluate(() => 'alive'), new Promise((ok) => setTimeout(ok, 5000, 'frozen'))])
  assert.equal(answer, 'alive')
  assert.deepEqual(problems, [])
  await close()
})

test('malformed published stats are ignored', async () => {
  const { langs: _langs, ...noLangs } = { ...baked, commits: 9999, updatedAt: '2099-01-01T00:00:00.000Z' }
  for (const live of [noLangs, { ...noLangs, langs: 'x' }, 'not json', 'null']) {
    const { page, problems, close } = await open(browser, site.url, { live })
    assert.match(await page.locator('#signal').innerText(), new RegExp(shown(baked.commits)))
    assert.deepEqual(problems, [])
    await close()
  }
})
