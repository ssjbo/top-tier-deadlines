import { fieldTag } from './fields'
import { updateWorld } from './world'
import type { Entry } from './model'
import { $, html, tier } from './helpers'
import { type Occurrence, currentZone, deadlineDay, kindName, zoneDate, zoneLabel, zoned, DAY } from './time'
import { addMonths, dayName, daysInMonth, monthName, monthRange } from './month'
import { homeLink, openAttrs } from './conference-row'
import { dueChip } from './paper-deadline'
import { meetingText } from './meeting'

let conferences: Entry[] = []
const today = () => zoneDate(Date.now())
let month = today().slice(0, 7),
  cursor = today(),
  selectedDay = ''
let available: string[] = [],
  filtered: Occurrence[] = [],
  // The month grid's own set: every filter but the list's search box.
  onCalendar: Occurrence[] = [],
  byDay = new Map<string, Occurrence[]>()
const picker = $<HTMLSelectElement>('month-picker'),
  estimated = $<HTMLInputElement>('include-estimates'),
  dayPanel = $('day-panel')
const chipTime: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }
const label = (o: Occurrence) => kindName(o.kind) + ' ' + (o.estimated ? '예상' : '확정')
const byTime = (a: Occurrence, b: Occurrence) =>
  a.t - b.t || a.c.abbr.localeCompare(b.c.abbr) || a.kind.localeCompare(b.kind)
