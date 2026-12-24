#!/usr/bin/env node
/**
 * The GitHub Actions side of the git stats (.github/workflows/stats.yml): no PC needed.
 *
 * Reads these repository secrets:
 *   STATS_TOKENS  JSON with one read-only (fine-grained) token per repo owner: {"owner": "github_pat_…"}
 *   STATS_CONFIG  the JSON that `npm run stats:cloud-config` writes (repo list + your git identities)
 *   STATS_TOKEN   optional: one token for the owners that STATS_TOKENS doesn't list
 *
 * Also reads repos the secret doesn't list yet but that you've pushed to (from your GitHub
 * activity), so a new repo shows up without rebuilding the secret. See "Repos STATS_CONFIG
 * doesn't list" below.
 *
 * Makes a blobless bare clone of each repo in ~/stats-repos, downloads just the file versions
 * your own commits touched (one batch per repo), then runs collect-stats.mjs over the clones
 * into .signal/signal.json for publish-stats.mjs. The clones go when the job's machine does:
 * nothing is kept between runs.
 *
 * This repo is public, so its Actions logs are too: repos are only ever named by number
 * (.signal/cloud-repos.txt on your PC says which is which), and every name, URL and
 * identity from the secret or from GitHub is masked.
 *
 * Try it on your PC first, with your normal git login and .signal/STATS_CONFIG.json:
 *   STATS_REPOS_DIR=<scratch dir> node scripts/cloud-stats.mjs --local
 * (Set STATS_TOKENS as well to include the repos found from your activity; with --local the
 * tokens are only used for that, and git keeps your normal login.)
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { authorArgs } from './stats-lib.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const fail = (msg) => {
  console.log(`::error::${msg}`)
  process.exit(1)
}

const LOCAL = process.argv.includes('--local')
const cfgFile = join(root, '.signal', 'STATS_CONFIG.json')
const token = (process.env.STATS_TOKEN ?? '').trim()
const rawTokens = (process.env.STATS_TOKENS ?? '').trim()
const raw = process.env.STATS_CONFIG || (LOCAL && existsSync(cfgFile) ? readFileSync(cfgFile, 'utf8') : '')
if ((!token && !rawTokens && !LOCAL) || !raw) {
  // not set up yet: skip quietly rather than fail (and email you) every day
  console.log('::notice::Skipped: add the STATS_TOKENS and STATS_CONFIG repository secrets to turn this on (README → "Git stats").')
  process.exit(0)
}
// Forgive what a paste can add (BOM, spaces, wrapping quotes or a ``` fence) and explain anything
// else without echoing a character of it: these logs are public.
const REPASTE = 'Run `npm run stats:cloud-config` (it copies the JSON to your clipboard) and paste it into the STATS_CONFIG secret again.'
const looksLikeToken = (v) => /^(ghp_|github_pat_|gho_|ghs_)/.test(v)
const unwrap = (v) =>
  v
    .replace(/^\uFEFF/, '')
    .trim()
    .replace(/^(```(json)?|["'`])\s*/, '')
    .replace(/\s*(```|["'`])$/, '')
const text = unwrap(raw)
if (token.startsWith('{')) fail('STATS_TOKEN holds JSON, not a token. The JSON with one token per owner goes in STATS_TOKENS, and the repo list in STATS_CONFIG.')
let cfg
try {
  cfg = JSON.parse(text)
} catch {
  const n = text.length.toLocaleString('en-US')
  const why = looksLikeToken(text)
    ? 'it holds a GitHub token, so two secrets were swapped'
    : !text.startsWith('{')
      ? `it doesn't start with "{" (${n} characters), so it isn't the file's contents`
      : !text.endsWith('}')
        ? `it's ${n} characters and doesn't end with "}", so the copy was cut off (the file is about 12,000)`
        : `it's ${n} characters but isn't valid JSON, so part of it was lost or edited`
  fail(`STATS_CONFIG isn't the JSON from .signal/STATS_CONFIG.json: ${why}. ${REPASTE}`)
}
if (!Array.isArray(cfg.repos) || !cfg.repos.length || !cfg.names || !cfg.emails) fail(`STATS_CONFIG is missing repos, names or emails. ${REPASTE}`)

