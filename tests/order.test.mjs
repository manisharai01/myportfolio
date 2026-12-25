import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ALSO, LAB, WORK } from '../src/data/content.js'

test('live work comes first, and what never launched comes last', () => {
  const ranks = {
    WORK: WORK.map((w) => (/^Live/.test(w.status) ? 0 : /not launched/i.test(w.status) ? 2 : 1)),
    ALSO: ALSO.map((a) => ['live', 'internal', 'unlaunched'].indexOf(a.status)),
    LAB: LAB.map((l) => (l.live ? 0 : 1)),
  }
  for (const [list, order] of Object.entries(ranks)) {
    assert.ok(!order.includes(-1), `${list}: a status that isn't known`)
    assert.deepEqual(order, order.toSorted(), list)
  }
})
