import { unzipSync, strFromU8 } from 'fflate'
import { parse } from 'yaml'
import type { Conference, Round } from '../src/model'
import { canonical, eligible } from '../src/model'
import { attachMilestones } from './milestones'
import { timestamp } from './engine'
const repos = {
  ccf: 'ccfddl/ccf-deadlines',
  ai: 'huggingface/ai-deadlines',
  ds: 'DS-Deadlines/DS-Deadlines.github.io',
}
export type Feed = Map<string, Round[]>
interface TimeLine {
  deadline?: string
  abstract_deadline?: string
  decision_deadline?: string
  comment?: string
}
interface Item {
  title: string
  description?: string
  full_name?: string
  year: number
  link: string
  timezone?: string
  place?: string
  city?: string
  country?: string
  date?: string
  start?: string
  end?: string
  venue?: string
  abstract_deadline?: string
  deadline?: string
  timeline?: TimeLine[]
  confs?: Item[]
  deadlines?: { type: string; date: string; timezone?: string; label?: string }[]
}
async function download(url: string) {
  const res = await fetch(url, { signal: AbortSignal.timeout(60000) })
  if (!res.ok) throw Error(url + ' returned ' + res.status)
  return res
}
export async function readFeed(kind: keyof typeof repos, cs: Conference[]): Promise<Feed> {
  const repo = repos[kind],
    branch = kind === 'ds' ? 'gh-pages' : 'main'
  const files: Record<string, string> = {}
  if (kind === 'ds')
    files['_data/conferences.yml'] = await (
      await download('https://raw.githubusercontent.com/' + repo + '/' + branch + '/_data/conferences.yml')
    ).text()
  else {
    const rx =
      kind === 'ccf'
        ? /^[^/]+\/conference\/[^/]+\/[^/]+\.yml$/
        : /^[^/]+\/src\/data\/conferences\/[^/]+\.yml$/
    const zip = unzipSync(
      new Uint8Array(
        await (
          await download('https://codeload.github.com/' + repo + '/zip/refs/heads/' + branch)
        ).arrayBuffer(),
      ),
      { filter: (f) => rx.test(f.name) },
    )
    for (const [path, buf] of Object.entries(zip).sort(([a], [b]) => a.localeCompare(b)))
      files[path.slice(path.indexOf('/') + 1)] = strFromU8(buf)
  }
  const names = new Map(cs.flatMap((c) => [c.abbr, ...c.aliases].map((n) => [canonical(n), c] as const)))
  const out: Feed = new Map()
  for (const [path, yaml] of Object.entries(files)) {
    const items: Item[] = parse(yaml)
    if (!Array.isArray(items)) throw Error('Invalid data in ' + path)
    for (const item of items) {
      const c = names.get(canonical(item.title))
      if (!c || !eligible(c.abbr, item.description ?? item.full_name ?? '')) continue
      for (const e of item.confs ?? [item]) {
        const source = 'https://github.com/' + repo + '/blob/' + branch + '/' + path
        const make = (t: TimeLine, slot: number, az = e.timezone, pz = e.timezone): Round => ({
          year: Number(e.year),
          slot,
          label: t.comment ?? '',
          paper: timestamp(t.deadline, pz),
          abstract: timestamp(t.abstract_deadline, az),
          source,
          url: /^https?:\/\//i.test(e.link) ? e.link : c.url,
          event: e.date || [e.start, e.end].filter(Boolean).join(' – '),
          ...(e.start && e.end && { eventStart: e.start, eventEnd: e.end }),
          place: e.place || [e.venue, e.city, e.country].filter(Boolean).join(', '),
        })
        let rows: Round[]
        if (kind === 'ai' && e.deadlines) {
          const papers = e.deadlines.filter((d) => ['paper', 'submission'].includes(d.type))
          const abstracts = e.deadlines.filter((d) => d.type === 'abstract')
          rows = papers.map((d, i) =>
            make(
              { deadline: d.date, abstract_deadline: abstracts[i]?.date, comment: d.label },
              i + 1,
              abstracts[i]?.timezone,
              d.timezone,
            ),
          )
          if (!papers.length)
            rows = abstracts.map((d, i) =>
              make({ abstract_deadline: d.date, comment: d.label }, i + 1, d.timezone),
            )
          for (const round of rows)
            if (round.paper || round.abstract) attachMilestones(round, e.deadlines, rows.length)
        } else
          rows = (e.timeline ?? [e]).map((t: TimeLine, i) => {
            const round = make(t, i + 1)
            const decision = timestamp(t.decision_deadline, e.timezone)
            if (decision && decision.utc >= (round.paper?.utc ?? round.abstract?.utc ?? ''))
              round.notification = { ...decision, source }
            return round
          })
        const result = out.get(c.id) ?? []
        for (const r of rows.filter((r) => r.paper || r.abstract)) {
          if (
            result.some(
              (x) =>
                x.year === r.year && x.paper?.utc === r.paper?.utc && x.abstract?.utc === r.abstract?.utc,
            )
          )
            continue
          while (result.some((x) => x.year === r.year && x.slot === r.slot)) r.slot++
          result.push(r)
        }
        if (result.length) out.set(c.id, result)
      }
    }
  }
  if (out.size < { ccf: 140, ai: 20, ds: 3 }[kind]) throw Error('Incomplete ' + kind + ' feed: ' + out.size)
  console.log(kind + ' matched ' + out.size + ' conferences')
  return out
}
