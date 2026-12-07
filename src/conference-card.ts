import { koreaDate } from './month'
import { cardDates } from './card-dates'
import { fieldTag } from './fields'
import { html, tier } from './helpers'
import { homepage } from './meeting'
import { openAttrs } from './conference-row'
import { paperDeadline, deadlineBand } from './paper-deadline'
import { DAY, type Occurrence } from './time'
import type { Entry } from './model'
const paths = {
  home: 'M14 4h6v6m0-6L10 14M10 5H5v14h14v-5',
  star: 'm12 3 2.8 5.7 6.3.9-4.5 4.4 1.1 6.2-5.7-3-5.7 3 1.1-6.2L3 9.6l6.3-.9z',
  pin: 'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Zm-5 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  calendar: 'M4 6h16v14H4zM8 3v6m8-6v6M4 11h16m-8 2v5m-2.5-2.5h5',
}
export const icon = (key: keyof typeof paths) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  paths[key] +
  '"/></svg>'
export function conferenceCard(
  c: Entry,
  o: Occurrence | undefined,
  g: number,
  now: number,
  changed: boolean,
  starred: boolean,
) {
  const r = o?.r,
    est = !!o?.estimated,
    attrs = openAttrs(c, r, est),
    dates = cardDates(r, est)
  const name = html(c.abbr) + (r ? ' ' + r.year : '')
  const dateRows = dates
    .map((d) => {
      const paperTime = Date.parse(d.start)
      const target = d.dateOnly ? Date.parse(d.start + 'T00:00:00Z') : paperTime
      const today = d.dateOnly ? Date.parse(koreaDate(now) + 'T00:00:00Z') : now
      const band = deadlineBand(target, today)
      const running =
        d.kind === 'meeting' && d.start <= koreaDate(now) && (d.end ?? d.start) >= koreaDate(now)
      const text = running
        ? '개최 중'
        : target < today
          ? d.kind === 'meeting'
            ? '개최 지남'
            : '마감됨'
          : target === today
            ? '오늘 (D-0)'
            : 'D-' + Math.ceil((target - today) / DAY)
      return (
        '<li><div><b>' +
        d.title +
        '</b><span class="due-chip' +
        (est ? ' predicted' : '') +
        '" data-band="' +
        band +
        '">' +
        text +
        '</span></div><time datetime="' +
        html(d.start) +
        '">' +
        html(d.label) +
        '</time><button type="button" class="icon-button event-ics" data-ics="' +
        d.kind +
        '" aria-label="' +
        name +
        ' ' +
        d.title +
        ' 캘린더에 추가">' +
        icon('calendar') +
        '</button></li>'
      )
    })
    .join('')
  return (
    '<article class="conf-row conf-card" id="row-' +
    c.id +
    '" data-band="' +
    paperDeadline(r, now).band +
    '"><header><button class="row-main" ' +
    attrs +
    '>' +
    name +
    '</button><a class="home-link icon-button" target="_blank" rel="noopener noreferrer" href="' +
    html(homepage(c, r, est)) +
    '" aria-label="' +
    html(c.abbr) +
    ' 홈페이지 (새 탭)">' +
    icon('home') +
    '</a><button class="star icon-button" data-star="' +
    c.id +
    '" aria-pressed="' +
    starred +
    '" aria-label="' +
    html(c.abbr) +
    ' 즐겨찾기">' +
    icon('star') +
    '</button></header><p class="full-name" lang="en" title="' +
    html(c.name) +
    '">' +
    html(c.name) +
    '</p><p class="card-place">' +
    icon('pin') +
    html((!est && r?.placeKo) || '개최 정보 미정') +
    '</p><div class="card-tags">' +
    fieldTag(c.field) +
    tier(c.tier) +
    c.keywords
      .slice(0, 2)
      .map((k) => '<span class="keyword">' + html(k) + '</span>')
      .join('') +
    '</div><p class="card-status">' +
    (g < 4 ? '확정' : g === 4 ? '작년 기준 예상' : g === 5 ? '마감 지남' : '일정 미정') +
    (c.ai45 ? ' <span class="ai-flag">AI 45종</span>' : '') +
    (changed ? ' <span class="changed">변경됨</span>' : '') +
    '</p>' +
    (dateRows
      ? '<ul class="card-dates">' + dateRows + '</ul>'
      : '<p class="unknown-date">투고 일정이 발표되면 표시합니다.</p>') +
    '</article>'
  )
}
