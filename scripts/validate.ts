import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import type { Conference } from '../src/model'
import { readReference } from './pdf'
const cs: Conference[] = parse(readFileSync('data/conferences.yml', 'utf8'))
assert.equal(cs.length, 194)
assert.equal(new Set(cs.map((c) => c.abbr)).size, 194)
const fields = new Set(cs.map((c) => c.field))
assert.equal(fields.size, 18)
const planned: Record<string, string[]> = parse(readFileSync('scripts/fixtures/fields.yml', 'utf8'))
const assignments = Object.entries(planned).flatMap(([field, names]) => names.map((abbr) => [abbr, field]))
assert.equal(assignments.length, 194)
assert.deepEqual(
  new Map(assignments.map(([name, field]) => [name, field])),
  new Map(cs.map((c) => [c.abbr, c.field])),
)
const counts = [1, 2, 3, 4].map((t) => cs.filter((c) => c.tier === t).length)
assert.deepEqual(counts, [37, 44, 54, 59])
assert.equal(cs.filter((c) => c.ai45).length, 45)
cs.forEach((c, i) => {
  assert.equal(c.id, 'S' + String(i + 1).padStart(3, '0'))
  assert.equal(c.tier, i < 37 ? 1 : i < 81 ? 2 : i < 135 ? 3 : 4)
  assert.ok(
    c.field &&
      c.summary &&
      c.name &&
      c.keywords.length >= 4 &&
      c.keywords.length <= 8 &&
      Array.isArray(c.aliases),
  )
  assert.ok(/^https?:\/\//.test(c.url), c.abbr)
})
if (process.argv[2]) {
  const ref = readReference(process.argv[2])
  assert.deepEqual(
    cs.map(({ id, abbr, name, tier, ai45 }) => ({ id, abbr, name, tier, ai45 })),
    ref,
  )
  console.log('Original checked: codes, names, abbreviations, tiers, AI flags.')
}
console.log('194 unique conferences; tiers ' + counts.join('/') + '; AI 45; fields ' + fields.size)
