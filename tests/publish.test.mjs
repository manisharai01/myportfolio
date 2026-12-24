import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, beforeEach, test } from 'node:test'
import { copyScripts, git, gitEnv } from './helpers.mjs'

// publish-stats.mjs run for real, against a throwaway origin
const tmp = mkdtempSync(join(tmpdir(), 'publish-test-'))
after(() => rmSync(tmp, { recursive: true, force: true }))

const good = JSON.parse(readFileSync('src/data/signal.json', 'utf8'))
let origin, work, n = 0

beforeEach(() => {
  origin = join(tmp, `origin${++n}.git`)
  work = join(tmp, `work${n}`)
  git(tmp, 'init', '-q', '--bare', origin)
  git(tmp, 'init', '-q', work)
  git(work, 'remote', 'add', 'origin', origin)
  copyScripts(work)
  mkdirSync(join(work, '.signal'))
})
const publish = (stats, ...args) => {
  const file = join(work, '.signal', 'next.json')
  writeFileSync(file, typeof stats === 'string' ? stats : JSON.stringify(stats) + '\n')
  return spawnSync(process.execPath, [join(work, 'scripts', 'publish-stats.mjs'), '--from', file, ...args], { encoding: 'utf8', env: gitEnv })
}
const published = () => JSON.parse(git(origin, 'show', 'stats:signal.json'))
const versions = () => +git(origin, 'rev-list', '--count', 'stats')

test('publishes the first time, then only when the numbers change', () => {
  assert.equal(publish(good).status, 0)
  assert.equal(published().commits, good.commits)
  assert.equal(publish({ ...good, updatedAt: new Date().toISOString() }).status, 0)
  assert.equal(versions(), 1)
  assert.equal(publish({ ...good, commits: good.commits + 1 }).status, 0)
  assert.equal(versions(), 2)
  assert.deepEqual(git(origin, 'ls-tree', '-r', '--name-only', 'stats'), 'signal.json')
})

test('refuses a drop of more than 10%, unless forced', () => {
  const at = (share) => ({ ...good, commits: Math.round(1000 * share) })
  publish(at(1))
  assert.equal(publish(at(0.9)).status, 0)
  assert.equal(published().commits, 900)
  const r = publish(at(0.8))
  assert.equal(r.status, 1)
  assert.match(r.stdout, /not published: commits fell from 900 to 800/)
  assert.equal(published().commits, 900)
  assert.equal(publish(at(0.8), '--force').status, 0)
  assert.equal(published().commits, 800)
})

test('--dry-run pushes nothing', () => {
  publish(good)
  assert.equal(publish({ ...good, commits: good.commits + 5 }, '--dry-run').status, 0)
  assert.equal(versions(), 1)
})

test('refuses incomplete or malformed stats', () => {
  publish(good)
  const { langs: _langs, ...noLangs } = good
  for (const bad of ['', 'not json', 'null', noLangs, { ...good, hours: [1] }]) {
    const r = publish(bad, '--force')
    assert.equal(r.status, 1)
    assert.match(r.stdout, /not published: the new stats are incomplete or malformed/)
  }
  assert.equal(versions(), 1)
})
