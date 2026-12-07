import { koreaDate } from './month'
import { DAY } from './time'
import type { Round } from './model'
export function deadlineBand(t: number | undefined, now: number) {
  if (t === undefined || !Number.isFinite(t) || t < now) return 'inactive'
  const left = t - now
  if (left <= 7 * DAY) return 'week'
  if (left <= 30 * DAY) return 'month'
  if (left <= 60 * DAY) return 'two-months'
  return 'later'
}
export function paperDeadline(round: Round | undefined, now: number) {
  const t = round?.paper ? Date.parse(round.paper.utc) : undefined
  const band = deadlineBand(t, now)
  if (t === undefined || !Number.isFinite(t)) return { band, text: '미정' }
  const days = Math.ceil(Math.abs(t - now) / DAY)
  const sameDate = koreaDate(t) === koreaDate(now)
  const text = t < now ? 'D+' + (sameDate ? 0 : days) : sameDate ? '오늘 (D-0)' : 'D-' + days
  return { band, text }
}
export function dueChip(round: Round | undefined, now: number, predicted = false, extra = '') {
  const { band, text } = paperDeadline(round, now)
  return (
    '<span class="due-chip ' +
    extra +
    (predicted ? ' predicted' : '') +
    '" data-band="' +
    band +
    '" aria-label="논문 마감 ' +
    text +
    '">' +
    text +
    '</span>'
  )
}
