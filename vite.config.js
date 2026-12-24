import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { LIVE_URL, validSignal } from './src/lib/signal-check.js'

/**
 * Fills {{commits}} / {{repos}} in index.html's meta tags from the bundled git stats, and stops the
 * build if those are malformed: the page would crash on them for everyone.
 */
const gitStatsInHtml = {
  name: 'git-stats-in-html',
  transformIndexHtml: {
    order: 'pre',
    handler(html) {
      const s = JSON.parse(readFileSync(new URL('./src/data/signal.json', import.meta.url), 'utf8'))
      if (!validSignal(s)) throw new Error('src/data/signal.json is incomplete or malformed. Restore it from git, or run: npm run stats:bake')
      return html
        .replaceAll('{{commits}}', `${(Math.floor(s.commits / 100) * 100).toLocaleString('en-IN')}+`)
        .replaceAll('{{repos}}', String(s.reposWork + s.reposPersonal))
    },
  },
}

/**
 * Fontsource declares variable fonts with format('woff2-variations'). WebKit builds that
 * don't recognise that hint skip the font entirely (verified in Playwright WebKit), so iOS
 * could fall back to system fonts. Plain format('woff2') loads everywhere, and the file is
 * still variable, so the axes keep working.
 */
const portableVariableFonts = {
  name: 'portable-variable-fonts',
  enforce: 'pre',
  transform(code, id) {
    if (id.includes('@fontsource-variable') && /\.css($|\?)/.test(id)) {
      return code.replace(/format\(\s*['"]woff2-variations['"]\s*\)/g, "format('woff2')")
    }
  },
}

/**
 * What the built page may load: its own files and the published stats, nothing else. To use
 * another site's script, image, font or API, add that site here or browsers will block it.
 * A <meta> tag because GitHub Pages can't send headers, and build only because the dev server
 * relies on inline scripts and styles.
 */
const contentSecurityPolicy = {
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml() {
    // Framer Motion's popLayout adds an empty <style>, then fills it from script
    const emptyStyle = `'sha256-${createHash('sha256').update('').digest('base64')}'`
    const content = [
      "default-src 'none'",
      "script-src 'self'",
      `style-src 'self' ${emptyStyle}`,
      "img-src 'self' data:",
      "font-src 'self' data:",
      `connect-src 'self' ${LIVE_URL}`,
      "base-uri 'none'",
      "form-action 'none'",
    ].join('; ')
    return [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content }, injectTo: 'head-prepend' }]
  },
}

export default defineConfig({
  plugins: [portableVariableFonts, gitStatsInHtml, contentSecurityPolicy, react()],
  base: './',
  server: { port: 5173, open: true },
})
