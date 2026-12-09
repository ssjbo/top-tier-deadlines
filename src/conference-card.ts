import { cardDates } from './card-dates'
import { fieldTag } from './fields'
import { html, tier } from './helpers'
import { homepage } from './meeting'
import { openAttrs } from './conference-row'
import { deadlineDay, zoneDate, type Occurrence } from './time'
import type { Entry } from './model'
import { icon } from './icons'
export function conferenceCard(
  c: Entry,
  o: Occurrence | undefined,
  g: number,
  now: number,
  changed: boolean,
  starred: boolean,
) {
  const r = o?.r ?? c.announced,
    est = !!o?.estimated,
    attrs = openAttrs(c, r, est),
    dates = cardDates(r, est)
  const name = html(c.abbr) + (r ? ' ' + r.year : '')
  const dateRows = dates
    .map((d) => {
      const due = deadlineDay(d.stamp ?? d.start, now)
      const today = zoneDate(now)
      let text = due.text
      if (d.kind === 'meeting' && d.start <= today)
        text = (d.end ?? d.start) >= today ? '개최 중' : '개최 지남'
      return (
        '<li><div><b>' +
        d.title +
        '</b><span class="due-chip' +
        (est ? ' predicted' : '') +
        '" data-band="' +
        due.band +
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
    deadlineDay(r?.paper, now).band +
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
    html(r?.placeKo || '개최 정보 미정') +
    '</p><div class="card-tags">' +
    fieldTag(c.field) +
    tier(c.tier) +
    c.keywords
      .slice(0, 2)
      .map((k) => '<span class="keyword">' + html(k) + '</span>')
      .join('') +
    '</div><p class="card-status">' +
    (g < 4 ? '확정' : g === 4 ? '지난 회차 기준 예상' : g === 5 ? '마감 지남' : '일정 미정') +
    (c.ai45 ? ' <span class="ai-flag">AI 45종</span>' : '') +
    (changed ? ' <span class="changed">변경됨</span>' : '') +
    '</p>' +
    (dateRows
      ? '<ul class="card-dates">' + dateRows + '</ul>'
      : '<p class="unknown-date">투고 일정이 발표되면 표시합니다.</p>') +
    '</article>'
  )
}
