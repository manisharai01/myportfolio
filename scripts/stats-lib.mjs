/**
 * Shared by collect-stats.mjs, cloud-config.mjs and cloud-stats.mjs, so the PC and the GitHub
 * Actions job agree on which repos, which commits and which lines count. Node only: it runs next
 * to the tokens, so it must not import npm packages.
 */
import { existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const LANG = {
  dart: 'Dart', ts: 'TypeScript', tsx: 'TypeScript', mts: 'TypeScript', js: 'JavaScript', jsx: 'JavaScript',
  mjs: 'JavaScript', cjs: 'JavaScript', py: 'Python', kt: 'Kotlin', kts: 'Kotlin', java: 'Java', swift: 'Swift',
  css: 'CSS', scss: 'CSS', html: 'HTML', sql: 'SQL', prisma: 'SQL', rs: 'Rust', go: 'Go',
}
// NB: no bare `lib` here — Flutter keeps all of its source in lib/
const SKIP_DIR = /(^|\/)(node_modules|dist|build|out|\.dart_tool|Pods|vendor|generated|coverage|\.next|site-packages|\.?venv)\//i
const SKIP_FILE = /(\.g\.dart|\.freezed\.dart|\.min\.(js|css)|\.map|lock\.json|\.lock|-lock\.yaml|\.d\.ts)$/i

/** numstat lines → { language: lines added }, skipping generated, vendored and lock files */
export function locByLang(lines) {
  const out = {}
  for (const ln of lines) {
    const m = ln.match(/^(\d+)\t\d+\t(.+)$/)
    if (!m || SKIP_DIR.test(m[2]) || SKIP_FILE.test(m[2])) continue
    const lang = LANG[(m[2].split('.').pop() || '').toLowerCase()]
    if (lang) out[lang] = (out[lang] || 0) + +m[1]
  }
  return out
}

/** Each top-level folder of each root, plus repos nested one or two levels down. */
export function discoverRepos(cfg) {
  const exclude = new Set(cfg.exclude ?? [])
  const repos = []
  const isDir = (p) => {
    try { return statSync(p).isDirectory() } catch { return false }
  }
  const scan = (p, name, kind, depth) => {
    if (existsSync(join(p, '.git'))) repos.push({ name, path: p, kind })
    if (depth === 0) return
    for (const sub of readdirSync(p)) {
      if (sub === 'node_modules' || sub.startsWith('.')) continue
      const sp = join(p, sub)
      if (isDir(sp)) scan(sp, `${name}/${sub}`, kind, depth - 1)
    }
  }
  for (const { dir, kind } of cfg.roots ?? []) {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name)
      if (!exclude.has(name) && isDir(p)) scan(p, name, kind, 2)
    }
  }
  return repos
}

// Let git drop everyone else's commits before it diffs them (most of the run time on big shared
// repos). Fixed, case-insensitive substrings of the raw identity (no mailmap, the same identity
// %an/%ae report), so this only ever keeps a superset; whose() decides what counts.
export const authorArgs = (cfg) => ['--no-use-mailmap', '-i', '-F', ...[...cfg.names, ...cfg.emails].map((p) => `--author=${p}`)]
/**
 * (name, address) → 'mine', 'unlisted' or 'other'. The address decides, because anyone can have your
 * name. Your name on an address you haven't listed is 'unlisted': not counted, but worth a mention.
 */
export function whose(cfg) {
  const names = new Set(cfg.names)
  const emails = new Set(cfg.emails.map((e) => e.toLowerCase()))
  return (an, ae) => (emails.has(ae.toLowerCase()) ? 'mine' : names.has(an) ? 'unlisted' : 'other')
}
export const unlistedNote = (n) =>
  `${n} commit(s) have your name but an email address that isn't in "emails" (scripts/stats.config.json), so they aren't counted.`

// Branches + remote branches + tags: every real commit, merges included, but no stash entries.
// The portfolio's own `stats` branch holds publish-stats.mjs's data commits; counting those would
// make every publish add a commit to the next one, forever.
export const refsFor = (self) =>
  self ? ['--exclude=stats', '--branches', '--exclude=*/stats', '--remotes', '--tags'] : ['--branches', '--remotes', '--tags']

// NUL between the fields: it's the one character that a name, an address or a path can't contain.
export const LOG_FORMAT = '--format=%x00%H%x00%P%x00%an%x00%ae%x00%aI%x00'
/** Parses `git log ${LOG_FORMAT} --numstat` output. */
export function* parseLog(out) {
  const fields = out.split('\0')
  for (let i = 1; i < fields.length; i += 6) {
    const [hash, parents, an, ae, iso, files] = fields.slice(i, i + 6)
    yield { hash, merge: parents.includes(' '), an, ae, iso, lines: files.split('\n') }
  }
}
