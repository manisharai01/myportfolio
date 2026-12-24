import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { stampOf, validSignal } from '../src/lib/signal-check.js'
import { copyScripts, git, gitEnv } from './helpers.mjs'

const tmp = mkdtempSync(join(tmpdir(), 'signal-test-'))
after(() => rmSync(tmp, { recursive: true, force: true }))
const good = JSON.parse(readFileSync('src/data/signal.json', 'utf8'))

test('the bundled stats are valid', () => assert.equal(validSignal(good), true))

// every field the page reads → values it can't handle
const WRONG = {
  start: ['', '2026-13-01', '01-12-2026', 20261201],
  first: ['soon'],
  last: [null, '2026-12'],
  generated: ['x'],
  commits: [0, -1, 1.5, '1980', null, NaN],
  nonMerge: [-1, '1'],
  merges: [null],
  workCommits: [1.5],
  reposWork: ['30'],
  reposPersonal: [-1],
  activeDays: [{}],
  bestStreak: [Infinity],
  series: [[], [1, -1], [1, null], 'x', {}],
  hours: [[], Array(23).fill(0), Array(24).fill('1')],
  dows: [Array(8).fill(0)],
  langs: [null, {}, [null], [{ name: 'Dart' }], [{ share: 0.5 }], [{ name: 'Dart', share: 72 }]],
  outsideShare: [-0.1, 1.1, '0.3'],
  weekendShare: [NaN],
}
for (const [field, values] of Object.entries(WRONG)) {
  test(`${field}: missing or wrong is rejected`, () => {
    const { [field]: _gone, ...rest } = good
    assert.equal(validSignal(rest), false, 'missing')
    for (const v of values) assert.equal(validSignal({ ...good, [field]: v }), false, `${field} = ${JSON.stringify(v)}`)
  })
}

test('not an object at all is rejected', () => {
  for (const v of [null, undefined, '', 'x', 5, [], {}]) assert.equal(validSignal(v), false)
})

test('updatedAt is optional, but must be a date', () => {
  const { updatedAt: _gone, ...rest } = good
  assert.equal(validSignal(rest), true)
  assert.equal(stampOf(rest), Date.parse(good.generated))
  for (const v of ['later', 5, null]) assert.equal(validSignal({ ...good, updatedAt: v }), false)
})

test('the build only bakes in published stats that the page would accept', () => {
  const origin = join(tmp, 'origin.git')
  const work = join(tmp, 'work')
  const target = join(work, 'src', 'data', 'signal.json')
  git(tmp, 'init', '-q', '--bare', origin)
  git(tmp, 'init', '-q', work)
  git(work, 'remote', 'add', 'origin', origin)
  copyScripts(work)
  mkdirSync(join(work, 'src', 'data'))
  const bake = (published, bundled = good) => {
    writeFileSync(target, JSON.stringify(bundled))
    writeFileSync(join(work, 'signal.json'), JSON.stringify(published))
    git(work, 'add', '-f', 'signal.json')
    git(work, 'commit', '-q', '-m', 'stats')
    git(work, 'push', '-q', '-f', 'origin', 'HEAD:refs/heads/stats')
    execFileSync(process.execPath, [join(work, 'scripts', 'bake-stats.mjs')], { env: gitEnv, stdio: 'pipe' })
    return JSON.parse(readFileSync(target, 'utf8')).commits
  }
  const newer = { ...good, commits: 9999, updatedAt: '2099-01-01T00:00:00.000Z' }
  assert.equal(bake(newer), 9999)
  assert.equal(bake({ ...newer, updatedAt: '2001-01-01T00:00:00.000Z' }), good.commits, 'older')
  const { langs: _langs, ...noLangs } = newer
  assert.equal(bake(noLangs), good.commits, 'no languages')
  assert.equal(bake({ ...newer, commits: 9998, updatedAt: '2001-01-01T00:00:00.000Z' }, { broken: true }), 9998, 'replaces a broken bundled copy')
})
