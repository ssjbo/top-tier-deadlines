import { readFileSync, writeFileSync, existsSync, renameSync } from 'node:fs'
import { parse } from 'yaml'
import type { Conference, Round, Snapshot, Change } from '../src/model'
import { classify, mergeRounds, detect, timestamp } from './engine'
import { readFeed } from './feeds'
import { parseEventDates, placeLabel, hosts } from './venues'
import { modelsMeeting, modelsMeetingUrl } from './models-meeting'
import { fetchNetsoft } from './netsoft'
import { chesSchedule, chesSource, fetchChes } from './ches'
const cs: Conference[] = parse(readFileSync('data/conferences.yml', 'utf8'))
const [ds, ai, ccf, ches, netsoft] = await Promise.all([
  readFeed('ds', cs),
  readFeed('ai', cs),
  readFeed('ccf', cs),
  fetchChes(),
  fetchNetsoft(),
])
interface Override {
  id: string
  year: number
  slot: number
  timezone?: string
  abstract?: string | null
  paper?: string | null
  source: string
  url?: string
  label?: string
  event?: string
  place?: string
}
const overrides: Override[] = parse(readFileSync('data/overrides.yml', 'utf8'))
const now = new Date().toISOString()
const file = 'public/deadlines.json',
  log = 'public/changes.json'
const prev: Snapshot | null = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
const history: Change[] = existsSync(log) ? JSON.parse(readFileSync(log, 'utf8')) : []
for (const o of overrides)
  if (
    !cs.some((c) => c.id === o.id) ||
    !Number.isInteger(o.year) ||
    !Number.isInteger(o.slot) ||
    o.slot < 1 ||
    !/^https?:\/\//.test(o.source)
  )
    throw Error('Invalid override for ' + o.id)
const overrideSource = new Map(overrides.map((o) => [[o.id, o.year, o.slot].join('/'), o.source]))
const models = cs.find((c) => c.abbr === 'MODELS')!
const needsModels = (ccf.get(models.id) ?? []).some(
  (r) => r.year === 2027 && !parseEventDates(r.event).eventStart,
)
const modelsDates = needsModels ? await modelsMeeting() : null
const conferences = cs.map((c) => {
  let rounds = mergeRounds(ds.get(c.id) ?? [], ai.get(c.id) ?? [], ccf.get(c.id) ?? [])
  if (c.id === models.id && modelsDates)
    rounds = rounds.map((r) =>
      r.year === 2027 && !parseEventDates(r.event).eventStart
        ? { ...r, event: modelsDates, meetingSource: modelsMeetingUrl }
        : r,
    )
  if (c.abbr === 'NetSoft') rounds = mergeRounds(rounds, [netsoft])
  const cancelled = new Set<string>()
  if (c.abbr === 'CHES') {
    rounds = chesSchedule(ches, rounds)
    const officialSlots = new Set(rounds.filter((r) => r.year === 2027).map((r) => r.slot))
    for (const r of rounds) if (!officialSlots.has(r.slot)) cancelled.add('2027/' + r.slot)
  }
  for (const o of overrides.filter((o) => o.id === c.id)) {
    const old = rounds.find((r) => r.year === o.year && r.slot === o.slot)
    const r: Round = {
      ...old,
      year: o.year,
      slot: o.slot,
      label: o.label ?? old?.label ?? '',
      event: o.event ?? old?.event ?? '',
      place: o.place ?? old?.place ?? '',
      url: o.url ?? old?.url ?? c.url,
      source: o.source,
      abstract: o.abstract === undefined ? (old?.abstract ?? null) : timestamp(o.abstract, o.timezone),
      paper: o.paper === undefined ? (old?.paper ?? null) : timestamp(o.paper, o.timezone),
    }
    if (!r.paper && !r.abstract) cancelled.add(o.year + '/' + o.slot)
    rounds = mergeRounds([...rounds.filter((x) => x.year !== r.year || x.slot !== r.slot), r]).filter(
      (x) => x.paper || x.abstract,
    )
  }
  return classify(
    c,
    rounds.map((r) => {
      const dates = parseEventDates(r.event)
      const fallback =
        !dates.eventStart && r.eventStart && r.eventEnd
          ? parseEventDates(r.eventStart + ' – ' + r.eventEnd)
          : dates
      return { ...r, ...fallback, placeKo: placeLabel(r.place), hosts: hosts(r.place) }
    }),
    now,
    cancelled,
  )
})
console.log(
  Object.fromEntries(
    ['확정', '예상', '지남', '미정'].map((s) => [s, conferences.filter((c) => c.status === s).length]),
  ),
)
const unrecognisedPlaces = new Set(
  conferences.flatMap((c) =>
    c.rounds.filter((r) => r.placeKo && r.placeKo !== '온라인' && !r.hosts?.length).map((r) => r.place),
  ),
)
console.log('Unrecognised host locations:', [...unrecognisedPlaces].sort())
if (JSON.stringify(prev?.conferences) !== JSON.stringify(conferences)) {
  const changes = detect(prev?.conferences ?? [], conferences, now)
  for (const ch of changes) {
    if (ch.after) continue
    const manual = overrideSource.get([ch.id, ch.year, ch.slot].join('/'))
    if (manual) ch.source = manual
    else if (ch.id === 'S142' && ch.year === 2027) ch.source = chesSource
  }
  const save = (p: string, v: unknown) => writeFileSync(p + '.tmp', JSON.stringify(v, null, 2) + '\n')
  save(file, { collectedAt: now, conferences })
  save(log, [...history, ...changes])
  renameSync(log + '.tmp', log)
  renameSync(file + '.tmp', file)
  console.log('Snapshot updated. Deadline changes: ' + changes.length)
} else console.log('Unchanged. No files written.')
