import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { ALSO, LAB, WORK } from '../../src/data/content.js'
import { atOnce, launch, open, serve } from './browser.mjs'

// The screens of the projects: on the cards, and one at a time in the enlarged view.
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }

let site, browser
before(async () => {
  site = await serve()
  browser = await launch()
})
after(async () => {
  await browser?.close()
  site?.close()
})

const viewer = (page) => page.locator('dialog.viewer')
const count = (page) => viewer(page).locator('.viewer__n').innerText()
const several = WORK.filter((w) => w.shots.length > 2).sort((a, b) => b.name.length - a.name.length)[0] // a long name must leave room for the buttons
const one = LAB.find((l) => l.shots?.length === 1)
const card = (page, p) => page.locator(p.shots.length > 2 && WORK.includes(p) ? `#work-${p.id}` : '#lab').locator('.shots', { has: page.getByRole('button', { name: `Enlarge: ${p.shots[0].say}` }) })

describe('screens', atOnce, () => {
  for (const [device, context] of [['a computer', {}], ['a phone', PHONE]]) {
    test(`every picture arrives on ${device}`, async () => {
      const { page, problems, close } = await open(browser, site.url, context)
      for (const more of await page.locator('.show-all').all()) await more.click()
      const pictures = page.locator('.shot img')
      const wanted = [...WORK, ...ALSO, ...LAB].flatMap(({ shots = [] }) => {
        const windows = shots.filter((s) => !s.phone).slice(0, 1)
        return [...windows, ...shots.filter((s) => s.phone).slice(0, windows.length ? 2 : 3)]
      })
      assert.equal(await pictures.count(), wanted.length)
      for (const picture of await pictures.all()) {
        await picture.scrollIntoViewIfNeeded()
        await page.waitForFunction((el) => el.complete && el.naturalWidth > 0, await picture.elementHandle(), { timeout: 8000 })
      }
      const names = await page.locator('.shot').evaluateAll((all) => all.map((el) => el.getAttribute('aria-label')))
      assert.deepEqual([...names].sort(), wanted.map((s) => `Enlarge: ${s.say}`).sort())
      assert.deepEqual(problems, [])
      await close()
    })
  }

  test('the enlarged view shows every screen of a project, with keys and with buttons', async () => {
    const { page, problems, close } = await open(browser, site.url)
    const opener = card(page, several).locator('.shot').first()
    await opener.focus()
    await page.keyboard.press('Enter')
    await viewer(page).waitFor()
    const at = await page.evaluate(() => window.scrollY)
    const all = several.shots.length
    assert.equal(await count(page), `1 / ${all}`)
    assert.equal(await viewer(page).getAttribute('aria-label'), `Screens of ${several.name}`)
    assert.equal(await viewer(page).locator('.viewer__say').innerText(), several.shots[0].say)
    await page.keyboard.press('ArrowRight')
    assert.equal(await count(page), `2 / ${all}`)
    assert.equal(await viewer(page).locator('.viewer__say').innerText(), several.shots[1].say)
    await page.keyboard.press('Enter') // the focus is on "Next screen"
    assert.equal(await count(page), `3 / ${all}`)
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowLeft') // and round the start
    assert.equal(await count(page), `${all} / ${all}`)
    await viewer(page).getByRole('button', { name: 'Previous screen' }).click()
    assert.equal(await count(page), `${all - 1} / ${all}`)
    // the page behind stays where it is
    await page.mouse.wheel(0, 900)
    await page.waitForTimeout(150)
    assert.equal(await page.evaluate(() => window.scrollY), at)
    // Escape closes it, and the picture has the focus again
    await page.keyboard.press('Escape')
    await viewer(page).waitFor({ state: 'detached' })
    assert.equal(await opener.evaluate((el) => el === document.activeElement), true)
    await page.mouse.wheel(0, 900)
    await page.waitForFunction((was) => window.scrollY > was, at)
    assert.deepEqual(problems, [])
    await close()
  })

  test('one screen needs no arrows, and a click beside it closes it', async () => {
    const { page, close } = await open(browser, site.url)
    await card(page, one).locator('.shot').click()
    await viewer(page).waitFor()
    assert.deepEqual(await viewer(page).getByRole('button').evaluateAll((all) => all.map((el) => el.getAttribute('aria-label'))), ['Close'])
    await page.mouse.click(4, 400)
    await viewer(page).waitFor({ state: 'detached' })
    await close()
  })

  test('going to a picture with the keyboard leaves it in its place', async () => {
    const { page, close } = await open(browser, site.url)
    for (const more of await page.locator('.show-all').all()) await more.click()
    for (const picture of await page.locator('.shot').all()) {
      await picture.focus()
      assert.equal(await picture.evaluate((el) => el.parentElement.scrollTop + el.parentElement.scrollLeft), 0, await picture.getAttribute('aria-label'))
    }
    await close()
  })

  test('on a phone a wide picture begins at the part that matters', async () => {
    const { page, close } = await open(browser, site.url, PHONE)
    const { shots } = LAB.find((l) => l.shots?.[0].start && l.shots.length > 1)
    await page.getByRole('button', { name: `Enlarge: ${shots[0].say}` }).tap()
    await viewer(page).waitFor()
    for (const { start = 0, img } of shots) {
      const at = await viewer(page).locator('.viewer__view').evaluate((el) => el.scrollLeft / (el.scrollWidth - el.clientWidth))
      assert.ok(Math.abs(at - start) < 0.02, `${img} begins at ${at.toFixed(2)}, not at ${start}`)
      await viewer(page).getByRole('button', { name: 'Next screen' }).tap()
    }
    await close()
  })

  test('it works with taps on a phone, and nothing is wider than the page', async () => {
    const { page, problems, close } = await open(browser, site.url, PHONE)
    await card(page, several).locator('.shot').last().tap()
    await viewer(page).waitFor()
    const before = await count(page)
    await viewer(page).getByRole('button', { name: 'Next screen' }).tap()
    assert.notEqual(await count(page), before)
    for (const button of await viewer(page).getByRole('button').all()) {
      const { width, height, x } = await button.boundingBox()
      assert.ok(width >= 40 && height >= 40 && x >= 0 && x + width <= 390, `${await button.getAttribute('aria-label')}: ${width}×${height} at ${x}`)
    }
    await viewer(page).getByRole('button', { name: 'Close' }).tap()
    await viewer(page).waitFor({ state: 'detached' })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
    assert.deepEqual(problems, [])
    await close()
  })
})
