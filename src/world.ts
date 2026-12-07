import { pagedList } from './paged-list'
import { $, html, tier } from './helpers'
import { homeLink, openAttrs } from './conference-row'
import { byHost, hostEditions, type HostEdition } from './host-groups'
import { kst, remaining, type Occurrence } from './time'
import type { Entry } from './model'
import { meetingText } from './meeting'
const names = new Intl.DisplayNames('ko', { type: 'region' })
export const regionName = (code: string) => names.of(code) ?? code
const picker = $<HTMLSelectElement>('country-picker'),
  monthOnly = $<HTMLInputElement>('map-month')
let entries: Entry[] = [],
  all: Occurrence[] = [],
  month = '',
  pinned = '',
  active = '',
  mapReady = false
let groups = byHost([]),
  mapDrawing: typeof import('./world-drawing') | undefined
let timer = 0,
  lockedUntil = 0,
  lastX = -100,
  lastY = -100
const count = (rows: HostEdition[]) => new Set(rows.map((e) => e.c.id)).size
const frame = $('map-frame'),
  label = $('map-name')
const pageCountry = pagedList(
  'country-events',
  'country-pages',
  () => $('country-title').textContent ?? '개최 국가별 학회',
)
function conferencePanelRows(rows: HostEdition[]) {
  const meetings = new Map<string, HostEdition[]>()
  for (const e of rows) {
    const bucket = meetings.get(e.c.id) ?? []
    bucket.push(e)
    meetings.set(e.c.id, bucket)
  }
  return [...meetings]
    .map(([id, editions]) => {
      const { c, r } = editions[0]
      const deadlines = editions
        .map(({ r }) => {
          const due = r?.paper
          return (
            '<p>' +
            (editions.length > 1 ? r!.year + '년 ' + r!.slot + '차 ' : '') +
            (due
              ? '논문 마감 ' + kst(due.utc) + ' (' + remaining(Date.parse(due.utc) - Date.now()) + ')'
              : '논문 마감 미정') +
            '</p>'
          )
        })
        .join('')
      const venues = new Map(editions.map(({ r }) => [r!.year, r!]))
      const places = [...venues.values()]
        .map(
          (v) =>
            '<div class="agenda-info"><span>' + html(meetingText(v)) + '</span>' + homeLink(c, v) + '</div>',
        )
        .join('')
      return (
        '<article data-host-edition="' +
        html(id) +
        '"><div class="agenda-item-title"><button ' +
        openAttrs(c, r) +
        '>' +
        html(c.abbr) +
        ' ' +
        r!.year +
        '</button>' +
        tier(c.tier) +
        '<span class="field-name">' +
        html(c.field) +
        '</span></div><p lang="en">' +
        html(c.name) +
        '</p>' +
        deadlines +
        places +
        '</article>'
      )
    })
    .join('')
}
function panel(code: string) {
  const rows = groups.countries.get(code) ?? []
  const title = code ? regionName(code) + ' 학회 ' + count(rows) + '개' : '개최 국가별 학회'
  $('country-title').textContent = title
  $('country-events').innerHTML = code
    ? rows.length
      ? conferencePanelRows(rows)
      : '<p>이 나라에서 열리는 학회가 없습니다.</p>'
    : [...groups.countries]
        .sort((a, b) => count(b[1]) - count(a[1]) || regionName(a[0]).localeCompare(regionName(b[0]), 'ko'))
        .map(
          ([key, editions]) =>
            '<button class="country-line" type="button" data-country="' +
            key +
            '"><span>' +
            html(regionName(key)) +
            '</span><span>학회 ' +
            count(editions) +
            '개</span></button>',
        )
        .join('') || '<p>이 조건에 해당하는 개최 국가가 없습니다.</p>'
  pageCountry(
    code + '/' + [...groups.known].join(','),
    code ? (innerWidth > 820 ? 2 : 1) : innerWidth > 820 ? 6 : innerWidth >= 640 ? 3 : 2,
  )
}
function display(code: string, zoom: boolean) {
  active = code
  panel(code)
  label.hidden = !code
  label.textContent = code ? regionName(code) : ''
  frame.dataset.active = code
  mapDrawing?.highlight(code, zoom && groups.countries.has(code))
}
function reset() {
  clearTimeout(timer)
  lockedUntil = 0
  pinned = ''
  picker.value = ''
  display('', false)
}
function pin(code: string) {
  clearTimeout(timer)
  lockedUntil = 0
  if (!code || code === pinned) {
    reset()
    return
  }
  pinned = code
  picker.value = code
  display(code, true)
}
document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('#all-items-content [data-country]')
  if (b) {
    $<HTMLDialogElement>('all-items-dialog').close()
    pin(b.dataset.country!)
    picker.focus({ preventScroll: true })
  }
})
$('country-events').onclick = (e) => {
  const code = (e.target as Element).closest<HTMLElement>('[data-country]')?.dataset.country
  if (code) {
    pin(code)
    picker.focus({ preventScroll: true })
  }
}
picker.onchange = () => {
  const value = picker.value
  if (value !== pinned) pin(value)
}
picker.onkeydown = (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
  e.preventDefault()
  const last = picker.options.length - 1
  picker.selectedIndex =
    e.key === 'Home'
      ? 0
      : e.key === 'End'
        ? last
        : Math.max(0, Math.min(last, picker.selectedIndex + (e.key === 'ArrowDown' ? 1 : -1)))
  if (picker.value !== pinned) pin(picker.value)
}
$('map-reset').onclick = reset
const under = (target: EventTarget | null) =>
  (target as Element | null)?.closest<SVGElement>('[data-code]')?.dataset.code ?? ''
