import type { Change, Entry } from './model'
import { html } from './helpers'
import { kindName, zoned } from './time'

// One finished collection run, as GitHub reports it.
export interface Run {
  start: string
  end: string
  url: string
}
export interface LogRow {
  time: string
  changes: Change[]
  url?: string
}
const MINUTE = 60000
// How many table lines one page of the log holds.
export const logPageSize = 5
// The deadline changes, newest first, each group under the collection run that recorded it.
// Runs that changed nothing are left out; the table pages through the rest.
export function updateLog(runs: Run[], changes: Change[]): LogRow[] {
  const groups = new Map<string, Change[]>()
  for (const ch of changes) groups.set(ch.at, [...(groups.get(ch.at) ?? []), ch])
  const rows: LogRow[] = []
  for (const run of runs) {
    const found: Change[] = []
    for (const [at, list] of groups) {
      const t = Date.parse(at)
      if (t >= Date.parse(run.start) - MINUTE && t <= Date.parse(run.end) + MINUTE) {
        found.push(...list)
        groups.delete(at)
      }
    }
    if (found.length) rows.push({ time: run.end, changes: found, url: run.url })
  }
  // A change recorded outside any listed run, such as one collected before the run list begins.
  for (const [at, list] of groups) rows.push({ time: at, changes: list })
  return rows.sort((a, b) => Date.parse(b.time) - Date.parse(a.time))
}
export function changeKind(ch: Change) {
  if (!ch.before) return { key: 'added', text: '추가' } as const
  if (!ch.after) return { key: 'withdrawn', text: '철회' } as const
  return Date.parse(ch.after.utc) > Date.parse(ch.before.utc)
    ? ({ key: 'extended', text: '연장' } as const)
    : ({ key: 'moved', text: '조정' } as const)
}
const short: Intl.DateTimeFormatOptions = {
  month: 'long',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
}
// One table line per change.
export function updateLogLines(rows: LogRow[], conferences: Entry[]) {
  const cell = (label: string, body: string, extra = '') =>
    '<td data-label="' + label + '"' + extra + '><span class="log-cell">' + body + '</span></td>'
  const when = (row: LogRow) => {
    const time = '<time datetime="' + html(row.time) + '">' + zoned(row.time) + '</time>'
    return row.url
      ? '<a class="log-run" title="GitHub 실행 기록 (새 탭)" target="_blank" rel="noopener noreferrer" href="' + html(row.url) + '">' + time + '</a>'
      : time
  }
  return rows.flatMap((row) =>
      row.changes.map((ch) => {
        const c = conferences.find((x) => x.id === ch.id)
        const kind = changeKind(ch)
        const stamp = (s: Change['after']) => (s ? zoned(s, short) : '')
        return (
          '<tr>' +
          cell('수집 시각', when(row)) +
          cell('변경', '<span class="log-kind" data-kind="' + kind.key + '">' + kind.text + '</span>') +
          cell(
            '학회',
            '<button type="button" class="log-open" data-open="' +
              html(ch.id) +
              '">' +
              html((c?.abbr ?? ch.id) + ' ' + ch.year) +
              '</button><small>' +
              kindName(ch.kind) +
              ' 마감</small>',
          ) +
          cell(
            '마감 시각',
            ch.before && ch.after
              ? '<s>' + stamp(ch.before) + '</s> → ' + stamp(ch.after)
              : ch.after
                ? stamp(ch.after)
                : '<s>' + stamp(ch.before) + '</s>',
          ) +
          '</tr>'
        )
      }),
  )
}
