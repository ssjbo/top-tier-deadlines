import { publishedDay } from './card-dates'
import { fieldTag } from './fields'
import type { Entry, Change } from './model'
import { DAY, calendar, currentZone, events, zoned, kindName } from './time'
import { homeLink } from './conference-row'
import { dueChip } from './paper-deadline'
import { meetingText } from './meeting'
import { $, html, link, sourceName, tier } from './helpers'
import { fieldColors } from './fields'
import marks from './logos.json'
type Mark = { src: string; ratio: number; dark?: boolean }
const icons = {
  pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
  topic:
    '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H11l9 9-7 7-9-9z"/><circle cx="8.3" cy="8.3" r="1.2" fill="currentColor" stroke="none"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  history: '<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4.5v4h4"/><path d="M12 8v4.2l2.8 1.8"/>',
  source:
    '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
}
const icon = (name: keyof typeof icons) =>
  '<svg class="detail-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  icons[name] +
  '</svg>'
// The conference's own mark, loaded from its own site; the abbreviation stands in when there is none or it fails to load.
function markTile(c: Entry) {
  const m = (marks as Record<string, Mark>)[c.id]
  const letters = c.abbr.replace(/[^A-Za-z0-9&]/g, '').slice(0, 5)
  return (
    '<div class="detail-mark' +
    (m ? ' has-logo' + (m.ratio > 1.4 ? ' wide' : '') + (m.dark ? ' dark' : '') : '') +
    '" data-field-color="' +
    (fieldColors.get(c.field) ?? 'slate') +
    '" data-letters="' +
    letters.length +
    '" aria-hidden="true"><span>' +
    html(letters) +
    '</span>' +
    (m
      ? '<img src="' +
        html(m.src) +
        '" alt="" width="' +
        Math.round(48 * Math.min(m.ratio, 3.6)) +
        '" height="48" decoding="async" referrerpolicy="no-referrer">'
      : '') +
    '</div>'
  )
}
const dialog = () => $<HTMLDialogElement>('detail')
type Selection = { year: number; slot: number; estimated: boolean }
let selected: Selection | undefined
let active = '',
  restore: HTMLElement | null = null