frame.onpointermove = (e) => {
  if (e.pointerType !== 'mouse' || pinned || performance.now() < lockedUntil) return
  if (Math.hypot(e.clientX - lastX, e.clientY - lastY) < 4) return
  lastX = e.clientX
  lastY = e.clientY
  const code = under(e.target)
  if (code === active) return
  clearTimeout(timer)
  display(code, false)
  if (groups.countries.has(code))
    timer = window.setTimeout(() => {
      lockedUntil = performance.now() + 620
      display(code, true)
    }, 200)
}
frame.onpointerleave = () => {
  lastX = -100
  lastY = -100
  if (!pinned) reset()
}
frame.onclick = (e) => {
  const code = active && !pinned ? active : under(e.target)
  if (code && groups.countries.has(code)) pin(code)
}
function paint() {
  groups = byHost(hostEditions(entries, all, monthOnly.checked ? month : ''))
  const options = [...groups.countries].sort((a, b) => regionName(a[0]).localeCompare(regionName(b[0]), 'ko'))
  picker.innerHTML =
    '<option value="">전체 국가</option>' +
    options
      .map(
        ([code, rows]) =>
          '<option value="' + code + '">' + html(regionName(code)) + ' (' + count(rows) + ')</option>',
      )
      .join('')
  if (!groups.countries.has(pinned)) pinned = ''
  picker.value = pinned
  $('mapped-total').textContent =
    options.length +
    '개 국가, 학회 ' +
    groups.known.size +
    '개' +
    (groups.online.size ? ' / 온라인 ' + groups.online.size + '개' : '')
  $('missing-hosts').textContent = '개최지 미정 ' + groups.missing.size + '개'
  $('missing-hosts').dataset.mode = monthOnly.checked ? month : 'all'
  mapDrawing?.updateCountries(groups.countries)
  if (pinned || !groups.countries.has(active)) display(pinned, !!pinned)
  else panel(active)
}
export function updateWorld(cs: Entry[], items: Occurrence[], m: string) {
  entries = cs
  all = items
  month = m
  paint()
}
monthOnly.onchange = paint
async function loadWorld() {
  if (mapReady) return
  try {
    mapDrawing = await import('./world-drawing')
    await mapDrawing.initDrawing()
    mapReady = true
    paint()
  } catch {
    const msg = document.createElement('button')
    msg.textContent = '지도를 불러오지 못했습니다. 다시 시도'
    msg.onclick = () => {
      msg.remove()
      void loadWorld()
    }
    frame.append(msg)
  }
}
void loadWorld()
