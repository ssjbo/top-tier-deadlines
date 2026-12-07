import type { Entry, Round, Stamp } from './model'
export const DAY = 86400000
const KST_OFFSET = 9 * 3600000
const koreaDayNumber = (instant: number) => Math.floor((instant + KST_OFFSET) / DAY)
export const nextKoreaMidnight = (now: number) => (koreaDayNumber(now) + 1) * DAY - KST_OFFSET

export function deadlineDay(target: number | string | undefined, now: number) {
  // A date without a published time stays current for its entire Korean calendar day.
  let instant = target
  if (typeof target === 'string')
    instant = Date.parse(target.length === 10 ? target + 'T23:59:59.999+09:00' : target)
  if (typeof instant !== 'number' || !Number.isFinite(instant))
    return { band: 'inactive', text: '미정' } as const
  const days = koreaDayNumber(instant) - koreaDayNumber(now)
  if (instant < now) return { band: 'inactive', text: days === 0 ? '마감됨' : 'D+' + Math.abs(days) } as const
  const band = days <= 7 ? 'week' : days <= 30 ? 'month' : days <= 60 ? 'two-months' : 'later'
  return { band, text: days === 0 ? '오늘' : 'D-' + days } as const
}

export type Occurrence = {
  c: Entry
  r: Round
  stamp: Stamp
  kind: 'abstract' | 'paper'
  estimated: boolean
  t: number
}
export const kindName = (kind: 'abstract' | 'paper') => (kind === 'abstract' ? '초록' : '논문')
export function remaining(ms: number, clock = false, now = Date.now()) {
  if (ms <= 0) return '마감 지남'
  const s = Math.floor(ms / 1000),
    d = Math.floor(s / 86400),
    h = Math.floor(s / 3600) % 24,
    m = Math.floor(s / 60) % 60
  if (clock) return (d ? d + '일 ' : '') + [h, m, s % 60].map((n) => String(n).padStart(2, '0')).join(':')
  if (ms > 3 * DAY) return deadlineDay(now + ms, now).text
  if (ms >= DAY) return d + '일 ' + h + '시간'
  return h + '시간 ' + m + '분'
}
const formatters = new Map<string, Intl.DateTimeFormat>()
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
) => {
  const key = JSON.stringify(options)
  let formatter = formatters.get(key)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('ko-KR', { ...options, timeZone: 'Asia/Seoul' })
    formatters.set(key, formatter)
  }
  return formatter.format(new Date(time))
}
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
// With the next meeting announced, a past round no longer stands for the conference.
export function displayedOccurrence(items: Occurrence[], now: number, announced = false) {
  return (
    items.find((o) => !o.estimated && o.t >= now) ??
    items.find((o) => o.t >= now) ??
    (announced ? undefined : items.findLast((o) => !o.estimated))
  )
}
export function twoMonthsFrom(now: number) {
  const d = new Date(now + 9 * 3600000),
    y = d.getUTCFullYear(),
    m = d.getUTCMonth() + 2
  return Date.UTC(y, m, Math.min(d.getUTCDate(), new Date(Date.UTC(y, m + 1, 0)).getUTCDate())) - 9 * 3600000
}
export const groupNames = [
  '이번 주',
  '이번 달',
  '두 달 안',
  '두 달 이후',
  '작년 기준 예상',
  '마감 지남',
  '일정 미정',
]
export function group(o: Occurrence | undefined, now: number) {
  if (!o) return 6
  if (o.t < now) return 5
  if (o.estimated) return 4
  const { band } = deadlineDay(o.t, now)
  if (band === 'week') return 0
  if (band === 'month') return 1
  if (o.t < twoMonthsFrom(now)) return 2
  return 3
}
export function calendar(c: Entry, items: Occurrence[], now = new Date()) {
  const esc = (x: string) =>
    x.replaceAll('\\', '\\\\').replaceAll('\n', '\\n').replaceAll(',', '\\,').replaceAll(';', '\\;')
  const utc = (s: string) => s.replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')
  const lines: string[] = []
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
  return serializeCalendar(lines)
}
export function serializeCalendar(events: string[]) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Top Tier Deadlines//KO',
    'CALSCALE:GREGORIAN',
    ...events,
    'END:VCALENDAR',
  ]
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
