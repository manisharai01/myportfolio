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

/** A finger that can rest and slide: Playwright's tap() lifts it at once. */
const finger = async (page) => {
  const cdp = await page.context().newCDPSession(page)
  const send = (type, ...at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at.map(([x, y]) => ({ x, y })) })
  return {
    down: (x, y) => send('touchStart', [x, y]),
    move: (x, y) => send('touchMove', [x, y]),
    up: () => send('touchEnd'),
  }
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

  test('a finger opens a word while it is still on it, and it stays open to be read', async () => {
    const { page, close } = await open(browser, site.url, sizes['on a phone'][0])
    await settle(page)
    const touch = await finger(page)
    const lit = page.locator('.tb__item.is-on .tb__name')
    const [first, second] = await words(page)
    for (const word of [first, second]) {
      await touch.down((word.left + word.right) / 2, word.top + 12)
      await page.locator('.tb__item.is-on', { hasText: word.text }).waitFor({ timeout: 2000 })
      await touch.up()
      await page.waitForTimeout(150) // the click that follows must not close it again
      assert.deepEqual(await lit.allTextContents(), [word.text])
    }
    await close()
  })

  test('sliding a finger along the words opens one after another, and stays on the page', async () => {
    const { page, close } = await open(browser, site.url, sizes['on a phone'][0])
    await settle(page)
    const touch = await finger(page)
    const all = await words(page)
    const line = all.filter((w) => w.line === all.find((x, i) => all[i + 1]?.line === x.line).line)
    const [from, to, y] = [line[0].left + 10, line.at(-1).right - 5, line[0].top + 12]
    const seen = []
    await touch.down(from, y)
    for (let i = 1; i <= 20; i++) {
      await touch.move(from + ((to - from) * i) / 20, y)
      for (const text of await page.locator('.tb__item.is-on .tb__name').allTextContents()) if (seen.at(-1) !== text) seen.push(text)
    }
    await touch.up()
    await page.waitForTimeout(150)
    assert.deepEqual(seen, line.map((w) => w.text))
    assert.deepEqual(await page.locator('.tb__item.is-on .tb__name').allTextContents(), [line.at(-1).text])
    assert.equal(page.url(), site.url)
    await close()
  })

  test('swiping over the words scrolls the page and opens nothing', async () => {
    const { page, close } = await open(browser, site.url, { ...sizes['on a phone'][0], viewport: { width: 390, height: 700 } })
    await settle(page)
    const touch = await finger(page)
    const word = (await words(page)).find((w) => w.top > 400)
    const from = await page.evaluate(() => scrollY)
    const [x, y] = [(word.left + word.right) / 2, word.top + 12]
    await Promise.all([touch.down(x, y), touch.move(x, y - 20)]) // a finger that scrolls doesn't rest first
    for (let i = 2; i <= 10; i++) await touch.move(x, y - i * 20)
    await touch.up()
    await page.waitForTimeout(300)
    assert.ok((await page.evaluate(() => scrollY)) > from + 100, 'the page did not scroll')
    assert.equal(await page.locator('.tb__item.is-on').count(), 0)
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

  test('a mouse click leaves the word open; Enter closes it and opens it again', async () => {
    const { page, close } = await open(browser, site.url)
    await settle(page)
    const lit = () => page.locator('.tb__item.is-on .tb__name').allTextContents()
    const [first, second] = await words(page)
    await page.mouse.click((first.left + first.right) / 2, first.top + 12)
    assert.deepEqual(await lit(), [first.text])
    await page.mouse.move(5, 5)
    assert.deepEqual(await lit(), [])
    await page.keyboard.press('Tab')
    assert.deepEqual(await lit(), [second.text])
    await page.keyboard.press('Enter')
    assert.deepEqual(await lit(), [])
    await page.keyboard.press('Enter')
    assert.deepEqual(await lit(), [second.text])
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
