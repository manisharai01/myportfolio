import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { after, test } from 'node:test'
import { pathToFileURL } from 'node:url'
import { commit, copyScripts, git, gitEnv } from './helpers.mjs'

const tmp = mkdtempSync(join(tmpdir(), 'cloud-test-'))
after(() => rmSync(tmp, { recursive: true, force: true }))

// The whole way round, for real: cloud-config.mjs reads the repos on "this PC" and writes the secret,
// cloud-stats.mjs clones what it lists, and both must arrive at the same totals. A folder stands in
// for github.com.
test('the GitHub job counts what this PC counts', () => {
  const hub = join(tmp, 'github.com')
  const app = join(tmp, 'pc', 'work', 'app')
  const notes = join(tmp, 'pc', 'own', 'notes')
  const site = join(tmp, 'site')
  const bare = join(hub, 'acme', 'app.git')
  for (const dir of [bare, app, notes, site]) mkdirSync(dir, { recursive: true })
  const settings = join(tmp, 'gitconfig')
  writeFileSync(settings, `[url "${pathToFileURL(hub).href}/"]\n\tinsteadOf = https://github.com/\n`)

  git(bare, 'init', '-q', '--bare', '-b', 'main')
  git(bare, 'config', 'uploadpack.allowFilter', 'true') // github.com allows both
  git(bare, 'config', 'uploadpack.allowAnySHA1InWant', 'true')
  git(app, 'init', '-q', '-b', 'main')
  git(app, 'remote', 'add', 'origin', 'https://github.com/acme/app.git')
  const push = (...refs) => git(app, '-c', `include.path=${settings}`, 'push', '-q', 'origin', ...refs)
  commit(app, { file: 'a.ts', text: 'one\ntwo\n', date: '2026-12-07T10:00:00+05:30' })
  commit(app, { file: 'b.py', text: 'x\n'.repeat(9), date: '2026-12-07T11:00:00+05:30', name: 'Someone Else', email: 'else@example.com' })
  commit(app, { file: 'n.py', text: 'x\n', date: '2026-12-07T12:00:00+05:30', email: 'namesake@example.com' }) // your name, someone else's address
  git(app, 'checkout', '-q', '-b', 'old')
  commit(app, { file: 'c.dart', text: 'one\n', date: '2026-12-08T22:00:00+05:30' })
  push('main', 'old')
  git(bare, 'branch', '-D', 'old') // merged and deleted on GitHub, still known here
  git(app, 'checkout', '-q', 'main')
  commit(app, { file: 'd.ts', text: 'one\n', date: '2026-12-12T09:00:00+05:30' }) // not pushed yet
  git(notes, 'init', '-q', '-b', 'main')
  commit(notes, { file: 'e.js', text: 'one\n', date: '2026-12-13T09:00:00+05:30' }) // never on GitHub

  copyScripts(site)
  const roots = [{ dir: dirname(app), kind: 'work' }, { dir: dirname(notes), kind: 'personal' }]
  writeFileSync(join(site, 'scripts', 'stats.config.json'), JSON.stringify({ roots, names: ['Test Me'], emails: ['me@example.com'] }))
  // without PowerShell, cloud-config.mjs can't put the test's secret on your clipboard
  const PATH = process.env.PATH.split(delimiter).filter((d) => !/powershell/i.test(d)).join(delimiter)
  const job = { GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: '', GITHUB_OUTPUT: '', RUNNER_TEMP: tmp, STATS_CONFIG: '', STATS_TOKENS: '', STATS_TOKEN: '' } // as on GitHub, wherever this runs
  const env = { ...gitEnv, ...job, PATH, GIT_CONFIG_GLOBAL: settings, STATS_REPOS_DIR: join(tmp, 'clones') }
  const run = (script, ...args) => execFileSync(process.execPath, [join(site, 'scripts', script), ...args], { encoding: 'utf8', env, stdio: 'pipe' })
  const totals = (file) => {
    const { generated: _day, updatedAt: _moment, ...rest } = JSON.parse(readFileSync(file, 'utf8'))
    return rest
  }

  run('collect-stats.mjs', '--out', join(tmp, 'pc.json'), '--quiet')
  const pc = totals(join(tmp, 'pc.json'))
  assert.equal(pc.commits, 4)
  assert.deepEqual([pc.reposWork, pc.reposPersonal], [1, 1])

  const built = run('cloud-config.mjs')
  assert.match(built, /^1 GitHub repos to read · 4 commits of yours, 3 of them carried in the secret/)
  assert.match(built, /^1 commit\(s\) have your name but/m)
  const log = run('cloud-stats.mjs', '--local')
  assert.match(log, /^::notice::1 commit\(s\) have your name but/m)
  assert.deepEqual(totals(join(site, '.signal', 'signal.cloud-test.json')), pc)
  // The job's log is public. GitHub takes the add-mask lines out of it and hides those words in the rest.
  const masks = [...log.matchAll(/^::add-mask::(.*)$/gm)].map((m) => m[1])
  assert.deepEqual([...new Set(masks)].sort(), ['Test Me', 'acme', 'acme/app', 'app', 'me@example.com'])
  assert.doesNotMatch(log.replace(/^::add-mask::.*$/gm, ''), /acme|app\b|example\.com|Test Me/)
})
