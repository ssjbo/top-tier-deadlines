import type { Entry, Round } from './model'
import { html, tier } from './helpers'
import { DAY, kst, remaining, type Occurrence } from './time'
import { koreaDate } from './month'
import { homepage, meetingText } from './meeting'
export function homeLink(c: Entry, r?: Round, estimated = false) {
  const url = homepage(c, r, estimated)
  return url
    ? '<a class="home-link" href="' +
        html(url) +
        '" target="_blank" rel="noopener noreferrer" aria-label="' +
        html(c.abbr + ' 홈페이지 (새 탭)') +
        '">홈페이지</a>'
    : ''
}
export function openAttrs(c: Entry, r?: Round, estimated = false) {
  return (
    'data-open="' +
    html(c.id) +
    '"' +
    (r
      ? ' data-year="' + r.year + '" data-slot="' + r.slot + '" data-estimate="' + Number(estimated) + '"'
      : '')
  )
}
const dateOpts: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
}
export function rowClock(o: Occurrence | undefined, now: number) {
  if (!o) return '미정'
  if (o.t <= now) return '마감 지남'
  if (koreaDate(o.t) === koreaDate(now)) return '오늘'
  if (o.t - now < DAY) return remaining(o.t - now)
  return 'D-' + Math.round((Date.parse(koreaDate(o.t)) - Date.parse(koreaDate(now))) / DAY)
}
export function conferenceRow(
  c: Entry,
  o: Occurrence | undefined,
  g: number,
  now: number,
  changed: boolean,
  starred: boolean,
) {
  const r = o?.r,
    estimated = !!o?.estimated
  const multi =
    r &&
    (r.slot > 1 || (estimated ? c.estimates : c.rounds).some((x) => x.year === r.year && x.slot !== r.slot))
  const dates = (['paper', 'abstract'] as const).flatMap((k) => {
    const s = r?.[k]
    return s
      ? [
          '<span><b>' +
            (k === 'paper' ? '논문 마감' : '초록 마감') +
            '</b> ' +
            (estimated ? '예상 ' : '') +
            '<time datetime="' +
            html(s.utc) +
            '">' +
            kst(s.utc, dateOpts) +
            '</time></span>',
        ]
      : []
  })
  const meeting = meetingText(r, estimated)
  const status = g < 4 ? '확정' : g === 4 ? '작년 기준 예상' : g === 5 ? '지남' : '미정'
  return (
    '<article class="conf-row" id="row-' +
    c.id +
    '"><div class="row-head">' +
    '<span class="when' +
    (o && o.t >= now && o.t - now <= 7 * DAY ? ' soon' : '') +
    '">' +
    rowClock(o, now) +
    '</span>' +
    '<button class="row-main" ' +
    openAttrs(c, r, estimated) +
    ' aria-label="' +
    html(c.abbr + ' 상세 보기') +
    '"><strong>' +
    html(c.abbr) +
    (r ? ' ' + r.year : '') +
    '</strong></button>' +
    tier(c.tier) +
    '<span class="field-name">' +
    html(c.field) +
    '</span>' +
    (multi ? '<span class="round-name">' + r.slot + '차 투고</span>' : '') +
    '<span class="row-status">' +
    (c.ai45 ? '<span>AI 45종</span>' : '') +
    '<span>' +
    status +
    '</span>' +
    (changed ? '<span class="changed">변경됨</span>' : '') +
    '</span>' +
    '<button class="star" data-star="' +
    c.id +
    '" aria-pressed="' +
    starred +
    '" aria-label="' +
    html(c.abbr + ' 즐겨찾기') +
    '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.8 2.8 5.9 6.5.9-4.7 4.7 1.1 6.5-5.7-3.1-5.7 3.1 1.1-6.5-4.7-4.7 6.5-.9z"/></svg></button></div>' +
    '<p class="full-name" lang="en">' +
    html(c.name) +
    '</p><div class="row-facts">' +
    dates.join('') +
    '<span>' +
    (meeting === '개최 정보 미정' ? '' : '<b>개최</b> ') +
    html(meeting) +
    '</span>' +
    homeLink(c, r, estimated) +
    '</div></article>'
  )
}
