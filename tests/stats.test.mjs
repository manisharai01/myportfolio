import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { locByLang, parseLog, refsFor, whose } from '../scripts/stats-lib.mjs'
import { commit, git } from './helpers.mjs'

const tmp = mkdtempSync(join(tmpdir(), 'stats-test-'))
after(() => rmSync(tmp, { recursive: true, force: true }))

const A = 'a'.repeat(40)
const B = 'b'.repeat(40)
const C = 'c'.repeat(40)

test('parseLog reads commits, merges and changed files', () => {
  const log = `\0${A}\0${B}\0Me\0me@example.com\x002026-12-01T10:00:00+05:30\0\n\n3\t1\tsrc/a.ts\n-\t-\timg.png\n\0${B}\0${A} ${C}\0Someone\0x@example.com\x002026-12-02T23:59:59+05:30\0\n`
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

test('a commit is yours by its address, in any case, and never by the name alone', () => {
  const author = whose({ names: ['Me'], emails: ['Me@Example.com'] })
  assert.equal(author('Me', 'me@example.com'), 'mine')
  assert.equal(author('Other', 'me@example.COM'), 'mine')
  assert.equal(author('Me', 'other@example.com'), 'unlisted')
  assert.equal(author('Me', ''), 'unlisted')
  assert.equal(author('Other', 'other@example.com'), 'other')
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
  commit(repo, { file: 'd@@@d.ts', text: 'one\n', date: '2026-12-12T11:00:00+05:30', name: 'Test | Me @@@' }) // a Saturday
  commit(repo, { file: 'e.py', text: 'x\n'.repeat(50), date: '2026-12-12T12:00:00+05:30', email: 'namesake@example.com' })
  const config = join(tmp, 'config.json')
  const out = join(tmp, 'signal.json')
  writeFileSync(config, JSON.stringify({ repos: [{ path: repo, name: 'repo', kind: 'work' }], names: ['Test Me'], emails: ['me@example.com'] }))
  const said = execFileSync(process.execPath, ['scripts/collect-stats.mjs', '--config', config, '--out', out, '--quiet', '--strict'], { encoding: 'utf8' })
  assert.match(said, /^1 commit\(s\) have your name but an email address that isn't in "emails"/)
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
