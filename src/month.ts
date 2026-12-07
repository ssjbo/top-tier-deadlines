import { DAY, type Occurrence } from './time'
export const koreaDate = (utc: number | string) =>
  new Date((typeof utc === 'number' ? utc : Date.parse(utc)) + 9 * 3600000).toISOString().slice(0, 10)
export function addMonths(month: string, offset: number) {
  const [y, m] = month.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1 + offset, 1)).toISOString().slice(0, 7)
}
export function monthRange(items: Occurrence[], today = koreaDate(Date.now()).slice(0, 7)) {
  let first = today,
    last = today
  for (const item of items) {
    const month = koreaDate(item.t).slice(0, 7)
    if (month < first) first = month
    if (month > last) last = month
  }
  const months: string[] = []
  for (let m = first; m <= last; m = addMonths(m, 1)) months.push(m)
  return months
}
export function daysInMonth(month: string) {
  const anchor = Date.parse(month + '-01T00:00:00Z')
  const count = (Date.parse(addMonths(month, 1) + '-01T00:00:00Z') - anchor) / DAY
  return Array.from({ length: count }, (_, i) => month + '-' + String(i + 1).padStart(2, '0'))
}
export const monthName = (m: string) => m.slice(0, 4) + '년 ' + Number(m.slice(5)) + '월'
export const dayName = (d: string) => Number(d.slice(5, 7)) + '월 ' + Number(d.slice(8)) + '일'
