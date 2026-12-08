import { DateTime } from 'luxon'
import type { Conference, Entry, Round, Stamp, Change } from '../src/model'
import { parseEventDates, placeLabel } from './venues'
const zones: Record<string, string> = { AoE: 'UTC-12', PT: 'America/Los_Angeles', PST: 'UTC-8', PDT: 'UTC-7' }
export function timestamp(input?: string | null, zone?: string): Stamp | null {
  if (input == null || /^(TBD|TBA|TBC|Unknown|)$/i.test(input.trim())) return null
  const assumed = /^\d{4}-\d\d-\d\d$/.test(input)
  const local = assumed ? input + ' 23:59:00' : input.trim().replace('T', ' ')
  const original = assumed ? 'AoE' : zone?.trim()
  if (!original) throw Error('Missing timezone: ' + input)
  const dt = DateTime.fromISO(local.replace(' ', 'T'), {
    zone: zones[original] ?? original.replace(/^GMT/, 'UTC'),
    setZone: true,
  })
  if (!dt.isValid) throw Error('Invalid date or timezone: ' + input + ' ' + original)
  return { utc: dt.toUTC().toISO()!, local, zone: original, ...(assumed && { assumed: true }) }
}
export function nextYear(s: Stamp | null, years = 1): Stamp | null {
  if (!s) return null
  const local = DateTime.fromISO(s.utc, { zone: zones[s.zone] ?? s.zone.replace(/^GMT/, 'UTC') })
    .plus({ years })
    .toFormat('yyyy-MM-dd HH:mm:ss')
  return { ...timestamp(local, s.zone)!, ...(s.assumed && { assumed: true }) }
}
export const roundTime = (r: Round) => r.paper?.utc ?? r.abstract!.utc
// Inputs have ascending priority. Each independent submission round has its own slot.
export function mergeRounds(...feeds: Round[][]) {
  const rounds = new Map<string, Round>()
  for (const list of feeds)
    for (const r of list) {
      const key = r.year + '/' + r.slot
      const old = rounds.get(key)
      const merged = { ...r }
      if (old && !placeLabel(r.place) && placeLabel(old.place)) merged.place = old.place
      if (
        old &&
        !parseEventDates(r.event).eventStart &&
        !r.eventStart &&
        (old.eventStart || parseEventDates(old.event).eventStart)
      ) {
        merged.event = old.event
        merged.eventStart = old.eventStart
        merged.eventEnd = old.eventEnd
      }
      if (
        old &&
        ((r.paper?.utc && old.paper?.utc === r.paper.utc) ||
          (r.abstract?.utc && old.abstract?.utc === r.abstract.utc))
      ) {
        for (const kind of ['notification', 'cameraReady'] as const)
          if (!merged[kind] && old[kind]) merged[kind] = old[kind]
      }
      rounds.set(key, merged)
    }
  return [...rounds.values()].sort((a, b) => a.year - b.year || a.slot - b.slot)
}
export function classify(c: Conference, all: Round[], now: string, cancelled = new Set<string>()): Entry {
  const latest = Math.max(...all.map((r) => r.year))
  const rounds = all.filter((r) => r.year >= latest - 1 || roundTime(r) >= now)
  const future = rounds.filter((r) => roundTime(r) >= now)
  const estimates: Round[] = []
  // A biennial conference is forecast two years on; one without a fixed cycle is not forecast at all.
  const step = c.every ?? 1
  if (!future.length && step > 0) {
    // The most recent observed deadline of each round is shifted only once, by one cycle.
    const bySlot = new Map(rounds.map((r) => [r.slot, r]))
    for (const r of bySlot.values()) {
      const year = r.year + step
      if (year < latest || cancelled.has(year + '/' + r.slot)) continue
      const est = {
        ...r,
        year,
        abstract: nextYear(r.abstract, step),
        paper: nextYear(r.paper, step),
        notification: undefined,
        cameraReady: undefined,
        event: '',
        place: '',
        eventStart: null,
        eventEnd: null,
        placeKo: '',
        hosts: [],
        meetingSource: undefined,
        url: c.url,
      }
      if (roundTime(est) >= now) estimates.push(est)
    }
  }
  return {
    ...c,
    rounds,
    estimates,
    status: future.length ? '확정' : estimates.length ? '예상' : rounds.length ? '지남' : '미정',
  }
}
export function detect(previous: Entry[], next: Entry[], at: string): Change[] {
  const changes: Change[] = []
  for (const c of next) {
    const old = previous.find((x) => x.id === c.id)
    if (!old) continue
    const years = new Set(c.rounds.map((r) => r.year))
    const prev = old.rounds.filter((r) => years.has(r.year) || roundTime(r) >= at)
    const unmatched = new Set(prev)
    const paired = new Map<Round, Round>()
    // A feed may insert a cycle before another. Reserve unchanged rounds first.
    for (const match of [
      (a: Round, b: Round) => a.paper?.utc === b.paper?.utc && a.abstract?.utc === b.abstract?.utc,
      (a: Round, b: Round) => !!a.label && a.label === b.label,
      (a: Round, b: Round) => a.slot === b.slot,
    ])
      for (const b of c.rounds) {
        if (paired.has(b)) continue
        const a = [...unmatched].find((r) => r.year === b.year && match(r, b))
        if (a) {
          paired.set(b, a)
          unmatched.delete(a)
        }
      }
    const compare = (a: Round | undefined, b: Round | undefined) => {
      const { year, slot, source } = (b ?? a)!
      for (const kind of ['abstract', 'paper'] as const) {
        const before = a?.[kind] ?? null,
          after = b?.[kind] ?? null
        if (before?.utc !== after?.utc)
          changes.push({ id: c.id, year, slot, kind, before, after, at, source })
      }
    }
    for (const b of c.rounds) compare(paired.get(b), b)
    for (const a of unmatched) compare(a, undefined)
  }
  return changes
}
