import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { isMine, locByLang, parseLog, refsFor } from '../scripts/stats-lib.mjs'
import { commit, git } from './helpers.mjs'

const tmp = mkdtempSync(join(tmpdir(), 'stats-test-'))
after(() => rmSync(tmp, { recursive: true, force: true }))

const A = 'a'.repeat(40)
const B = 'b'.repeat(40)
const C = 'c'.repeat(40)

test('parseLog reads commits, merges and changed files', () => {
  const log = `@@@${A}|${B}|Me|me@example.com|2026-12-01T10:00:00+05:30\n\n3\t1\tsrc/a.ts\n-\t-\timg.png\n@@@${B}|${A} ${C}|Someone|x@example.com|2026-12-02T23:59:59+05:30\n`
  const [one, two] = [...parseLog(log)]
  assert.equal(one.hash, A)
  assert.equal(one.merge, false)
  assert.equal(one.an, 'Me')
  assert.equal(one.ae, 'me@example.com')
  assert.equal(one.iso, '2026-12-01T10:00:00+05:30')
  assert.deepEqual(locByLang(one.lines), { TypeScript: 3 })
  assert.equal(two.merge, true)
  assert.deepEqual([...parseLog('')], [])
})

test('locByLang skips generated, vendored, lock and unknown files', () => {
  const lines = ['5\t0\tlib/main.dart', '9\t0\tlib/main.g.dart', '9\t0\tnode_modules/x/a.js', '9\t0\tpackage-lock.json', '9\t0\tnotes.txt', '2\t0\tweb/a.jsx', '1\t0\tweb/b.mjs']
  assert.deepEqual(locByLang(lines), { Dart: 5, JavaScript: 3 })
})

test('isMine matches a listed name, or a listed email in any case', () => {
  const mine = isMine({ names: ['Me'], emails: ['Me@Example.com'] })
  assert.equal(mine('Me', 'other@example.com'), true)
  assert.equal(mine('Other', 'me@example.COM'), true)
  assert.equal(mine('Other', 'other@example.com'), false)
})

test("the portfolio's own stats branch is never counted", () => {
  assert.ok(refsFor(true).includes('--exclude=stats'))
  assert.ok(!refsFor(false).includes('--exclude=stats'))
})

test('collect-stats counts a real repository', () => {
  const repo = join(tmp, 'repo')
  git(tmp, 'init', '-q', '-b', 'main', repo)
  commit(repo, { file: 'a.ts', text: 'one\ntwo\n', date: '2026-12-07T10:00:00+05:30' }) // a Monday
  commit(repo, { file: 'b.py', text: 'one\n', date: '2026-12-08T20:00:00+05:30' })
  commit(repo, { file: 'c.py', text: 'x\n'.repeat(50), date: '2026-12-08T21:00:00+05:30', name: 'Someone Else', email: 'else@example.com' })
  commit(repo, { file: 'd.ts', text: 'one\n', date: '2026-12-12T11:00:00+05:30' }) // a Saturday
  const config = join(tmp, 'config.json')
  const out = join(tmp, 'signal.json')
  writeFileSync(config, JSON.stringify({ repos: [{ path: repo, name: 'repo', kind: 'work' }], names: ['Test Me'], emails: ['me@example.com'] }))
  execFileSync(process.execPath, ['scripts/collect-stats.mjs', '--config', config, '--out', out, '--quiet', '--strict'])
  const s = JSON.parse(readFileSync(out, 'utf8'))
  assert.equal(s.commits, 3)
  assert.equal(s.workCommits, 3)
  assert.equal(s.reposWork, 1)
  assert.equal(s.activeDays, 3)
  assert.equal(s.bestStreak, 2)
  assert.deepEqual(s.series, [1, 1, 0, 0, 0, 1])
  assert.equal(s.hours[20], 1)
  assert.deepEqual(s.dows, [1, 1, 0, 0, 0, 1, 0])
  assert.deepEqual(s.langs, [{ name: 'TypeScript', share: 0.75 }, { name: 'Python', share: 0.25 }])
  // this file is published, so nothing else may slip in
  assert.deepEqual(Object.keys(s), ['generated', 'updatedAt', 'start', 'first', 'last', 'commits', 'nonMerge', 'merges', 'workCommits', 'reposWork', 'reposPersonal', 'activeDays', 'bestStreak', 'outsideShare', 'weekendShare', 'hours', 'dows', 'langs', 'series'])
})
