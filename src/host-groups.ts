import type { Entry, Round } from './model'
import type { Occurrence } from './time'
import { koreaDate } from './month'
export type HostEdition = { c: Entry; r?: Round; estimated: boolean }
export function hostEditions(entries: Entry[], occurrences: Occurrence[], month: string) {
  const byConference = new Map<string, Occurrence[]>()
  for (const o of occurrences) {
    const bucket = byConference.get(o.c.id) ?? []
    bucket.push(o)
    byConference.set(o.c.id, bucket)
  }
  const editions: HostEdition[] = []
  const now = Date.now()
  for (const c of entries) {
    const items = byConference.get(c.id) ?? []
    if (month) {
      const seen = new Set<Round>()
      for (const o of items)
        if (koreaDate(o.t).startsWith(month) && !seen.has(o.r)) {
          seen.add(o.r)
          editions.push({ c, r: o.r, estimated: o.estimated })
        }
    } else {
      const future = items.filter((o) => o.t >= now)
      const o = future.find((o) => !o.estimated) ?? future[0] ?? items.filter((o) => !o.estimated).at(-1)
      editions.push({ c, r: o?.r, estimated: !!o?.estimated })
    }
  }
  return editions
}
export function byHost(editions: HostEdition[]) {
  const countries = new Map<string, HostEdition[]>(),
    known = new Set<string>(),
    online = new Set<string>(),
    ids = new Set<string>()
  for (const e of editions) {
    ids.add(e.c.id)
    if (e.estimated || !e.r) continue
    if (e.r.placeKo === '온라인') online.add(e.c.id)
    for (const code of new Set(e.r.hosts?.map((h) => h.code))) {
      known.add(e.c.id)
      const local = countries.get(code) ?? []
      local.push(e)
      countries.set(code, local)
    }
  }
  return {
    countries,
    known,
    online,
    missing: new Set([...ids].filter((id) => !known.has(id) && !online.has(id))),
  }
}
