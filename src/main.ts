import type { Entry, Snapshot, Change } from './model'
import { latestCollection } from './health'
import { DAY, boundaries, events, group, groupNames, kindName, kst, remaining, type Occurrence } from './time'
import { $, html, tier } from './helpers'
import { changeText, recent, refreshDetails, setupDialog, showDetails } from './details'
const input = $<HTMLInputElement>('q'),
  field = $<HTMLSelectElement>('field'),
  sort = $<HTMLSelectElement>('sort')
const params = new URLSearchParams(location.search)
let snapshot: Snapshot | null = null,
  changes: Change[] = [],
  loading = false,
  nextRender = 0
let stars = new Set<string>()
try {
  stars = new Set(JSON.parse(localStorage.getItem('starred-conferences') ?? '[]'))
} catch {}
const folded = new Map<number, boolean>()
const stamps = new Map<string, Occurrence[]>()
let shown: Occurrence[] = [],
  lastSync = 0,
  lastCollection = ''
function setFilter(key: string, value: string) {
  if (value) params.set(key, value)
  else params.delete(key)
  const url = new URL(location.href)
  url.search = params.toString()
  history.replaceState(null, '', url)
  render()
}
function toggle(key: string) {
  setFilter(key, params.get(key) === '1' ? '' : '1')
}
function reset() {
  for (const k of [...params.keys()]) params.delete(k)
  setFilter('q', '')
}
const shortDate = (t: number) => kst(t, { month: 'short', day: 'numeric' })
const intervalDate = (t: number) =>
  kst(t, { month: 'numeric', day: 'numeric' })
    .replace(/\.\s*$/, '')
    .replace(/\.\s*/g, '.')
const localizePause = () => {
  const b = $('collage').querySelector<HTMLButtonElement>('.loop-pause')
  if (b) {
    const label = b.classList.contains('is-paused') ? '화면 움직임 재생' : '화면 움직임 일시정지'
    b.setAttribute('aria-label', label)
    b.title = label
  }
}
new MutationObserver(localizePause).observe($('collage'), { childList: true, subtree: true })
$('collage').addEventListener('click', () => queueMicrotask(localizePause))
const dateLabel = (o: Occurrence) =>
  o.c.abbr + ' ' + kindName(o.kind) + ' ' + kst(o.t) + (o.estimated ? ' (작년 기준 예상)' : '')
