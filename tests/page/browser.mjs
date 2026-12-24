import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { extname, join, normalize } from 'node:path'
import { chromium } from 'playwright-core'
import { LIVE_URL } from '../../src/lib/signal-check.js'

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' }

/** Every test has its own page, so a few can run at once. */
export const atOnce = { concurrency: Math.max(1, Math.min(4, Math.floor(availableParallelism() / 2))) }

/** Serves dist/ under /myportfolio/, like GitHub Pages. */
export async function serve(dir = 'dist') {
  if (!existsSync(join(dir, 'index.html'))) throw new Error(`${dir}/ is missing: run "npm run build" first`)
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
    let file = path.startsWith('/myportfolio/') ? join(dir, normalize(path.slice('/myportfolio'.length))) : null
    if (file && existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
    if (!file || !existsSync(file)) return res.writeHead(404).end()
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file))
  })
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
  return { url: `http://127.0.0.1:${server.address().port}/myportfolio/`, close: () => server.close() }
}

/** The installed Chrome, or Edge. Nothing is downloaded. */
export async function launch() {
  let last
  for (const channel of ['chrome', 'msedge']) {
    try {
      return await chromium.launch({ channel })
    } catch (e) {
      last = e
    }
  }
  throw last
}

/**
 * Opens the page and collects anything that went wrong.
 * live: what the published stats URL answers (null: offline). init: script to run before the page's own.
 * before: called with the page before it loads.
 */
export async function open(browser, url, { live = null, init, before, waitUntil = 'networkidle', ...context } = {}) {
  const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 }, ...context })
  const page = await ctx.newPage()
  const problems = []
  page.on('pageerror', (e) => problems.push(`error: ${e.message}`))
  page.on('console', (m) => {
    if (m.type() === 'error' && !(live === null && m.location().url === LIVE_URL)) problems.push(`console: ${m.text()}`)
  })
  await ctx.route((u) => u.origin !== new URL(url).origin, (route) => {
    if (route.request().url() !== LIVE_URL) {
      problems.push(`unexpected request: ${route.request().url()}`)
      return route.abort()
    }
    return live === null ? route.abort() : route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'text/plain', body: typeof live === 'string' ? live : JSON.stringify(live) })
  })
  if (init) await page.addInitScript(init)
  await before?.(page)
  await page.goto(url, { waitUntil })
  return { page, problems, close: () => ctx.close() }
}
