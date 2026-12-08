import { publishedDay } from './card-dates'
import { fieldTag } from './fields'
import type { Entry, Change } from './model'
import { DAY, calendar, currentZone, events, zoned, kindName } from './time'
import { homeLink } from './conference-row'
import { dueChip } from './paper-deadline'
import { meetingText } from './meeting'
import { $, html, link, sourceName, tier } from './helpers'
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
  const section = (title: string, body: string) => '<section><h3>' + title + '</h3>' + body + '</section>'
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
          (r.label ? '<p>' + html(r.label) + '</p>' : '') +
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
          '<p>' +
          html(meetingText(r)) +
          '</p>' +
          homeLink(c, r, expected) +
          '　' +
          link(r.source, sourceName(r.source)) +
          '</article>'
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
    '<p class="t-label">' +
    fieldTag(c.field) +
    '</p><h2 id="detail-title">' +
    html(c.abbr) +
    '</h2><p>' +
    html(c.name) +
    '</p>' +
    tier(c.tier) +
    dueChip(displayed?.paper, now, expected) +
    (c.ai45 ? '　AI 45종' : '') +
    section(
      '개최 정보',
      '<p>' +
        html(meetingText(displayed)) +
        '</p>' +
        homeLink(c, displayed, expected) +
        (displayed?.meetingSource ? '　' + link(displayed.meetingSource, '개최 자료') : '') +
        (previous ? '<p>지난 회차 (' + previous.year + '년)　' + html(meetingText(previous)) + '</p>' : ''),
    ) +
    section(
      '연구 주제',
      '<p>' +
        html(c.summary) +
        '</p><div class="keywords">' +
        c.keywords.map((k) => '<span>' + html(k) + '</span>').join('') +
        '</div>',
    ) +
    section(
      '투고 일정',
      upcoming.length
        ? '<p class="detail-clock" data-clock="' +
            upcoming[0].t +
            '"></p><p>' +
            { kst: '한국 시간', utc: '협정 세계시', aoe: '학회 발표 시각' }[currentZone()] +
            ' 기준' +
            (upcoming[0].estimated ? ' (작년 기준 예상)' : '') +
            '</p>'
        : '<p>' + (past.length ? '확인된 다음 마감이 없습니다.' : '등록된 마감 자료가 없습니다.') + '</p>',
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
        : '<p>기록된 변경이 없습니다.</p>',
    ) +
    section(
      '자료 출처',
      link(c.url, '학회 공식 사이트') +
        '<p>마지막 성공 수집　' +
        (lastCheck ? zoned(lastCheck) : '확인할 수 없음') +
        '<br>자료 스냅샷　' +
        zoned(at) +
        '</p>',
    ) +
    (upcoming.length ? '<button class="btn btn--secondary" id="ics">캘린더 내려받기 (.ics)</button>' : '')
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
    dialog().scrollTop = 0
  }
}
export function refreshDetails(cs: Entry[], changes: Change[], at: string, lastCheck = at) {
  const c = cs.find((c) => c.id === active)
  if (dialog().open && c) showDetails(c, changes, at, lastCheck, selected)
}
export function setupDialog() {
  $('detail-close').onclick = () => dialog().close()
  dialog().onclick = (e) => {
    if (e.target === dialog() && e.clientX < dialog().getBoundingClientRect().left) dialog().close()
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