let noteTimer = 0
function notice(s: string) {
  $('notice').textContent = s
  $('notice').classList.add('visible')
  clearTimeout(noteTimer)
  noteTimer = window.setTimeout(() => $('notice').classList.remove('visible'), 12000)
}
function controls() {
  input.value = params.get('q') ?? ''
  field.value = params.get('field') ?? ''
  sort.value = params.get('sort') ?? ''
  for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-tier]'))
    btn.setAttribute('aria-pressed', String((params.get('tier') ?? '').includes(btn.dataset.tier!)))
  for (const k of ['ai', 'stars']) $(k).setAttribute('aria-pressed', String(params.get(k) === '1'))
  $('clear').hidden = !params.size
}
function paintHero(all: Occurrence[], now: number) {
  const first = all.find((o) => !o.estimated) ?? all[0]
  const date = first?.t ?? now
  const drawCalendar = (id: string, at: number, selected: boolean) => {
    const [y, m, d] = new Date(at + 9 * 3600000).toISOString().slice(0, 10).split('-').map(Number)
    const firstDay = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(),
      days = new Date(Date.UTC(y, m, 0)).getUTCDate()
    $(id).innerHTML =
      '<div class="cal-head"><b>' +
      y +
      '년 ' +
      m +
      '월</b><span>한국 시간</span></div><div class="cal-grid">' +
      [...'일월화수목금토'].map((s) => '<small>' + s + '</small>').join('') +
      '<i></i>'.repeat(firstDay) +
      Array.from(
        { length: days },
        (_, i) => '<span' + (selected && i + 1 === d ? ' class="circled"' : '') + '>' + (i + 1) + '</span>',
      ).join('') +
      '</div>'
  }
  const following = all.filter((o) => !o.estimated && o.t > now + 7 * DAY).slice(0, 3)
  drawCalendar('calendar-face', date, true)
  drawCalendar('calendar-follow', following[0]?.t ?? date, !!following.length)
  $('next-face').innerHTML = first
    ? '<span class="sheet-label"><i></i> 다음 ' +
      kindName(first.kind) +
      ' 마감' +
      (first.estimated ? ' (예상)' : '') +
      '</span><button class="face-link" data-open="' +
      first.c.id +
      '">' +
      html(first.c.abbr) +
      '</button><p>' +
      tier(first.c.tier) +
      ' <span>' +
      html(first.c.field) +
      '</span></p><strong class="live-clock" data-clock="' +
      first.t +
      '"></strong><small>' +
      kst(first.t) +
      '</small>'
    : '<p>선택한 조건에 다가오는 마감이 없습니다.</p>'
  const week = all.filter((o) => !o.estimated && o.t <= now + 7 * DAY)
  $('mini-face').innerHTML =
    '<div class="mini-head">이번 주 확정 마감 <b>' +
    week.length +
    '건</b></div>' +
    week
      .slice(0, 3)
      .map(
        (o) => '<div class="mini-row"><b>' + html(o.c.abbr) + '</b><span>' + shortDate(o.t) + '</span></div>',
      )
      .join('') +
    (week.length ? '' : '<p>등록된 일정이 없습니다.</p>')
  $('mini-follow').innerHTML =
    '<div class="mini-head">다음 주 이후 마감</div>' +
    following
      .map(
        (o) => '<div class="mini-row"><b>' + html(o.c.abbr) + '</b><span>' + shortDate(o.t) + '</span></div>',
      )
      .join('')
}
function jumpTo(o: Occurrence | undefined) {
  if (!o) return
  const row = $('row-' + o.c.id)
  if (row) {
    row.closest('details')!.open = true
    row.querySelector('button')?.focus()
    row.scrollIntoView({ block: 'center' })
  }
}
function paintHorizon(occ: Occurrence[], edges: number[], active: string) {
  const from = edges[0],
    to = edges[6],
    monthSpan = (t: number) => Math.max(0, Math.min(100, ((t - from) / (to - from)) * 100))
  shown = occ.filter((o) => o.t >= from && o.t < to)
  $('hz-dates').textContent =
    kst(from, { year: 'numeric', month: 'long', day: 'numeric' }) +
    ' — ' +
    kst(to, { year: 'numeric', month: 'long', day: 'numeric' })
  $('hz-total').textContent = shown.length + '개 마감'
  const pick = $<HTMLSelectElement>('pick-mark')
  pick.innerHTML = shown.length
    ? shown.map((o, i) => '<option value="' + i + '">' + html(dateLabel(o)) + '</option>').join('')
    : '<option>해당 마감 없음</option>'
  $('go-mark').hidden = !shown.length
  const ends: number[] = []
  const marks = shown
    .map((o, i) => {
      const pos = monthSpan(o.t)
      let lane = ends.findIndex((end) => pos - end > 1.4)
      if (lane === -1) lane = ends.length
      ends[lane] = pos
      const height = [16, 13, 11, 9][o.c.tier - 1]
      const fill = [height, 9, 4, 0][o.c.tier - 1]
      const label = html(dateLabel(o) + ' T' + o.c.tier)
      const left = Math.max(0, Math.min(98.8, pos - 0.6))
      const dueSoon = o.t < Date.now() + 7 * DAY
      return `<svg role="option" aria-selected="false" id="mark-${i}" class="tick${o.estimated ? ' estimated' : ''}" data-mark="${i}" aria-label="${label}" x="${left}%" y="100%" width="1.2%" height="24" viewBox="0 0 12 24" preserveAspectRatio="none" style="--lane:${lane}">
        <title>${label}</title>
        <rect class="tick-hit" x="0.5" y="0.5" width="11" height="23" rx="2"/>
        <rect class="tick-edge" x="3.5" y="${22 - height}" width="5" height="${height}" rx="1"/>
        <rect x="4" y="${22 - fill}" width="4" height="${fill}" fill="currentColor"/>
        ${dueSoon ? '<circle cx="6" cy="2.5" r="2.5" fill="currentColor"/>' : ''}
      </svg>`
    })
    .join('')
  $('ruler').innerHTML =
    '<div class="axis-labels"><span>오늘</span><span>12개월 뒤</span></div><div class="ticks" role="listbox" tabindex="0" aria-label="마감 눈금. 방향키로 이동하고 엔터로 학회 행을 엽니다." style="--lanes:' +
    Math.max(4, ends.length) +
    '">' +
    '<svg class="plot" role="presentation" width="100%" height="100%">' +
    marks +
    '</svg></div><div class="segments">' +
    edges
      .slice(0, 6)
      .map(
        (lo, i) =>
          '<button data-seg="' +
          i +
          '" aria-pressed="' +
          (active === String(i)) +
          '" title="' +
          shortDate(lo) +
          ' – ' +
          shortDate(edges[i + 1] - 1) +
          '"><b>' +
          intervalDate(lo) +
          ' – ' +
          intervalDate(edges[i + 1] - DAY) +
          '</b><span>' +
          shown.filter((o) => o.t >= lo && o.t < edges[i + 1]).length +
          '개 마감</span></button>',
      )
      .join('') +
    '</div>'
}
function render() {
  controls()
  if (!snapshot) return
  const now = Date.now(),
    edges = boundaries(now),
    seg = params.get('segment') ?? '',
    idx = /^[0-5]$/.test(seg) ? Number(seg) : -1
  const query = (params.get('q') ?? '').trim().toLowerCase(),
    tiers = params.get('tier') ?? ''
  const entries = snapshot.conferences.filter(
    (c) =>
      (!tiers || tiers.includes(String(c.tier))) &&
      (!field.value || field.value === c.field) &&
      (!params.has('ai') || c.ai45) &&
      (!params.has('stars') || stars.has(c.id)) &&
      (!query ||
        [c.abbr, c.name, c.summary, c.field, ...c.keywords, ...c.aliases]
          .join(' ')
          .toLowerCase()
          .includes(query)),
  )
  const rows: { c: Entry; o: Occurrence | undefined; g: number }[] = [],
    all: Occurrence[] = []
  for (const c of entries) {
    const es = stamps.get(c.id)!,
      up = es.filter((o) => o.t >= now && (idx < 0 || (o.t >= edges[idx] && o.t < edges[idx + 1])))
    if (idx >= 0 && !up.length) continue
    all.push(...up)
    const chosen = up.find((o) => !o.estimated) ?? up[0] ?? es.filter((o) => !o.estimated).at(-1)
    rows.push({ c, o: chosen, g: group(chosen, now) })
  }
  all.sort((a, b) => a.t - b.t)
  paintHero(all, now)
  paintHorizon(all, edges, seg)
  rows.sort(
    (a, b) =>
      a.g - b.g ||
      (sort.value === 'tier' ? a.c.tier - b.c.tier : 0) ||
      (sort.value === 'name' ? a.c.abbr.localeCompare(b.c.abbr) : 0) ||
      (a.g === 5 ? -1 : 1) * ((a.o?.t ?? Infinity) - (b.o?.t ?? Infinity)) ||
      a.c.abbr.localeCompare(b.c.abbr),
  )
  const changed = new Set(changes.filter((ch) => recent(ch, now)).map((ch) => ch.id))
  $('result-count').textContent =
    '학회 ' +
    rows.length +
    '개' +
    (idx < 0 ? '' : '　' + shortDate(edges[idx]) + ' – ' + shortDate(edges[idx + 1] - 1))
  $('rows').innerHTML =
    groupNames
      .map((name, i) => {
        const rs = rows.filter((x) => x.g === i)
        if (!rs.length) return ''
        const open = folded.get(i) ?? (i === 0 || !!params.size || rows.length < 30)
        return (
          '<details class="group" data-group="' +
          i +
          '" ' +
          (open ? 'open' : '') +
          '><summary>' +
          name +
          ' (' +
          rs.length +
          ')</summary>' +
          rs
            .map(
              ({ c, o, g }) =>
                '<div class="conf-row" id="row-' +
                c.id +
                '"><button data-open="' +
                c.id +
                '" class="row-main"><strong>' +
                html(c.abbr) +
                '</strong>' +
                tier(c.tier) +
                '<span class="field-name">' +
                html(c.field) +
                '</span><span class="when">' +
                (o ? html(remaining(o.t - now)) : '일정 미정') +
                '</span><span class="row-status"><span class="status">' +
                (g < 4 ? '확정' : g === 4 ? '작년 기준 예상' : g === 5 ? '지남' : '미정') +
                '</span>' +
                (changed.has(c.id) ? '<span class="changed">변경됨</span>' : '') +
                '</span></button><button data-star="' +
                c.id +
                '" class="star" aria-pressed="' +
                stars.has(c.id) +
                '" aria-label="' +
                html(c.abbr) +
                ' 즐겨찾기">' +
                '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.8 2.8 5.9 6.5.9-4.7 4.7 1.1 6.5-5.7-3.1-5.7 3.1 1.1-6.5-4.7-4.7 6.5-.9z"/></svg>' +
                '</button></div>',
            )
            .join('') +
          '</details>'
        )
      })
      .join('') || '<p>선택한 조건에 맞는 학회가 없습니다. 필터를 초기화해 전체 일정을 확인하세요.</p>'
  nextRender = Math.min(now + 60000, ...all.map((o) => o.t + 1))
  tick()
}
function refreshSchedule() {
  const focused = document.activeElement as HTMLElement | null
  const row = focused?.closest<HTMLElement>('.conf-row')
  const group = focused?.closest<HTMLElement>('[data-group]')
  const hasSelection = !!document.querySelector('.tick[aria-selected="true"]')
  const oldMark = shown[Number($<HTMLSelectElement>('pick-mark').value)]
  const rulerScroll = document.querySelector<HTMLElement>('.ruler-scroll')!
  const left = rulerScroll.scrollLeft
  render()
  if (oldMark && hasSelection) {
    const index = shown.findIndex(
      (o) =>
        o.c.id === oldMark.c.id &&
        o.r.year === oldMark.r.year &&
        o.r.slot === oldMark.r.slot &&
        o.kind === oldMark.kind,
    )
    if (index >= 0) activateMark(index)
  }
  rulerScroll.scrollLeft = left
  if (!focused || focused.isConnected) return
  let restore: HTMLElement | null = null
  if (row)
    restore =
      document.getElementById(row.id)?.querySelector(focused.matches('.star') ? '.star' : '.row-main') ?? null
  else if (focused.matches('summary') && group)
    restore = document.querySelector('[data-group="' + group.dataset.group + '"] summary')
  else if (focused.matches('.ticks')) restore = document.querySelector('.ticks')
  else if (focused.dataset.seg) restore = document.querySelector('[data-seg="' + focused.dataset.seg + '"]')
  else if (focused.dataset.open) restore = document.querySelector('#next-face button')
  restore?.focus({ preventScroll: true })
}
function tick() {
  for (const el of document.querySelectorAll<HTMLElement>('[data-clock]'))
    el.textContent = remaining(Number(el.dataset.clock) - Date.now(), true) + ' 남음'
}
function activateMark(i: number, scroll = false) {
  const box = $('ruler').querySelector<HTMLElement>('.ticks'),
    el = $('mark-' + i)
  if (!box || !el) return
  box.querySelector('[aria-selected="true"]')?.setAttribute('aria-selected', 'false')
  el.setAttribute('aria-selected', 'true')
  box.setAttribute('aria-activedescendant', el.id)
  $<HTMLSelectElement>('pick-mark').value = String(i)
  setHint(el)
  if (scroll) el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
$('ruler').addEventListener('click', (e) => {
  const mark = (e.target as HTMLElement).closest<HTMLElement>('[data-mark]')
  if (mark) jumpTo(shown[Number(mark.dataset.mark)])
})
$('ruler').addEventListener('focusin', (e) => {
  if ((e.target as HTMLElement).matches('.ticks'))
    activateMark(Number($<HTMLSelectElement>('pick-mark').value))
})
$('ruler').addEventListener('keydown', (e) => {
  if (!(e.target as HTMLElement).matches('.ticks') || !shown.length) return
  const i = Number($<HTMLSelectElement>('pick-mark').value)
  const keys: Record<string, number> = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: shown.length - 1 }
  if (e.key in keys) {
    e.preventDefault()
    activateMark(Math.max(0, Math.min(shown.length - 1, keys[e.key])), true)
  }
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    jumpTo(shown[i])
  }
})
$<HTMLSelectElement>('pick-mark').onchange = () =>
  activateMark(Number($<HTMLSelectElement>('pick-mark').value))