const tokens = new Map() // owner (lower case) → token
if (rawTokens) {
  let parsed
  try {
    parsed = JSON.parse(unwrap(rawTokens))
  } catch {}
  const pairs = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? Object.entries(parsed) : []
  if (!pairs.length || !pairs.every(([, v]) => typeof v === 'string' && looksLikeToken(v.trim()))) {
    fail('STATS_TOKENS isn\'t JSON with one token per repo owner, like {"owner": "github_pat_…"}. See README → "Git stats".')
  }
  for (const [owner, v] of pairs) tokens.set(owner.trim().toLowerCase(), v.trim())
}

// hide everything private before anything else gets printed (only means something on Actions)
const mask = (v) => {
  if (process.env.GITHUB_ACTIONS === 'true' && typeof v === 'string' && v.length >= 3) console.log(`::add-mask::${v}`)
}
for (const [owner, t] of tokens) [owner, t].forEach(mask)
for (const r of cfg.repos) [r.repo, ...r.repo.split('/'), r.name].forEach(mask)
;[...cfg.names, ...cfg.emails].forEach(mask)

const env = { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' }
delete env.STATS_TOKENS
delete env.STATS_TOKEN
delete env.STATS_CONFIG
const gitConfig = [['gc.auto', '0']]
// Tokens travel as headers from the environment, never in a URL or on a command line, and git
// sends each one only to its own owner's repos.
function useTokens(names) {
  for (const owner of new Set(names.map((n) => n.split('/')[0]))) {
    const t = tokens.get(owner.toLowerCase()) ?? token
    if (!t) continue
    const auth = Buffer.from(`x-access-token:${t}`).toString('base64')
    mask(auth)
    gitConfig.push([`http.https://github.com/${owner}/.extraheader`, `AUTHORIZATION: basic ${auth}`])
  }
}
const git = (args, input) =>
  execFileSync('git', args, { env, input, encoding: 'utf8', maxBuffer: 1 << 30, timeout: 20 * 60_000, stdio: ['pipe', 'pipe', 'pipe'] })

const MINE = authorArgs(cfg)
const self = (process.env.GITHUB_REPOSITORY || '').toLowerCase()
const base = process.env.STATS_REPOS_DIR || join(homedir(), 'stats-repos')
mkdirSync(base, { recursive: true })

// ---- Repos STATS_CONFIG doesn't list ------------------------------------------------------------
// The secret is a snapshot of your repos from the day it was built. Repos you've pushed to since
// (a new repo, or a work repo you've just started on) come from your GitHub activity instead, so
// they count before you rebuild the secret. GitHub's activity only goes back 30 days (and 300
// events) and nothing is kept between runs, so while there are any, the job asks for a rebuild.
//
// Left alone: repos in the secret's `skip` (folders you excluded on your PC). A secret built before
// `skip` existed doesn't have it, so with one of those, your own repos that already existed when
// it was built stay as it has them: the ones you excluded are among them.
const BUILT_WITHOUT_SKIP = Date.parse('2026-11-28T06:08:51Z') // when the last such secret was built
const listed = new Set(cfg.repos.map((r) => r.repo.toLowerCase()))
const skip = new Set((cfg.skip ?? []).map((s) => s.toLowerCase()))

const api = async (path, t) => {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`https://api.github.com${path}`, {
      headers: { authorization: `Bearer ${t}`, accept: 'application/vnd.github+json', 'user-agent': 'git-stats' },
      signal: AbortSignal.timeout(30_000),
    })
    if (res.ok) return res.json()
    if (res.status === 404) return null
    if (attempt === 2 || res.status < 500) throw new Error(`GitHub answered ${res.status}`)
    await new Promise((ok) => setTimeout(ok, 5000))
  }
}

