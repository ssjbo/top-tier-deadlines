import { pagedList } from './paged-list'
import { updateWorld } from './world'
import type { Entry } from './model'
import { $, html, tier } from './helpers'
import { type Occurrence, kindName, kst, DAY } from './time'
import { addMonths, dayName, daysInMonth, koreaDate, monthName, monthRange } from './month'
import { homeLink, openAttrs } from './conference-row'
import { meetingText } from './meeting'

let conferences: Entry[] = []
const today = () => koreaDate(Date.now())
let month = today().slice(0, 7),
  cursor = today(),
  selectedDay = ''
let available: string[] = [],
  filtered: Occurrence[] = [],
  byDay = new Map<string, Occurrence[]>()
const picker = $<HTMLSelectElement>('month-picker'),
  dialog = $<HTMLDialogElement>('day-dialog')
const estimated = $<HTMLInputElement>('include-estimates')
const pageMonth = pagedList('month-events', 'month-pages', () => '이달의 마감')
const label = (o: Occurrence) => kindName(o.kind) + ' ' + (o.estimated ? '예상' : '확정')
const byTime = (a: Occurrence, b: Occurrence) =>
  a.t - b.t || a.c.abbr.localeCompare(b.c.abbr) || a.kind.localeCompare(b.kind)
function listItem(o: Occurrence) {
  const date = kst(o.t, {
    day: 'numeric',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  return (
    '<li class="agenda-item" data-occurrence="' +
    html([o.c.id, o.r.year, o.r.slot, o.kind, +o.estimated].join('/')) +
    '"><div class="agenda-item-head"><time datetime="' +
    html(o.stamp.utc) +
    '">' +
    date +
    '</time>' +
    '<span class="event-kind' +
    (o.estimated ? ' forecast' : '') +
    '">' +
    label(o) +
    '</span></div><div class="agenda-item-title"><button ' +
    openAttrs(o.c, o.r, o.estimated) +
    '>' +
    html(o.c.abbr) +
    '</button>' +
    tier(o.c.tier) +
    '<span class="field-name">' +
    html(o.c.field) +
    '</span></div>' +
    '<p lang="en">' +
    html(o.c.name) +
    '</p><div class="agenda-info"><span>' +
    html(meetingText(o.r, o.estimated)) +
    '</span>' +
    homeLink(o.c, o.r, o.estimated) +
    '</div></li>'
  )
}
function dayDialog(day: string, show = true) {
  selectedDay = day
  const entries = byDay.get(day) ?? []
  $('day-title').textContent = dayName(day) + ' 마감 ' + entries.length + '건'
  $('day-items').innerHTML = entries.length
    ? entries.map(listItem).join('')
    : '<li>이 날짜에 해당하는 마감이 없습니다.</li>'
  if (show && !dialog.open) dialog.showModal()
}
function paint() {
  updateWorld(conferences, filtered, month)
  const list = $('month-events'),
    previousScroll = list.scrollTop
  const focus = document.activeElement as HTMLElement | null
  const focusedDay = focus?.dataset.day
  const keepItem = focus?.closest<HTMLElement>('#month-events [data-occurrence]')?.dataset.occurrence
  const focusHome = focus?.classList.contains('home-link')
  const days = daysInMonth(month),
    weekday = new Date(days[0] + 'T00:00:00Z').getUTCDay()
  const items = filtered
    .filter((o) => koreaDate(o.t).slice(0, 7) === month && (estimated.checked || !o.estimated))
    .sort(byTime)
  byDay = new Map()
  for (const o of items) {
    const day = koreaDate(o.t)
    const group = byDay.get(day) ?? []
    group.push(o)
    byDay.set(day, group)
  }
  if (!days.includes(cursor)) cursor = month === today().slice(0, 7) ? today() : days[0]
  $('calendar-title').textContent = monthName(month)
  picker.value = month
  $<HTMLButtonElement>('prev-month').disabled = month === available[0]
  $<HTMLButtonElement>('next-month').disabled = month === available.at(-1)
  $('month-count').textContent = '이달의 마감 ' + items.length + '건'
  $('month-days').innerHTML = days
    .map((day, i) => {
      const values = byDay.get(day) ?? [],
        first = values[0]
      const desc = dayName(day) + ', 마감 ' + values.length + '건'
      return (
        '<div class="date-cell" data-count="' +
        values.length +
        '"' +
        (!i ? ' style="grid-column-start:' + (weekday + 1) + '"' : '') +
        '><button class="date-button" data-day="' +
        day +
        '" tabindex="' +
        (cursor === day ? 0 : -1) +
        '" aria-label="' +
        desc +
        '"' +
        (day === today() ? ' aria-current="date"' : '') +
        '><span>' +
        Number(day.slice(8)) +
        '</span>' +
        (values.length ? '<small>마감 ' + values.length + '건</small>' : '') +
        (first
          ? '<span aria-hidden="true" data-long="' +
            Number(first.c.abbr.length > 5) +
            '" class="day-preview' +
            (first.estimated ? ' forecast' : '') +
            '"><b>' +
            html(first.c.abbr) +
            '</b> T' +
            first.c.tier +
            '<small>' +
            label(first) +
            '</small>' +
            (values.length > 1 ? '+' + (values.length - 1) : '') +
            '</span>'
          : '') +
        '</button>' +
        (first
          ? '<button class="cell-event' +
            (first.estimated ? ' forecast' : '') +
            '" data-wide="' +
            Number(first.c.abbr.length > 6) +
            '" ' +
            openAttrs(first.c, first.r, first.estimated) +
            ' aria-label="' +
            html(first.c.abbr + ' T' + first.c.tier + ' ' + label(first)) +
            '"><b>' +
            html(first.c.abbr) +
            '</b> T' +
            first.c.tier +
            '<small>' +
            label(first) +
            '</small></button>'
          : '') +
        (values.length > 1
          ? '<button class="more-day" tabindex="-1" data-more="' +
            day +
            '" aria-label="' +
            desc +
            ' 모두 보기">+' +
            (values.length - 1) +
            '</button>'
          : '') +
        '</div>'
      )
    })
    .join('')
  list.innerHTML = items.length
    ? items.map(listItem).join('')
    : '<li class="agenda-empty">이달에 조건에 맞는 마감이 없습니다.</li>'
  const pageSize =
    innerWidth > 1100
      ? Math.max(2, Math.floor(innerHeight / 155))
      : innerWidth > 820
        ? 3
        : innerWidth >= 640
          ? 2
          : 1
  pageMonth(month + '/' + items.map((o) => o.c.id + o.kind + o.t).join(','), pageSize)
  list.scrollTop = previousScroll
  if (focusedDay)
    document.querySelector<HTMLButtonElement>('[data-day="' + cursor + '"]')?.focus({ preventScroll: true })
  if (keepItem)
    list
      .querySelector<HTMLElement>('[data-occurrence="' + keepItem + '"] ' + (focusHome ? 'a' : 'button'))
      ?.focus({ preventScroll: true })
  if (dialog.open) dayDialog(selectedDay, false)
}
function go(m: string, d?: string) {
  if (!available.includes(m)) return
  month = m
  cursor = d ?? (m === today().slice(0, 7) ? today() : m + '-01')
  $('month-events').scrollTop = 0
  paint()
}
export function updateAgenda(items: Occurrence[], months: string[], entries: Entry[]) {
  conferences = entries
  filtered = items
  if (available.join() !== months.join()) {
    available = months
    picker.innerHTML = months.map((m) => '<option value="' + m + '">' + monthName(m) + '</option>').join('')
  }
  if (!available.includes(month)) month = available[0]
  paint()
}
export { monthRange }
$('prev-month').onclick = () => go(addMonths(month, -1))
$('next-month').onclick = () => go(addMonths(month, 1))
$('this-month').onclick = () => go(today().slice(0, 7))
$('hero-month').onclick = () => go(today().slice(0, 7))
picker.onchange = () => go(picker.value)
estimated.onchange = paint
$('month-days').onclick = (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-day],[data-more]')
  if (b) {
    cursor = b.dataset.day ?? b.dataset.more!
    dayDialog(cursor)
  }
}
$('month-days').onkeydown = (e) => {
  const day = (e.target as HTMLElement).dataset.day
  if (!day) return
  const t = Date.parse(day + 'T00:00:00Z'),
    w = new Date(t).getUTCDay()
  const offsets: Record<string, number> = {
    ArrowLeft: -1,
    ArrowRight: 1,
    ArrowUp: -7,
    ArrowDown: 7,
    Home: -w,
    End: 6 - w,
  }
  if (!(e.key in offsets)) return
  e.preventDefault()
  const next = new Date(t + offsets[e.key] * DAY).toISOString().slice(0, 10)
  go(next.slice(0, 7), next)
}
$('day-close').onclick = () => dialog.close()

let lastWidth = innerWidth
window.addEventListener('resize', () => {
  if (lastWidth !== innerWidth) {
    lastWidth = innerWidth
    if (available.length) paint()
  }
})
