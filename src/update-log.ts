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
  // How many collections in a row this line stands for; more than one only when none of them changed a deadline.
  runs: number
  changes: Change[]
  url?: string
}
const MINUTE = 60000
// Lines up collection runs with the deadline changes they recorded, newest first.
// Runs that changed nothing fold into one line, so a quiet week does not push the changes off the table.
export function updateLog(runs: Run[], changes: Change[], snapshotAt: string, limit = 8): LogRow[] {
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
    rows.push({ time: run.end, runs: 1, changes: found, url: run.url })
  }
  // A change recorded outside any listed run, such as one collected before the run list begins.
  for (const [at, list] of groups) rows.push({ time: at, runs: 1, changes: list })
  if (rows.every((r) => Date.parse(r.time) < Date.parse(snapshotAt) - MINUTE))
    rows.push({ time: snapshotAt, runs: 1, changes: [] })
  rows.sort((a, b) => Date.parse(b.time) - Date.parse(a.time))
  const folded: LogRow[] = []
  for (const row of rows) {
    const last = folded.at(-1)
    if (last && !last.changes.length && !row.changes.length) last.runs++
    else folded.push({ ...row })
  }
  return folded.slice(0, limit)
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
export function updateLogMarkup(rows: LogRow[], conferences: Entry[]) {
  const cell = (label: string, body: string, extra = '') =>
    '<td data-label="' + label + '"' + extra + '><span class="log-cell">' + body + '</span></td>'
  const when = (row: LogRow) => {
    const time = '<time datetime="' + html(row.time) + '">' + zoned(row.time) + '</time>'
    return (
      (row.url
        ? '<a class="log-run" title="GitHub 실행 기록 (새 탭)" target="_blank" rel="noopener noreferrer" href="' + html(row.url) + '">' + time + '</a>'
        : time) + (row.runs > 1 ? '<small>외 ' + (row.runs - 1) + '회</small>' : '')
    )
  }
  return rows
    .flatMap((row) => {
      if (!row.changes.length)
        return [
          '<tr>' +
            cell('수집 시각', when(row)) +
            cell('변경', '<span class="log-kind" data-kind="none">변경 없음</span>') +
            cell('학회', '—', ' class="log-empty"') +
            cell('마감 시각', '—', ' class="log-empty"') +
            '</tr>',
        ]
      return row.changes.map((ch) => {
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
      })
    })
    .join('')
}