function setHint(target: HTMLElement) {
  const el = target.closest<HTMLElement>('[data-mark]')
  if (el)
    $('mark-hint').textContent =
      dateLabel(shown[Number(el.dataset.mark)]) + '　T' + shown[Number(el.dataset.mark)].c.tier
}
$('ruler').addEventListener('focusin', (e) => setHint(e.target as HTMLElement))
$('ruler').onpointerover = (e) => setHint(e.target as HTMLElement)
document.addEventListener('click', (e) => {
  const btn = (e.target as Element).closest<HTMLButtonElement>('button')
  if (!btn) return
  const { star, open, seg, tier: n } = btn.dataset
  if (n) {
    const t = new Set(params.get('tier') ?? '')
    if (t.has(n)) t.delete(n)
    else t.add(n)
    setFilter('tier', [...t].sort().join(''))
  }
  if (star) {
    if (stars.has(star)) stars.delete(star)
    else stars.add(star)
    try {
      localStorage.setItem('starred-conferences', JSON.stringify([...stars]))
    } catch {}
    render()
    document.querySelector<HTMLButtonElement>('[data-star="' + star + '"]')?.focus()
  }
  if (open && snapshot) {
    const c = snapshot.conferences.find((c) => c.id === open)
    if (c) {
      showDetails(c, changes, snapshot.collectedAt, lastCollection)
      tick()
    }
  }
  if (seg !== undefined) {
    setFilter('segment', params.get('segment') === seg ? '' : seg)
    document.querySelector<HTMLButtonElement>('[data-seg="' + seg + '"]')?.focus()
  }
})
$('rows').addEventListener(
  'toggle',
  (e) => {
    const el = e.target as HTMLDetailsElement
    if (el.dataset.group) folded.set(Number(el.dataset.group), el.open)
  },
  true,
)
input.oninput = () => setFilter('q', input.value)
field.onchange = () => setFilter('field', field.value)
sort.onchange = () => setFilter('sort', sort.value)
$('ai').onclick = () => toggle('ai')
$('stars').onclick = () => toggle('stars')
$('clear').onclick = reset
$('nav-stars').onclick = () => setFilter('stars', '1')
$('go-mark').onclick = (event) => {
  event.preventDefault()
  jumpTo(shown[Number($<HTMLSelectElement>('pick-mark').value)])
}
setupDialog()
async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(new URL(path, document.baseURI), { cache: 'no-store' })
  if (!res.ok) throw Error(String(res.status))
  return res.json()
}
async function sync() {
  if (loading) return
  loading = true
  try {
    const [data, log] = await Promise.all([
      fetchJson<Snapshot>('deadlines.json'),
      fetchJson<Change[]>('changes.json'),
    ])
    if (data.conferences.length !== 194 || !Array.isArray(log) || !data.collectedAt)
      throw Error('Incomplete snapshot')
    const old = snapshot
    if (!old || old.collectedAt !== data.collectedAt || JSON.stringify(log) !== JSON.stringify(changes)) {
      const seen = new Set(changes.map((ch) => JSON.stringify(ch))),
        fresh = log.filter((ch) => !seen.has(JSON.stringify(ch)))
      snapshot = data
      changes = log
      for (const c of data.conferences) stamps.set(c.id, events(c))
      field.innerHTML =
        '<option value="">전체 분야</option>' +
        [...new Set(data.conferences.map((c) => c.field))]
          .sort()
          .map((f) => '<option>' + html(f) + '</option>')
          .join('')
      refreshSchedule()
      tick()
      if (old && fresh.length) {
        const ch = fresh.at(-1)!,
          c = data.conferences.find((c) => c.id === ch.id)!
        notice(changeText(c, ch) + (fresh.length > 1 ? ' 외 ' + (fresh.length - 1) + '건' : ''))
      }
    }
    lastSync = Date.now()
    const checked = await latestCollection()
    lastCollection = checked ?? data.collectedAt
    $('checked').textContent =
      '마지막 자료 확인　' +
      kst(lastCollection) +
      (checked ? ' (수집 작업)' : ' (저장된 자료)') +
      '　|　브라우저 확인　' +
      kst(lastSync)
    refreshDetails(data.conferences, log, data.collectedAt, lastCollection)
    tick()
  } catch {
    const msg = '일정을 불러오지 못했습니다. 연결 상태를 확인하고 다시 시도하세요.'
    if (snapshot) notice(msg + ' 이전 일정을 표시합니다.')
    else {
      $('rows').innerHTML =
        '<p>' + msg + '</p><button class="btn btn--secondary" id="retry">다시 시도</button>'
      $('next-face').textContent = msg
      $('retry').onclick = sync
    }
  } finally {
    loading = false
  }
}
void sync()
setInterval(sync, 300000)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) void sync()
})
setInterval(() => {
  if (snapshot && Date.now() >= nextRender) refreshSchedule()
  else tick()
}, 1000)