// A found repo counts as work or personal like your other repos from the same owner. A new owner:
// your own account's repos are personal; someone else's are work if private, personal if public.
const owners = {}
for (const r of cfg.repos) {
  const o = (owners[r.repo.split('/')[0].toLowerCase()] ??= { work: 0, personal: 0 })
  o[r.kind] = (o[r.kind] ?? 0) + 1
}
const kindOf = (owner, me, isPublic) => {
  const o = owners[owner]
  if (o && o.work !== o.personal) return o.work > o.personal ? 'work' : 'personal'
  return owner === me || isPublic ? 'personal' : 'work'
}

async function reposYouPushed() {
  const me = (await api('/user', anyToken)).login.toLowerCase() // every token here is yours, so any will do
  const mine = tokens.get(me) ?? token
  if (!mine) throw new Error('there is no token for your own account')
  const pushed = new Map()
  for (let page = 1; page <= 3; page++) {
    const events = (await api(`/users/${me}/events?per_page=100&page=${page}`, mine)) ?? []
    for (const e of events) {
      if ((e.type !== 'PushEvent' && e.type !== 'CreateEvent') || !e.repo?.name) continue
      const k = e.repo.name.toLowerCase()
      if (!pushed.has(k)) pushed.set(k, { repo: e.repo.name, isPublic: e.public === true })
    }
    if (events.length < 100) break
  }
  const out = []
  for (const [k, { repo, isPublic }] of pushed) {
    if (listed.has(k) || skip.has(k)) continue
    const owner = k.split('/')[0]
    if (!cfg.skip && owner === me) {
      const info = await api(`/repos/${repo}`, mine)
      if (!info || !(Date.parse(info.created_at) > BUILT_WITHOUT_SKIP)) continue
    }
    out.push({ repo, kind: kindOf(owner, me, isPublic) })
  }
  return out
}

let found = []
const anyToken = token || [...tokens.values()][0]
if (anyToken) {
  try {
    found = await reposYouPushed()
  } catch (e) {
    console.log(`::warning::Couldn't read your GitHub activity (${e.message}), so only the repos in STATS_CONFIG are counted.`)
  }
}
for (const r of found) [r.repo, ...r.repo.split('/')].forEach(mask)

const repos = []
const broken = []
let unlisted = 0 // found repos that could be read
const t0 = Date.now()
const all = [
  ...cfg.repos.map((r, i) => ({ ...r, label: `repo #${i + 1} (${r.kind})` })),
  ...found.map((r, i) => ({ repo: r.repo, name: r.repo, kind: r.kind, label: `new repo #${i + 1} (${r.kind})`, found: true })),
]
if (!LOCAL) useTokens(all.map((r) => r.repo))
env.GIT_CONFIG_COUNT = String(gitConfig.length)
gitConfig.forEach(([k, v], i) => Object.assign(env, { [`GIT_CONFIG_KEY_${i}`]: k, [`GIT_CONFIG_VALUE_${i}`]: v }))