export function changeText(c: Entry, ch: Change) {
  const val = (s: Change['after']) =>
    s
      ? zoned(s, { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      : ''
  const head = c.abbr + ' ' + kindName(ch.kind) + ' 마감'
  if (!ch.before) return head + '이 ' + val(ch.after) + '에 추가됐습니다.'
  if (!ch.after) return head + '이 철회됐습니다. 이전 일정은 ' + val(ch.before) + '입니다.'
  return head + '이 ' + val(ch.before) + '에서 ' + val(ch.after) + '로 바뀌었습니다.'
}
export function showDetails(c: Entry, history: Change[], at: string, lastCheck = at, choice?: Selection) {
  const opening = !dialog().open
  if (opening) restore = document.activeElement as HTMLElement
  active = c.id
  selected = choice
  const now = Date.now(),
    all = events(c),
    upcoming = all.filter((o) => o.t >= now)
  const section = (title: string, body: string, sign: keyof typeof icons) =>
    '<section><h3>' + icon(sign) + title + '</h3>' + body + '</section>'
  const printRounds = (rows: Entry['rounds'], expected = false) =>
    rows
      .map((r) => {
        const stamp = (v: typeof r.paper) =>
          v
            ? '<time datetime="' +
              html(v.utc) +
              '">' +
              zoned(v) +
              '</time><small>' +
              html(v.local) +
              ' ' +
              html(v.zone) +
              (v.assumed ? ' (시간 미기재, AoE 23:59 적용)' : '') +
              '</small>'
            : '자료 없음'
        return (
          '<article class="round"><h4>' +
          r.year +
          '년 ' +
          r.slot +
          '차' +
          (expected ? ' <em>작년 기준 예상</em>' : '') +
          '</h4>' +
          (r.label ? '<p class="round-label">' + html(r.label) + '</p>' : '') +
          '<dl><dt>초록 마감</dt><dd>' +
          stamp(r.abstract) +
          (r.abstract ? dueChip(r.abstract, now, expected, '', 'abstract') : '') +
          '</dd><dt>논문 마감</dt><dd>' +
          stamp(r.paper) +
          dueChip(r.paper, now, expected) +
          '</dd>' +
          (['notification', 'cameraReady'] as const)
            .map((key) =>
              r[key] && !expected
                ? '<dt>' +
                  (key === 'notification' ? '심사 결과 통지' : '최종본 마감') +
                  '</dt><dd>' +
                  (r[key].assumed ? publishedDay(r[key].local.slice(0, 10)) : stamp(r[key])) +
                  ' ' +
                  link(r[key].source, '일정 출처') +
                  '</dd>'
                : '',
            )
            .join('') +
          '</dl>' +
          '<p class="round-meeting">' +
          html(meetingText(r)) +
          '</p><p class="detail-links">' +
          homeLink(c, r, expected) +
          link(r.source, sourceName(r.source)) +
          '</p></article>'
        )
      })
      .join('')
  const future = c.rounds.filter((r) => Date.parse(r.paper?.utc ?? r.abstract!.utc) >= now)
  const past = c.rounds.filter((r) => !future.includes(r)).reverse()
  const changes = history.filter((ch) => ch.id === c.id).reverse()
  const requested = (choice?.estimated ? c.estimates : c.rounds).find(
    (r) => r.year === choice?.year && r.slot === choice?.slot,
  )
  const displayed = requested ?? upcoming[0]?.r ?? c.announced ?? past[0],
    expected = requested ? !!choice?.estimated : !!upcoming[0]?.estimated
  const previous =
    expected && displayed
      ? c.rounds.find((r) => r.year === displayed.year - 1 && r.slot === displayed.slot)
      : undefined
  $('detail-content').innerHTML =
    '<header class="detail-head">' +
    markTile(c) +
    '<p class="t-label">' +
    fieldTag(c.field) +
    '</p><h2 id="detail-title">' +
    html(c.abbr) +
    '</h2><p class="detail-name">' +
    html(c.name) +
    '</p><p class="detail-meta">' +
    tier(c.tier) +
    dueChip(displayed?.paper, now, expected) +
    (c.ai45 ? '<span class="detail-badge">AI 45종</span>' : '') +
    '</p></header>' +
    section(
      '개최 정보',
      '<p class="detail-fact">' +
        html(meetingText(displayed)) +
        '</p><p class="detail-links">' +
        homeLink(c, displayed, expected) +
        (displayed?.meetingSource ? link(displayed.meetingSource, '개최 자료') : '') +
        '</p>' +
        (previous
          ? '<p class="detail-note">지난 회차 (' + previous.year + '년)　' + html(meetingText(previous)) + '</p>'
          : ''),
      'pin',
    ) +
    section(
      '연구 주제',
      '<p>' +
        html(c.summary) +
        '</p><div class="keywords">' +
        c.keywords.map((k) => '<span>' + html(k) + '</span>').join('') +
        '</div>',
      'topic',
    ) +
    section(
      '투고 일정',
      upcoming.length
        ? '<p class="detail-clock" data-clock="' +
            upcoming[0].t +
            '"></p><p class="detail-note">' +
            { kst: '한국 시간', utc: '협정 세계시', aoe: '학회 발표 시각' }[currentZone()] +
            ' 기준' +
            (upcoming[0].estimated ? ' (작년 기준 예상)' : '') +
            '</p>'
        : '<p>' + (past.length ? '확인된 다음 마감이 없습니다.' : '등록된 마감 자료가 없습니다.') + '</p>',
      'clock',
    ) +
    printRounds(future) +
    printRounds(c.estimates, true) +
    (past.length
      ? '<details><summary>지난 일정 ' + past.length + '회</summary>' + printRounds(past) + '</details>'
      : '') +
    section(
      '변경 이력',
      changes.length
        ? changes
            .map(
              (ch) =>
                '<p>' +
                html(changeText(c, ch)) +
                '<small>' +
                zoned(ch.at) +
                '　' +
                link(ch.source, '근거 자료') +
                '</small></p>',
            )
            .join('')
        : '<p class="detail-note">기록된 변경이 없습니다.</p>',
      'history',
    ) +
    section(
      '자료 출처',
      '<p class="detail-links">' +
        link(c.url, '학회 공식 사이트') +
        '</p><dl class="detail-facts"><dt>마지막 성공 수집</dt><dd>' +
        (lastCheck ? zoned(lastCheck) : '확인할 수 없음') +
        '</dd><dt>자료 스냅샷</dt><dd>' +
        zoned(at) +
        '</dd></dl>',
      'source',
    ) +
    (upcoming.length ? '<button class="btn btn--secondary" id="ics">캘린더 내려받기 (.ics)</button>' : '')
  const logo = document.querySelector<HTMLImageElement>('#detail-content .detail-mark img')
  // A mark that cannot be fetched gives way to the abbreviation tile.
  logo?.addEventListener('error', () => {
    logo.parentElement?.classList.remove('has-logo', 'wide', 'dark')
    logo.remove()
  })
  $('ics')?.addEventListener('click', () => {
    const blob = new Blob([calendar(c, upcoming)], { type: 'text/calendar;charset=utf-8' }),
      url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = c.id + '-deadlines.ics'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  })
  if (opening) {
    dialog().showModal()
    $('detail-close').focus()
    $('detail-content').scrollTop = 0
  }
}
export function refreshDetails(cs: Entry[], changes: Change[], at: string, lastCheck = at) {
  const c = cs.find((c) => c.id === active)
  if (dialog().open && c) showDetails(c, changes, at, lastCheck, selected)
}
export function setupDialog() {
  $('detail-close').onclick = () => dialog().close()
  dialog().onclick = (e) => {
    // A click on the dimmed page around the window closes it.
    const box = dialog().getBoundingClientRect()
    const outside =
      e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom
    if (e.target === dialog() && outside) dialog().close()
  }
  dialog().onclose = () => {
    const id = active
    active = ''
    ;(restore?.isConnected
      ? restore
      : document.querySelector<HTMLElement>('[data-open="' + id + '"]')
    )?.focus()
  }
}
export const recent = (ch: Change, now: number) => now - Date.parse(ch.at) <= 14 * DAY
