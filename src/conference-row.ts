import { fieldTag } from './fields'
import type { Entry, Round } from './model'
import { html, tier } from './helpers'
import { deadlineDay, zoned, type Occurrence } from './time'
import { dueChip } from './paper-deadline'
import { homepage, meetingText } from './meeting'
import { icon } from './icons'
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
export function conferenceRow(
  c: Entry,
  o: Occurrence | undefined,
  g: number,
  now: number,
  changed: boolean,
  starred: boolean,
) {
  const r = o?.r ?? c.announced,
    estimated = !!o?.estimated
  const multi =
    r &&
    (r.slot > 1 || (estimated ? c.estimates : c.rounds).some((x) => x.year === r.year && x.slot !== r.slot))
  const dates = (['paper', 'abstract'] as const).flatMap((k) => {
    const s = r?.[k]
    return s
      ? [
          '<span class="fact-' +
            k +
            '">' +
            icon(k) +
            '<b>' +
            (k === 'paper' ? '논문 마감' : '초록 마감') +
            '</b> ' +
            (estimated ? '예상 ' : '') +
            '<time datetime="' +
            html(s.utc) +
            '">' +
            zoned(s, dateOpts) +
            '</time></span>',
        ]
      : []
  })
  const meeting = meetingText(r)
  const status = g < 4 ? '확정' : g === 4 ? '지난 회차 기준 예상' : g === 5 ? '지남' : '미정'
  return (
    '<article class="conf-row" data-band="' +
    deadlineDay(r?.paper, now).band +
    '" id="row-' +
    c.id +
    '"><div class="row-head">' +
    dueChip(r?.paper, now, estimated, 'when') +
    '<button class="row-main" ' +
    openAttrs(c, r, estimated) +
    ' aria-label="' +
    html([c.abbr, r?.year, 'T' + c.tier, c.field, '상세 보기'].filter(Boolean).join(' ')) +
    '"><strong>' +
    html(c.abbr) +
    (r ? ' ' + r.year : '') +
    '</strong>' +
    tier(c.tier) +
    fieldTag(c.field) +
    '' +
    (multi ? '<span class="round-name">' + r.slot + '차 투고</span>' : '') +
    '</button><span class="row-status">' +
    (c.ai45 ? '<span class="ai-flag">AI 45종</span>' : '') +
    '<span class="state-name">' +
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
    '<span class="fact-meeting">' +
    icon('pin') +
    (meeting === '개최 정보 미정' ? '' : '<b>개최</b> ') +
    html(meeting) +
    '</span>' +
    homeLink(c, r, estimated) +
    '</div></article>'
  )
}