for (const r of all) {
  const n = r.label
  const dir = join(base, createHash('sha1').update(r.repo.toLowerCase()).digest('hex').slice(0, 16) + '.git')
  const isSelf = r.repo.toLowerCase() === self
  const cached = existsSync(join(dir, 'HEAD')) // only on your PC, when STATS_REPOS_DIR is reused
  const clone = () => git(['clone', '--quiet', '--bare', '--filter=blob:none', `https://github.com/${r.repo}.git`, dir])
  try {
    if (cached) git(['-C', dir, 'fetch', '--quiet', '--prune', '--tags', 'origin', '+refs/heads/*:refs/heads/*'])
    else {
      try {
        clone()
      } catch {
        clone() // once more: there's no earlier copy to fall back on
      }
    }
  } catch {
    if (r.found && !cached) {
      // you can push there but the token can't read it (no token for that owner, or it's limited to other repos): skip it
      console.log(`::warning::Couldn't read ${n}, a repo you pushed to; it's left out until the token can.`)
      continue
    }
    if (!cached) {
      broken.push(n)
      continue
    }
    console.log(`::warning::Couldn't update ${n}; using its copy from the last run.`)
  }
  // One request for every file version your commits touched, so the line counts below never
  // fall back to fetching them one at a time. (Submodule pointers aren't files: skipped.)
  try {
    const refs = isSelf ? ['--exclude=stats', '--branches'] : ['--branches']
    const oids = new Set()
    for (const line of git(['-C', dir, 'log', ...refs, '--tags', ...MINE, '--format=', '--raw', '--no-abbrev', '--no-renames']).split('\n')) {
      const m = line.match(/^:(\d{6}) (\d{6}) ([0-9a-f]{40}) ([0-9a-f]{40}) /)
      if (!m) continue
      if (m[1] !== '160000' && !/^0+$/.test(m[3])) oids.add(m[3])
      if (m[2] !== '160000' && !/^0+$/.test(m[4])) oids.add(m[4])
    }
    if (oids.size) {
      const args = ['-C', dir, '-c', 'fetch.negotiationAlgorithm=noop', 'fetch', '--quiet', '--no-tags', '--no-write-fetch-head', '--recurse-submodules=no', '--filter=blob:none', '--stdin', 'origin']
      git(args, [...oids].join('\n') + '\n')
    }
  } catch {
    console.log(`::warning::Couldn't batch-download files for ${n}; its line counts will be slower.`)
  }
  repos.push({ path: dir, name: r.name, kind: r.kind, self: isSelf })
  if (r.found) unlisted++
}

// Never publish numbers that silently leave a repo out.
if (broken.length && broken.length === cfg.repos.length) {
  fail("None of your repos could be read. Check STATS_TOKENS: the tokens may be expired, cut off when pasted, limited to other repos, or waiting for an organisation's approval.")
}
if (broken.length) {
  fail(`Couldn't clone ${broken.join(', ')}. Give that owner's token access to it (STATS_TOKENS), or remove the entry from STATS_CONFIG. .signal/cloud-repos.txt on your PC lists the numbers.`)
}

const tmp = join(process.env.RUNNER_TEMP || homedir(), 'stats.cloud.json')
const out = join(root, '.signal', LOCAL ? 'signal.cloud-test.json' : 'signal.json')
mkdirSync(dirname(out), { recursive: true })
writeFileSync(tmp, JSON.stringify({ repos, names: cfg.names, emails: cfg.emails, excludeFromLoc: cfg.excludeFromLoc ?? [], extra: cfg.extra }))
let note = ''
try {
  note = execFileSync(process.execPath, [join(here, 'collect-stats.mjs'), '--config', tmp, '--out', out, '--quiet', '--strict'], {
    env,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 40 * 60_000,
  })
} catch (e) {
  fail(`Counting failed: ${String(e.stderr || '').trim().split('\n').pop() || 'unknown error'}`)
}
if (note.trim()) console.log(`::notice::${note.trim()}`)

if (unlisted) {
  console.log(`::warning::${unlisted} repo(s) you've pushed to aren't in STATS_CONFIG. They count for now, but drop out about 30 days after your last push there. To keep them, run \`npm run stats:cloud-config\` on your PC and update the secret.`)
}

// mark who published it, so the PC task (if still installed) knows to stand down
const s = JSON.parse(readFileSync(out, 'utf8'))
if (!LOCAL) {
  s.source = 'github-actions'
  writeFileSync(out, JSON.stringify(s) + '\n')
}
console.log(
  `Read ${repos.length} repos${unlisted ? ` (${unlisted} found from your pushes)` : ''} in ${Math.round((Date.now() - t0) / 1000)}s · ${s.commits.toLocaleString('en-IN')} commits · last ${s.last}`
)
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, 'ready=true\n') // lets the publish step run
