import type { Entry, Round, Stamp } from './model'
export const DAY = 86400000
const HOUR = 3600000
// The reference zone every date, D-day and calendar cell is read in. 'aoe' shows each deadline in the
// zone its source published and reads everything else as Anywhere on Earth (UTC-12).
export const zoneNames = {
  kst: '한국 표준시 (KST, UTC+9)',
  utc: '협정 세계시 (UTC)',
  aoe: '학회 기준 (AoE / 원본)',
}
export type Zone = keyof typeof zoneNames
let zone: Zone = 'kst'
export const currentZone = () => zone
export function setZone(next: string | null | undefined) {
  zone = next && Object.hasOwn(zoneNames, next) ? (next as Zone) : 'kst'
  return zone
}
export type Moment = Stamp | number | string
const isStamp = (m: unknown): m is Stamp => typeof m === 'object' && m !== null
const stampOffset = (s: Stamp) => Date.parse(s.local.replace(' ', 'T') + 'Z') - Date.parse(s.utc)
export const zoneOffset = (s?: Moment | null) =>
  zone === 'kst' ? 9 * HOUR : zone === 'utc' ? 0 : isStamp(s) ? stampOffset(s) : -12 * HOUR
export const zoneLabel = (s?: Moment | null) =>
  zone === 'kst' ? 'KST' : zone === 'utc' ? 'UTC' : isStamp(s) ? s.zone : 'AoE'
const instantOf = (m: Moment) => (isStamp(m) ? Date.parse(m.utc) : typeof m === 'number' ? m : Date.parse(m))
const dayNumber = (instant: number, offset: number) => Math.floor((instant + offset) / DAY)
export const zoneDate = (m: Moment) => new Date(instantOf(m) + zoneOffset(m)).toISOString().slice(0, 10)
export const nextMidnight = (now: number) => (dayNumber(now, zoneOffset()) + 1) * DAY - zoneOffset()

export function deadlineDay(target: Moment | null | undefined, now: number) {
  // A date without a published time stays current for its entire calendar day in the reference zone.
  const offset = zoneOffset(target)
  let instant: number | undefined
  if (typeof target === 'string' && target.length === 10)
    instant = Date.parse(target + 'T23:59:59.999Z') - offset
  else if (target != null) instant = instantOf(target)
  if (typeof instant !== 'number' || !Number.isFinite(instant))
    return { band: 'inactive', text: '미정' } as const
  const days = dayNumber(instant, offset) - dayNumber(now, offset)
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
// A time in the reference zone. Outside Korean time it carries its zone, since zones can differ per deadline.
export const zoned = (
  time: Moment,
  options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  },
  tagged = zone !== 'kst',
) => {
  const key = JSON.stringify(options)
  let formatter = formatters.get(key)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('ko-KR', { ...options, timeZone: 'UTC' })
    formatters.set(key, formatter)
  }
  return formatter.format(new Date(instantOf(time) + zoneOffset(time))) + (tagged ? ' ' + zoneLabel(time) : '')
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
export function twoMonthsFrom(now: number, offset = zoneOffset()) {
  const d = new Date(now + offset),
    y = d.getUTCFullYear(),
    m = d.getUTCMonth() + 2
  return Date.UTC(y, m, Math.min(d.getUTCDate(), new Date(Date.UTC(y, m + 1, 0)).getUTCDate())) - offset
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
  const { band } = deadlineDay(o.stamp, now)
  if (band === 'week') return 0
  if (band === 'month') return 1
  if (o.t < twoMonthsFrom(now, zoneOffset(o.stamp))) return 2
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
