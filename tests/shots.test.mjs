import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { ALSO, LAB, WORK } from '../src/data/content.js'

const DIR = new URL('../src/assets/shots/', import.meta.url)
const shots = [...WORK, ...ALSO, ...LAB].flatMap((p) => (p.shots ?? []).map((s) => ({ ...s, of: p.name })))

/** Width and height of a WebP file, from its first bytes. */
function size(bytes) {
  const kind = bytes.toString('latin1', 12, 16)
  if (kind === 'VP8X') return [bytes.readUIntLE(24, 3) + 1, bytes.readUIntLE(27, 3) + 1]
  if (kind === 'VP8L') return [(bytes.readUInt32LE(21) & 0x3fff) + 1, ((bytes.readUInt32LE(21) >> 14) & 0x3fff) + 1]
  assert.equal(kind, 'VP8 ')
  return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff]
}

test('every screen on the page has its two files, in the sizes the page asks for', () => {
  for (const { img, phone, of } of shots) {
    const [w, h] = phone ? [780, 1688] : [1600, 1000]
    for (const [file, part] of [[`${img}.webp`, 1], [`${img}-s.webp`, 2]]) {
      const bytes = readFileSync(new URL(file, DIR))
      assert.deepEqual(size(bytes), [w / part, h / part], `${file} (${of})`)
      assert.ok(bytes.length < 260_000 / part, `${file} is ${Math.round(bytes.length / 1024)} KB`)
    }
  }
})

test('no file is left over, and each screen says what it shows', () => {
  assert.deepEqual(readdirSync(DIR).sort(), shots.flatMap((s) => [`${s.img}.webp`, `${s.img}-s.webp`]).sort())
  assert.equal(new Set(shots.map((s) => s.say)).size, shots.length)
  for (const { say, img } of shots) assert.ok(say.length > 15 && !/[.]$/.test(say), `${img}: ${say}`)
})
