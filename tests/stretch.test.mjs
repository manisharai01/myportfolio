import assert from 'node:assert/strict'
import { test } from 'node:test'
import { breakLines, makeRoom } from '../src/lib/stretch.js'

const GAP = 4
const word = (width, wide, small) => ({ width, grow: wide - width, give: width - small })
const lay = (words) => ({ width: words.map((w) => w.width), grow: words.map((w) => w.grow), give: words.map((w) => w.give), gap: GAP })

/** The line's length once the word `on` has settled. */
const settled = (words, line, on, room) => {
  const { widen, shrink } = makeRoom({ ...lay(words), line, on, room })
  const total = line.reduce((n, i) => n + words[i].width + (i === on ? widen * words[i].grow : -shrink * words[i].give), 0)
  return { widen, shrink, total: total + GAP * (line.length - 1) }
}

test('words break into lines like wrapped text', () => {
  assert.deepEqual(breakLines([50, 50, 50], GAP, 200), [[0, 1, 2]])
  assert.deepEqual(breakLines([50, 50, 50], GAP, 104), [[0, 1], [2]]) // fits to the pixel
  assert.deepEqual(breakLines([50, 50, 50], GAP, 103), [[0], [1], [2]])
  assert.deepEqual(breakLines([300, 50], GAP, 200), [[0], [1]]) // a word wider than the line
})

test('the others give exactly what the word takes', () => {
  const words = [word(100, 150, 60), word(100, 150, 60), word(100, 150, 60)]
  const { widen, shrink, total } = settled(words, [0, 1, 2], 1, 1000)
  assert.equal(widen, 1)
  assert.equal(shrink, 50 / 80)
  assert.ok(Math.abs(total - 308) < 1e-9, 'the line got longer although its words could make room')
})

test('empty space is used only when the others are at their smallest', () => {
  const words = [word(100, 190, 60), word(100, 150, 60)]
  assert.deepEqual(settled(words, [0, 1], 0, 1000), { widen: 1, shrink: 1, total: 254 })
})

test('a word never grows past the end of the line', () => {
  const words = [word(100, 190, 60), word(100, 150, 60)]
  for (const room of [204, 210, 230, 254, 400]) assert.ok(settled(words, [0, 1], 0, room).total <= room + 1e-9, `too long for ${room}px`)
  assert.deepEqual(makeRoom({ ...lay([word(200, 300, 120)]), line: [0], on: 0, room: 200 }), { widen: 0, shrink: 0 })
  assert.equal(settled([word(200, 300, 120)], [0], 0, 250).widen, 0.5)
})
