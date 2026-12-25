import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { atOnce, launch, open, serve } from './browser.mjs'

// Keyboard use, and movement that stops when it should.
const PHONE = { viewport: { width: 390, height: 844 } }
const MOVING = { reducedMotion: 'no-preference' }

let site, browser
before(async () => {
  site = await serve()
  browser = await launch()
})
after(async () => {
  await browser?.close()
  site?.close()
})

const focused = (page) => page.evaluate(() => document.activeElement.id || document.activeElement.className || document.activeElement.tagName)
const jump = (page, sel) => page.locator(sel).evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 60, behavior: 'instant' }))

describe('keyboard', atOnce, () => {
  test('the phone menu keeps focus while it is open and gives it back', async () => {
    const { page, problems, close } = await open(browser, site.url, PHONE)
    const burger = page.locator('.nav__burger')
    await burger.press('Enter')
    const items = page.locator('#mobile-menu').locator('a, button')
    await items.first().waitFor()
    const count = await items.count()
    assert.match(await focused(page), /mmenu__close/)
    const inside = () => items.evaluateAll((all) => all.indexOf(document.activeElement))
    const order = []
    for (let i = 0; i < count; i++) {
      await page.keyboard.press('Tab')
      order.push(await inside())
    }
    assert.deepEqual(order, [...Array(count).keys()].map((i) => (i + 1) % count))
    await page.keyboard.press('Shift+Tab')
    assert.equal(await inside(), count - 1)
    await page.keyboard.press('Escape')
    await page.locator('#mobile-menu').waitFor({ state: 'detached' })
    assert.match(await focused(page), /nav__burger/)
    assert.deepEqual(problems, [])
    await close()
  })

  test('a section chosen from the phone menu is where Tab carries on', async () => {
    const { page, close } = await open(browser, site.url, PHONE)
    await page.locator('.nav__burger').press('Enter')
    await page.locator('#mobile-menu a[href="#lab"]').press('Enter')
    await page.locator('#mobile-menu').waitFor({ state: 'detached' })
    assert.match(await focused(page), /^lab$/)
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => !!document.activeElement.closest('#lab')), true)
    await close()
  })

  test('the command menu answers its keys from anywhere in it', async () => {
    const { page, problems, close } = await open(browser, site.url)
    const cta = page.locator('.hero__ctas a').first()
    await cta.focus()
    await page.keyboard.press('Control+k')
    const input = page.locator('.cmdk input')
    const chosen = () => page.locator('.cmdk [aria-selected="true"]').getAttribute('id')
    await page.waitForFunction(() => document.activeElement.matches('.cmdk input'))

    // Tab goes round the two things in it
    await page.keyboard.press('Tab')
    assert.match(await focused(page), /cmdk__close/)
    // the arrows still move through the list from the ✕
    await page.keyboard.press('ArrowDown')
    assert.equal(await chosen(), 'cmdk-1')
    await page.keyboard.press('Shift+Tab')
    assert.match(await focused(page), /cmdk__close/)
    await page.keyboard.press('Tab')
    assert.equal(await input.evaluate((el) => el === document.activeElement), true)

    // after a click on something that isn't a control, typing still searches…
    await page.locator('.cmdk__group').first().click()
    await page.keyboard.type('linkedin')
    assert.equal(await input.inputValue(), 'linkedin')
    assert.equal(await page.locator('.cmdk [role="option"]').count(), 1)

    // …and Escape still closes, giving focus back
    await page.locator('.cmdk__group').first().click()
    await page.keyboard.press('Escape')
    await page.locator('.cmdk').waitFor({ state: 'detached' })
    assert.equal(await cta.evaluate((el) => el === document.activeElement), true)

    // Enter on the ✕ closes it rather than running the choice, and the page stays where it is
    await jump(page, '#toolbelt')
    const at = await page.evaluate(() => window.scrollY)
    await page.keyboard.press('Control+k')
    await page.waitForFunction(() => document.activeElement.matches('.cmdk input'))
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await page.locator('.cmdk').waitFor({ state: 'detached' })
    assert.equal(await cta.evaluate((el) => el === document.activeElement), true)
    assert.equal(await page.evaluate(() => window.scrollY), at)
    assert.deepEqual(problems, [])
    await close()
  })
})

// every running interval, by its length, and every function that asked for an animation frame
const WATCH = `{
  const { setInterval: set, clearInterval: clear, requestAnimationFrame: raf } = window, running = new Map()
  window.setInterval = (fn, ms, ...rest) => { const id = set(fn, ms, ...rest); running.set(id, ms); return id }
  window.clearInterval = (id) => { running.delete(id); clear(id) }
  window.intervals = () => [...running.values()].filter((ms) => ms !== 1000) // 1000: the clocks
  let asked = new Set()
  window.requestAnimationFrame = (fn) => { asked.add(fn); return raf(fn) }
  window.loops = async (ms) => { asked = new Set(); await new Promise((ok) => setTimeout(ok, ms)); return asked.size }
}`

describe('movement', atOnce, () => {
  const CHIP = '.chip-in--score'
  const intervals = (page) => page.evaluate(() => window.intervals())
  // waits, because text that is typing itself or flipping over may still have to finish
  const quiet = (page, where) =>
    page.waitForFunction(() => window.intervals().length === 0, null, { timeout: 15000 }).catch(async () => assert.fail(`still running at ${where}: ${await intervals(page)}`))

  test('the score in the text counts only on screen, and comes to rest', async () => {
    const { page, problems, close } = await open(browser, site.url, { ...MOVING, init: WATCH })
    await jump(page, '#toolbelt')
    await quiet(page, '#toolbelt')
    const score = () => page.locator(CHIP).innerText()
    const start = await score()
    await jump(page, CHIP)
    await page.waitForFunction(() => window.intervals().includes(1100), null, { timeout: 15000 })
    await page.waitForFunction((was) => document.querySelector('.chip-in--score').innerText !== was, start)
    // four beats, and then never again
    await quiet(page, CHIP)
    const end = await score()
    await page.waitForTimeout(1500)
    assert.equal(await score(), end)
    assert.deepEqual(problems, [])
    await close()
  })

  test('with reduced motion nothing runs, and links jump instead of gliding', async () => {
    const { page, close } = await open(browser, site.url, { init: WATCH })
    for (const sel of [CHIP, '#work', '#toolbelt', '#lab']) {
      await jump(page, sel)
      await page.waitForTimeout(200)
      assert.deepEqual(await intervals(page), [], sel)
    }
    await jump(page, '.hero')
    await page.locator('.hero__ctas a[href="#work"]').click()
    await page.waitForTimeout(100)
    const near = await page.locator('#work').evaluate((el) => Math.abs(el.getBoundingClientRect().top))
    assert.ok(near < 5, `still ${near}px away`)
    await close()
  })

  test('the pointer stops asking for frames once it is still', async () => {
    const { page, close } = await open(browser, site.url, { ...MOVING, init: WATCH })
    await jump(page, '#toolbelt')
    await page.mouse.move(300, 300)
    await page.mouse.move(700, 500, { steps: 5 })
    // smooth scrolling's own loop is the only one left, once the page has finished moving in
    let loops
    for (let i = 0; i < 60 && loops !== 1; i++) loops = await page.evaluate(() => window.loops(300))
    assert.equal(loops, 1)
    const at = await page.locator('.cursor__ring').evaluate((el) => el.getBoundingClientRect().toJSON())
    assert.deepEqual([Math.round(at.x), Math.round(at.y)], [700, 500])
    await close()
  })
})
