import { DAY, zoneDate, type Occurrence } from './time'
export function addMonths(month: string, offset: number) {
  const [y, m] = month.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1 + offset, 1)).toISOString().slice(0, 7)
}
// The calendar runs from January of the current year to the last known deadline; earlier years are left out.
export function monthRange(items: Occurrence[], today = zoneDate(Date.now()).slice(0, 7)) {
  const floor = today.slice(0, 4) + '-01'
  let first = today,
    last = today
  for (const item of items) {
    const month = zoneDate(item.stamp).slice(0, 7)
    if (month < first) first = month
    if (month > last) last = month
  }
  if (first < floor) first = floor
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
