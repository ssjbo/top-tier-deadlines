import { fieldTag } from './fields'
import { $, html, tier } from './helpers'
import { homeLink, openAttrs } from './conference-row'
import { byHost, hostEditions, type HostEdition } from './host-groups'
import { dueChip } from './paper-deadline'
import { zoned, type Occurrence } from './time'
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
const count = (rows: HostEdition[]) => new Set(rows.map((e) => e.c.id)).size
// One small file per country, fetched only when that country is opened.
const flagFiles = import.meta.glob<string>('../node_modules/flag-icons/flags/4x3/*.svg', {
  query: '?url',
  import: 'default',
})
const flag = $<HTMLImageElement>('country-flag'),
  hoverFlag = $<HTMLImageElement>('hover-flag')
async function showFlag(img: HTMLImageElement, code: string) {
  if (img.dataset.code === code) return
  img.hidden = true
  img.dataset.code = code
  const load = flagFiles['../node_modules/flag-icons/flags/4x3/' + code.toLowerCase() + '.svg']
  if (!code || !load) return
  try {
    const url = await load()
    if (img.dataset.code !== code) return
    img.src = url
    img.hidden = false
  } catch {
    // The country is still named; the flag is an extra.
  }
}
const frame = $('map-frame'),
  label = $('map-name'),
  bubble = $('point-tip')
function conferencePanelRows(rows: HostEdition[]) {
  const meetings = new Map<string, HostEdition[]>()
  for (const e of rows) {
    const bucket = meetings.get(e.c.id) ?? []
    bucket.push(e)
    meetings.set(e.c.id, bucket)
  }
  const now = Date.now()
  const nextPaper = (es: HostEdition[]) =>
    Math.min(...es.map(({ r }) => (r?.paper ? Date.parse(r.paper.utc) : Infinity)).filter((t) => t >= now))
  return [...meetings]
    .sort((a, b) => nextPaper(a[1]) - nextPaper(b[1]) || a[1][0].c.abbr.localeCompare(b[1][0].c.abbr))
    .map(([id, editions]) => {
      const { c, r } = editions[0]
      const deadlines = editions
        .map(({ r }) => {
          const due = r?.paper
          return (
            '<p>' +
            (editions.length > 1 ? r!.year + '년 ' + r!.slot + '차 ' : '') +
            '논문 마감 ' +
            (due ? zoned(due) + ' ' : '') +
            dueChip(due, now) +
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
        fieldTag(c.field) +
        '</div><p lang="en">' +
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
  const panel = $('country-panel')
  panel.hidden = !code
  void showFlag(flag, code)
  if (!code) {
    $('country-events').replaceChildren()
    return
  }
  $('country-title').textContent = regionName(code)
  $('country-count').textContent = '개최 학회 ' + count(rows) + '개'
  const content = conferencePanelRows(rows)
  if ($('country-events').innerHTML !== content) $('country-events').innerHTML = content
}
function hover(code: string) {
  active = code
  mapDrawing?.highlight(code || pinned)
  frame.dataset.active = code || pinned
  label.hidden = !code
  if (!code) return
  // The card in the map's top-left corner: flag, country, and the conferences held there.
  const rows = groups.countries.get(code) ?? []
  const abbrs = [...new Map(rows.map((e) => [e.c.id, e.c.abbr])).values()].sort((a, b) => a.localeCompare(b))
  void showFlag(hoverFlag, code)
  $('hover-title').textContent = regionName(code)
  $('hover-count').textContent = abbrs.length ? '개최 학회 ' + abbrs.length + '개' : '예정된 학회 없음'
  const shown = abbrs.slice(0, 18)
  $('hover-list').innerHTML =
    shown.map((a) => '<li>' + html(a) + '</li>').join('') +
    (abbrs.length > shown.length ? '<li class="more">외 ' + (abbrs.length - shown.length) + '개</li>' : '')
}
function select(code: string, fly = false) {
  if (!groups.countries.has(code)) code = ''
  if (code !== pinned) $('country-events').scrollTop = 0
  pinned = code
  picker.value = code
  hover('')
  panel(code)
  if (fly && code) mapDrawing?.focusCountry(code)
}
$('country-close').onclick = () => {
  select('')
  picker.focus({ preventScroll: true })
}
picker.onchange = () => select(picker.value, true)
picker.onkeydown = (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
  e.preventDefault()
  const last = picker.options.length - 1
  picker.selectedIndex =
    e.key === 'Home'
      ? 0
      : e.key === 'End'
        ? last
        : Math.max(0, Math.min(last, picker.selectedIndex + (e.key === 'ArrowDown' ? 1 : -1)))
  select(picker.value, true)
}
$('map-reset').onclick = () => {
  select('')
  mapDrawing?.resetCamera()
}
const svg = document.querySelector<SVGSVGElement>('#world-map')!
const under = (t: EventTarget | null) =>
  (t as Element | null)?.closest<SVGElement>('[data-code]')?.dataset.code ?? ''
let spot: SVGElement | null = null
// A small bubble over a city dot names the conferences held in that city.
function point(dot: SVGElement | null) {
  if (dot === spot) return
  spot = dot
  bubble.hidden = !dot
  if (!dot) return
  const held = (dot.dataset.held ?? '').split('|').filter(Boolean),
    shown = held.slice(0, 8)
  bubble.innerHTML =
    (dot.dataset.city ? '<span>' + html(dot.dataset.city) + '</span>' : '') +
    '<strong>' +
    shown.map(html).join(' · ') +
    (held.length > shown.length ? ' 외 ' + (held.length - shown.length) + '개' : '') +
    '</strong>'
  const box = frame.getBoundingClientRect(),
    at = dot.querySelector('.city-dot')!.getBoundingClientRect(),
    half = bubble.offsetWidth / 2,
    x = Math.max(half + 8, Math.min(box.width - half - 8, at.left + at.width / 2 - box.left)),
    above = at.top - box.top - bubble.offsetHeight - 10
  bubble.classList.toggle('below', above < 6)
  bubble.style.left = x + 'px'
  bubble.style.top = (above < 6 ? at.bottom - box.top + 10 : above) + 'px'
  bubble.style.setProperty('--arrow', at.left + at.width / 2 - box.left - x + 'px')
}
svg.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse' && !e.buttons) {
    const code = under(e.target)
    if (code !== active) hover(code)
    point((e.target as Element).closest<SVGElement>('[data-held]'))
  } else point(null)
})
svg.addEventListener('pointerleave', () => {
  hover('')
  point(null)
})
svg.addEventListener('wheel', () => point(null), { passive: true })
svg.addEventListener('pointerdown', () => point(null))
svg.addEventListener('click', (e) => {
  if (mapDrawing?.dragged()) return
  const code = under(e.target)
  if (groups.countries.has(code)) select(code === pinned ? '' : code)
})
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
  panel(pinned)
  hover(active)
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
