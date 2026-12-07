import type { Entry, Round } from './model'
export function homepage(c: Entry, r?: Round, estimated = false) {
  for (const value of [estimated ? '' : r?.url, c.url]) {
    try {
      const url = new URL(value ?? '')
      if (['https:', 'http:'].includes(url.protocol)) return url.href
    } catch {}
  }
  return ''
}
export function meetingDates(r: Round) {
  const parts = (s: string) => s.split('-').map(Number)
  const format = (s: string) => {
    const [y, m, d] = parts(s)
    return y + '년 ' + m + '월 ' + d + '일'
  }
  let date = r.eventStart ? format(r.eventStart) : ''
  if (date && r.eventEnd && r.eventEnd !== r.eventStart) {
    const [year, month, day] = parts(r.eventEnd)
    date +=
      '–' +
      (r.eventEnd.slice(0, 4) !== r.eventStart!.slice(0, 4)
        ? format(r.eventEnd)
        : (month !== parts(r.eventStart!)[1] ? month + '월 ' : '') + day + '일')
  }
  if (date && /to be confirmed|tentative/i.test(r.event)) date += ' (잠정)'
  return date
}
// An estimated round carries a meeting only when its venue was announced ahead of its deadlines.
export function meetingText(r?: Round) {
  if (!r) return '개최 정보 미정'
  const date = meetingDates(r)
  if (!date && !r.placeKo) return '개최 정보 미정'
  return [date || '개최일 미정', r.placeKo || '장소 미정'].join(', ')
}