function listItem(o: Occurrence) {
  const date = zoned(o.stamp, {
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
    '</span>' +
    dueChip(o.stamp, Date.now(), o.estimated, '', o.kind) +
    '</div><div class="agenda-item-title"><button ' +
    openAttrs(o.c, o.r, o.estimated) +
    '>' +
    html(o.c.abbr) +
    '</button>' +
    tier(o.c.tier) +
    fieldTag(o.c.field) +
    '</div>' +
    '<p lang="en">' +
    html(o.c.name) +
    '</p><div class="agenda-info"><span>' +
    html(meetingText(o.r)) +
    '</span>' +
    homeLink(o.c, o.r, o.estimated) +
    '</div></li>'
  )
}
function showDay(day: string, scroll = true) {
  document.querySelector('.date-cell.selected')?.classList.remove('selected')
  selectedDay = day
  document
    .querySelector('[data-day="' + day + '"]')
    ?.closest('.date-cell')
    ?.classList.add('selected')
  const entries = byDay.get(day) ?? []
  $('day-title').textContent = dayName(day) + ' 마감 ' + entries.length + '건'
  $('day-items').innerHTML = entries.length
    ? entries.map(listItem).join('')
    : '<li>이 날짜에 해당하는 마감이 없습니다.</li>'
  for (const el of document.querySelectorAll<HTMLButtonElement>('[data-day][aria-expanded="true"]'))
    el.setAttribute('aria-expanded', 'false')
  document.querySelector('[data-day="' + day + '"]')?.setAttribute('aria-expanded', 'true')
  dayPanel.hidden = false
  if (scroll) dayPanel.scrollIntoView({ block: 'nearest', behavior: 'instant' })
}
function paint() {
  updateWorld(conferences, filtered, month)
  const focusedDay = (document.activeElement as HTMLElement | null)?.dataset.day
  const days = daysInMonth(month),
    weekday = new Date(days[0] + 'T00:00:00Z').getUTCDay()
  const items = onCalendar
    .filter((o) => zoneDate(o.stamp).slice(0, 7) === month && (estimated.checked || !o.estimated))
    .sort(byTime)
  byDay = new Map()
  for (const o of items) {
    const day = zoneDate(o.stamp)
    const group = byDay.get(day) ?? []
    group.push(o)
    byDay.set(day, group)
  }
  if (!days.includes(cursor)) cursor = month === today().slice(0, 7) ? today() : days[0]
  const [year, monthPart] = monthName(month).split(' ')
  $('calendar-title').innerHTML =
    '<span class="title-year">' + year + '</span> <span class="title-month">' + monthPart + '</span>'
  picker.value = month
  $<HTMLButtonElement>('prev-month').disabled = month === available[0]
  $<HTMLButtonElement>('next-month').disabled = month === available.at(-1)
  $('month-total').innerHTML = '<b>마감 ' +
    items.length +
    '건</b> <span>' +
    { kst: '한국 시간', utc: '협정 세계시', aoe: '학회 발표 날짜' }[currentZone()] +
    '</span>'
  const now = Date.now()
  const mobile = window.matchMedia('(max-width: 639px)').matches
  const chipLimit = mobile ? 0 : window.innerWidth < 1100 ? 4 : 5
  const blanks = (n: number) => '<div class="calendar-blank" aria-hidden="true"></div>'.repeat(n)
  $('month-days').innerHTML =
    blanks(weekday) +
    days
      .map((day) => {
        const values = byDay.get(day) ?? []
        const desc = dayName(day) + ', 마감 ' + values.length + '건'
        const chips = values
          .slice(0, chipLimit)
          .map((o) => {
            const d = deadlineDay(o.stamp, now),
              name = o.c.abbr + ' T' + o.c.tier,
              hour = zoned(o.stamp, chipTime, false)
            return (
              '<span class="day-chip ' +
              o.kind +
              (o.estimated ? ' predicted' : '') +
              '" data-band="' +
              d.band +
              '" title="' +
              html(name + ' ' + label(o) + ' / ' + hour + ' ' + zoneLabel(o.stamp) + ' / ' + d.text) +
              '"><b>' +
              html(o.c.abbr) +
              '</b><i class="chip-time">' +
              hour +
              '</i><span>T' +
              o.c.tier +
              '</span></span>'
            )
          })
          .join('')
        return (
          '<div class="date-cell' +
          (day === selectedDay ? ' selected' : '') +
          (day < today() ? ' past-day' : '') +
          '" data-count="' +
          values.length +
          '"' +
          '><button class="date-button" data-day="' +
          day +
          '" tabindex="' +
          (cursor === day ? 0 : -1) +
          '" aria-controls="day-panel" aria-expanded="' +
          String(day === selectedDay) +
          '" aria-label="' +
          desc +
          '"' +
          (day === today() ? ' aria-current="date"' : '') +
          '><span class="day-number">' +
          Number(day.slice(8)) +
          '</span>' +
          chips +
          (values.length
            ? '<span class="mobile-day-count"><i data-band="' +
              deadlineDay(values.at(-1)!.stamp, now).band +
              '"></i>' +
              values.length +
              '건</span>'
            : '') +
          (chipLimit && values.length > chipLimit
            ? '<span class="day-extra">+' + (values.length - chipLimit) + '</span>'
            : '') +
          '</button></div>'
        )
      })
      .join('') +
    blanks((7 - ((weekday + days.length) % 7)) % 7)
  if (focusedDay)
    document.querySelector<HTMLButtonElement>('[data-day="' + cursor + '"]')?.focus({ preventScroll: true })
  if (selectedDay && selectedDay.startsWith(month)) showDay(selectedDay, false)
  else dayPanel.hidden = true
}
function go(m: string, d?: string) {
  if (!available.includes(m)) return
  const changed = m !== month
  month = m
  cursor = d ?? (m === today().slice(0, 7) ? today() : m + '-01')
  if (selectedDay && !selectedDay.startsWith(m)) selectedDay = ''
  paint()
  if (changed) {
    // Replay the short entrance so a month change reads as a change.
    const grid = $('month-days')
    grid.classList.remove('month-enter')
    void grid.offsetWidth
    grid.classList.add('month-enter')
  }
}
export function updateAgenda(items: Occurrence[], months: string[], entries: Entry[], calendar = items) {
  conferences = entries
  filtered = items
  onCalendar = calendar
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
picker.onchange = () => go(picker.value)
estimated.onchange = paint
$('month-days').onclick = (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-day],[data-more]')
  if (b) {
    cursor = b.dataset.day ?? b.dataset.more!
    showDay(cursor)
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
$('day-close').onclick = () => {
  dayPanel.hidden = true
  document.querySelector<HTMLButtonElement>('[data-day="' + selectedDay + '"]')?.focus()
  selectedDay = ''
  document.querySelector('.date-cell.selected [data-day]')?.setAttribute('aria-expanded', 'false')
  document.querySelector('.date-cell.selected')?.classList.remove('selected')
}

let lastWidth = innerWidth
window.addEventListener('resize', () => {
  if (lastWidth !== innerWidth) {
    lastWidth = innerWidth
    if (available.length) paint()
  }
})
