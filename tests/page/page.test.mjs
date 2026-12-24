import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { after, before, describe, test } from 'node:test'
import { atOnce, launch, open, serve } from './browser.mjs'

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

describe('the built page', atOnce, () => {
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
      // all the way down, so everything that waits to be scrolled to runs
      const height = await page.evaluate(() => document.documentElement.scrollHeight)
      for (let y = 0; y < height; y += 400) {
        await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y)
        await page.waitForTimeout(60)
      }
      assert.deepEqual(problems, [])
      await close()
    })
  }

  test('newer published stats replace the bundled ones', async () => {
    const live = { ...baked, commits: baked.commits + 1111, updatedAt: '2099-01-01T00:00:00.000Z' }
    const { page, problems, close } = await open(browser, site.url, { live })
    await page.locator('#signal', { hasText: shown(live.commits) }).waitFor()
    assert.deepEqual(problems, [])
    await close()
  })

  test('sentences about the stats follow the published ones', async () => {
    const live = { ...baked, updatedAt: '2099-01-01T00:00:00.000Z', first: '2025-03-04', dows: [10, 10, 10, 10, 10, 1, 4], langs: [{ name: 'TypeScript', share: 0.504 }, { name: 'Dart', share: 0.496 }] }
    const { page, problems, close } = await open(browser, site.url, { live })
    await page.locator('#signal', { hasText: 'Every square is a day since March 2025' }).waitFor()
    assert.match(await page.locator('#signal').textContent(), /Busiest on Mondays · Saturdays mostly rest · Sundays are quieter/)
    assert.match(await page.locator('#toolbelt').textContent(), /50% of the code I commit/)
    assert.deepEqual(problems, [])
    await close()
  })

  test('the security policy blocks everything but the site itself and its stats', async () => {
    const { page, problems, close } = await open(browser, site.url)
    assert.deepEqual(problems, [])
    const expected = ['connect-src', 'frame-src', 'img-src', 'script-src-elem', 'style-src-attr', 'style-src-elem']
    const { blocked, ran } = await page.evaluate(async (count) => {
      const blocked = new Set()
      document.addEventListener('securitypolicyviolation', (e) => blocked.add(e.effectiveDirective))
      const add = (tag, props) => document.body.append(Object.assign(document.createElement(tag), props))
      add('script', { textContent: 'window.injected = true' })
      add('script', { src: 'https://example.com/x.js' })
      add('img', { src: 'https://example.com/x.png' })
      add('iframe', { src: 'https://example.com/' })
      add('style', { textContent: 'body { display: none }' })
      add('div', { innerHTML: '<b style="color: red">x</b>' })
      await fetch('https://example.com/').catch(() => {})
      await fetch('https://raw.githubusercontent.com/someone/else/main/x.json').catch(() => {})
      for (let i = 0; i < 100 && blocked.size < count; i++) await new Promise((ok) => setTimeout(ok, 100))
      return { blocked: [...blocked].sort(), ran: 'injected' in window }
    }, expected.length)
    assert.equal(ran, false)
    assert.deepEqual(blocked, expected)
    assert.deepEqual(problems.filter((p) => p.startsWith('unexpected request')), [])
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
    const answer = await Promise.race([page.evaluate(() => 'alive'), new Promise((ok) => setTimeout(ok, 15_000, 'frozen'))])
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
})
