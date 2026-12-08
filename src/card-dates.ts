import type { Entry, Round, Stamp } from './model'
import { zoned, serializeCalendar, DAY } from './time'
import { meetingDates } from './meeting'
export interface CardDate {
  kind: string
  title: string
  start: string
  stamp?: Stamp
  end?: string
  dateOnly?: boolean
  label: string
}
export function cardDates(r: Round | undefined, estimated: boolean): CardDate[] {
  if (!r) return []
  const list: CardDate[] = []
  for (const [key, title] of [
    ['abstract', '초록 마감'],
    ['paper', '논문 마감'],
    ['notification', '심사 결과 통지'],
    ['cameraReady', '최종본 마감'],
  ] as const) {
    const s = r[key]
    if (!s || (estimated && key !== 'abstract' && key !== 'paper')) continue
    if (s.assumed && (key === 'notification' || key === 'cameraReady')) {
      const start = s.local.slice(0, 10)
      list.push({ kind: key, title, start, dateOnly: true, label: publishedDay(start) })
    } else
      list.push({ kind: key, title: (estimated ? '예상 ' : '') + title, start: s.utc, stamp: s, label: zoned(s) })
  }
  if (r.eventStart)
    list.push({
      kind: 'meeting',
      title: '개최 기간',
      start: r.eventStart,
      end: r.eventEnd ?? r.eventStart,
      dateOnly: true,
      label: meetingDates(r),
    })
  return list
}
export function publishedDay(day: string) {
  const [year, month, date] = day.split('-').map(Number)
  return year + '년 ' + month + '월 ' + date + '일 (시각 미공개)'
}
export function milestoneCalendar(c: Entry, r: Round, d: CardDate, estimated: boolean, now = new Date()) {
  const utc = (s: string) => s.replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')
  const after = (s: string) =>
    new Date(Date.parse(s + 'T00:00:00Z') + DAY).toISOString().slice(0, 10).replaceAll('-', '')
  const name = (c.abbr + ' ' + d.title)
    .replaceAll('\\', '\\\\')
    .replaceAll(',', '\\,')
    .replaceAll(';', '\\;')
    .replaceAll('\n', '\\n')
  return serializeCalendar([
    'BEGIN:VEVENT',
    'UID:' + c.id + '-' + r.year + '-' + r.slot + '-' + d.kind + '-' + Number(estimated) + '@deadlines.local',
    'DTSTAMP:' + utc(now.toISOString()),
    ...(d.dateOnly
      ? ['DTSTART;VALUE=DATE:' + d.start.replaceAll('-', ''), 'DTEND;VALUE=DATE:' + after(d.end ?? d.start)]
      : ['DTSTART:' + utc(d.start), 'DURATION:PT1M']),
    'SUMMARY:' + name,
    'URL:' + r.url,
    'END:VEVENT',
  ])
}
export function downloadIcs(name: string, contents: string) {
  const url = URL.createObjectURL(new Blob([contents], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name + '.ics'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
