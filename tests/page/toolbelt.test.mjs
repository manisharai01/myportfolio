import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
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

/** Every word of the section with its place on the page, line by line. */
const words = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.tb__items')].flatMap((box, group) => {
      const tops = []
      return [...box.querySelectorAll('.tb__name')].map((el) => {
        const r = el.getBoundingClientRect()
        if (tops.at(-1) !== Math.round(r.top)) tops.push(Math.round(r.top))
        // the widened word may be drawn by a pseudo-element: measure what is seen
        const seen = parseFloat(getComputedStyle(el, '::after').width) || 0
        const extra = Math.max(0, seen - r.width) / 2
        const { left, right } = box.getBoundingClientRect()
        return { text: el.textContent, line: `${group}.${tops.length}`, left: r.left - extra, right: r.right + extra, top: r.top, on: el.parentElement.classList.contains('is-on'), min: left, max: right }
      })
    }),
  )

/** Goes to the section and waits until its rows are laid out and have faded in: until then a tap can land beside a moving word. */
const settle = async (page) => {
  await page.locator('#toolbelt').evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY, behavior: 'instant' }))
  await page.locator('.tb__line.is-set').nth(8).waitFor()
  await page.waitForTimeout(1200)
}

const sizes = {
  'on a desktop': [{ viewport: { width: 1440, height: 1500 } }],
  'on a phone': [{ viewport: { width: 390, height: 1900 }, hasTouch: true, isMobile: true }, true],
  'on a narrow phone': [{ viewport: { width: 320, height: 2300 }, hasTouch: true, isMobile: true }, true],
}

describe('the toolbelt', atOnce, () => {
  for (const [name, [options, touch]] of Object.entries(sizes)) {
    test(`a word widens and the others make room: ${name}`, async () => {
      const { page, problems, close } = await open(browser, site.url, options)
      await settle(page)
      const rest = await words(page)
      for (const [i, word] of rest.entries()) {
        if (touch) await page.locator('.tb__item').nth(i).tap()
        else await page.mouse.move((word.left + word.right) / 2, word.top + 12)
        const now = await words(page)
        assert.deepEqual(now.filter((w) => w.on).map((w) => w.text), [word.text])
        assert.deepEqual(now.map((w) => w.line), rest.map((w) => w.line), `a line broke differently at ${word.text}`)
        for (const [k, w] of now.entries()) {
          const next = now[k + 1]
          if (next?.line === w.line) assert.ok(w.right < next.left, `${w.text} touches ${next.text} at ${word.text}`)
          assert.ok(w.left > w.min - 1.5 && w.right < w.max + 1.5, `${w.text} sticks out at ${word.text}`)
          const grew = (w.right - w.left) / (rest[k].right - rest[k].left)
          if (w.on) assert.ok(grew > 1.25, `${w.text} hardly widened`)
          else assert.ok(grew < 1.005, `${w.text} widened too at ${word.text}`)
        }
      }
      assert.deepEqual(problems, [])
      await close()
    })
  }

  test('a second tap or a tap elsewhere puts the word back', async () => {
    const { page, close } = await open(browser, site.url, sizes['on a phone'][0])
    await settle(page)
    const lit = () => page.locator('.tb__item.is-on').allTextContents()
    const item = page.locator('.tb__item')
    await item.nth(3).tap()
    assert.equal((await lit()).length, 1)
    await item.nth(3).tap()
    assert.deepEqual(await lit(), [])
    await item.nth(3).tap()
    await page.locator('#toolbelt h2').tap()
    assert.deepEqual(await lit(), [])
    await close()
  })

  test('phones show where a tool was used in place of the title', async () => {
    const { page, close } = await open(browser, site.url, sizes['on a phone'][0])
    await settle(page)
    const row = page.locator('.tb__row').nth(1)
    const opacity = (part) => row.locator(part).evaluate((el) => +getComputedStyle(el).opacity)
    assert.deepEqual([await opacity('.tb__label'), await opacity('.tb__note')], [1, 0])
    await row.locator('.tb__item').first().tap()
    await page.waitForTimeout(100)
    assert.deepEqual([await opacity('.tb__label'), await opacity('.tb__note')], [0, 1])
    assert.equal(await row.locator('.tb__note').textContent(), await row.locator('.tb__where').first().textContent())
    await close()
  })

  test('the keyboard shows each word in turn, with its note on screen', async () => {
    const { page, close } = await open(browser, site.url)
    const items = await page.locator('.tb__item').count()
    await page.locator('.tb__item').first().focus()
    await page.keyboard.press('Shift+Tab')
    for (let i = 0; i < items; i++) {
      await page.keyboard.press('Tab')
      const { index, left, right, width, opacity } = await page.evaluate(() => {
        const on = document.querySelector('.tb__item.is-on')
        const tip = on.querySelector('.tb__where')
        const r = tip.getBoundingClientRect()
        return { index: [...document.querySelectorAll('.tb__item')].indexOf(on), left: r.left, right: r.right, width: innerWidth, opacity: +getComputedStyle(tip).opacity }
      })
      assert.equal(index, i)
      assert.ok(opacity > 0.9 && left >= 0 && right <= width, `the note of word ${i + 1} isn't in view`)
    }
    await page.keyboard.press('Tab')
    assert.equal(await page.locator('.tb__item.is-on').count(), 0)
    await close()
  })
})
