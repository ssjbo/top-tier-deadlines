import type { Entry, Round, Stamp } from './model'
export const DAY = 86400000
export type Occurrence = {
  c: Entry
  r: Round
  stamp: Stamp
  kind: 'abstract' | 'paper'
  estimated: boolean
  t: number
}
export const kindName = (kind: 'abstract' | 'paper') => (kind === 'abstract' ? '초록' : '논문')
export function remaining(ms: number, clock = false) {
  if (ms <= 0) return '마감 지남'
  const s = Math.floor(ms / 1000),
    d = Math.floor(s / 86400),
    h = Math.floor(s / 3600) % 24,
    m = Math.floor(s / 60) % 60
  if (clock) return (d ? d + '일 ' : '') + [h, m, s % 60].map((n) => String(n).padStart(2, '0')).join(':')
  if (ms > 3 * DAY) return 'D-' + Math.ceil(ms / DAY)
  if (ms >= DAY) return d + '일 ' + h + '시간'
  return h + '시간 ' + m + '분'
}
export const kst = (
  time: string | number,
  options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  },
) => new Intl.DateTimeFormat('ko-KR', { ...options, timeZone: 'Asia/Seoul' }).format(new Date(time))
export function events(c: Entry): Occurrence[] {
  return [false, true]
    .flatMap((estimated) =>
      (estimated ? c.estimates : c.rounds).flatMap((r) =>
        (['abstract', 'paper'] as const).flatMap((kind) => {
          const stamp = r[kind]
          return stamp ? [{ c, r, kind, stamp, estimated, t: Date.parse(stamp.utc) }] : []
        }),
      ),
    )
    .sort((a, b) => a.t - b.t)
}
export function boundaries(now: number) {
  // Add calendar months from today's Korean date, clamping the last day of short months.
  const seoul = new Date(now + 9 * 3600000)
  const y = seoul.getUTCFullYear(),
    m = seoul.getUTCMonth(),
    day = seoul.getUTCDate()
  return Array.from(
    { length: 7 },
    (_, i) =>
      Date.UTC(y, m + 2 * i, Math.min(day, new Date(Date.UTC(y, m + 2 * i + 1, 0)).getUTCDate())) -
      9 * 3600000,
  )
}
export const groupNames = [
  '이번 주',
  '이번 달',
  '두 달 안',
  '그 뒤',
  '작년 기준 예상',
  '마감 지남',
  '일정 미정',
]
export function group(o: Occurrence | undefined, now: number) {
  if (!o) return 6
  if (o.t < now) return 5
  if (o.estimated) return 4
  const delta = o.t - now
  if (delta <= 7 * DAY) return 0
  if (delta <= 30 * DAY) return 1
  if (o.t < boundaries(now)[1]) return 2
  return 3
}
export function calendar(c: Entry, items: Occurrence[], now = new Date()) {
  const esc = (x: string) =>
    x.replaceAll('\\', '\\\\').replaceAll('\n', '\\n').replaceAll(',', '\\,').replaceAll(';', '\\;')
  const utc = (s: string) => s.replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Top Tier Deadlines//KO', 'CALSCALE:GREGORIAN']
  for (const e of items)
    lines.push(
      'BEGIN:VEVENT',
      'UID:' +
        c.id +
        '-' +
        e.r.year +
        '-' +
        e.r.slot +
        '-' +
        e.kind +
        '-' +
        Number(e.estimated) +
        '@deadlines.local',
      'DTSTAMP:' + utc(now.toISOString()),
      'DTSTART:' + utc(e.stamp.utc),
      'DURATION:PT1M',
      'SUMMARY:' + esc(c.abbr + ' ' + kindName(e.kind) + ' 마감' + (e.estimated ? ' (작년 기준 예상)' : '')),
      'DESCRIPTION:' + esc(e.stamp.local + ' ' + e.stamp.zone),
      'URL:' + e.r.url,
      'END:VEVENT',
    )
  lines.push('END:VCALENDAR')
  return (
    lines
      .map((l) => {
        let size = 0,
          out = ''
        for (const char of l) {
          const bytes = new TextEncoder().encode(char).length
          if (size + bytes > 74) {
            out += '\r\n '
            size = 1
          }
          out += char
          size += bytes
        }
        return out
      })
      .join('\r\n') + '\r\n'
  )
}
