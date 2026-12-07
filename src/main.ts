import type { Entry, Snapshot, Change } from './model'
import { latestCollection } from './health'
import { DAY, events, group, groupNames, kindName, kst, remaining, type Occurrence } from './time'
import { byHost, hostEditions } from './host-groups'
import { updateAgenda } from './agenda'
import { daysInMonth, koreaDate, monthName, monthRange } from './month'
import { conferenceRow } from './conference-row'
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
const groupOpen = new Map<number, boolean>()
const rowsContainer = $('rows')
const toggleGroups = $<HTMLButtonElement>('toggle-groups')
const visibleGroups = () => rowsContainer.querySelectorAll<HTMLDetailsElement>('details[data-group]')
function updateGroupButton() {
  toggleGroups.hidden = !rowsContainer.querySelector('details')
  toggleGroups.textContent = rowsContainer.querySelector('details:not([open])') ? '모두 펼치기' : '모두 접기'
}
const stamps = new Map<string, Occurrence[]>()
let months: string[] = [],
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
function paintHero(all: Occurrence[], monthItems: Occurrence[], now: number) {
  const first = all.find((o) => !o.estimated) ?? all[0]
  const m = koreaDate(now).slice(0, 7),
    days = daysInMonth(m)
  const counts = new Map<string, number>()
  for (const o of monthItems) {
    const key = koreaDate(o.t)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  $('calendar-face').innerHTML =
    '<div class="cal-head"><b>' +
    monthName(m) +
    '</b><span>전체 달력 보기</span></div><div class="cal-grid">' +
    [...'일월화수목금토'].map((x) => '<small>' + x + '</small>').join('') +
    '<i></i>'.repeat(new Date(days[0] + 'T00:00:00Z').getUTCDay()) +
    days
      .map(
        (d) =>
          '<span' +
          (counts.has(d) ? ' class="circled"' : '') +
          ' title="' +
          Number(d.slice(8)) +
          '일 마감 ' +
          (counts.get(d) ?? 0) +
          '건">' +
          Number(d.slice(8)) +
          '</span>',
      )
      .join('') +
    '</div>'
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
}
function render() {
  controls()
  if (!snapshot) return
  const now = Date.now()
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
      up = es.filter((o) => o.t >= now)
    all.push(...es)
    const chosen = up.find((o) => !o.estimated) ?? up[0] ?? es.filter((o) => !o.estimated).at(-1)
    rows.push({ c, o: chosen, g: group(chosen, now) })
  }
  all.sort((a, b) => a.t - b.t)
  const upcoming = all.filter((o) => o.t >= now)
  paintHero(upcoming, all, now)
  updateAgenda(all, months, entries)
  const missing = params.get('missing')
  if (missing) {
    const ids = byHost(hostEditions(entries, all, missing === 'all' ? '' : missing)).missing
    for (let i = rows.length - 1; i >= 0; i--) if (!ids.has(rows[i].c.id)) rows.splice(i, 1)
  }
  rows.sort(
    (a, b) =>
      a.g - b.g ||
      (sort.value === 'tier' ? a.c.tier - b.c.tier : 0) ||
      (sort.value === 'name' ? a.c.abbr.localeCompare(b.c.abbr) : 0) ||
      (a.g === 5 ? -1 : 1) * ((a.o?.t ?? Infinity) - (b.o?.t ?? Infinity)) ||
      a.c.abbr.localeCompare(b.c.abbr),
  )
  const changed = new Set(changes.filter((ch) => recent(ch, now)).map((ch) => ch.id))
  const total = snapshot.conferences.length
  const filtered = missing || query || tiers || field.value || params.has('ai') || params.has('stars')
  const count = filtered ? `${total}개 중 ${rows.length}개` : `학회 ${total}개`
  $('result-count').textContent = count
  for (const group of visibleGroups()) groupOpen.set(Number(group.dataset.group), group.open)
  rowsContainer.innerHTML =
    groupNames
      .map((name, i) => {
        const rs = rows.filter((x) => x.g === i)
        if (!rs.length) return ''
        const open = groupOpen.get(i) ?? true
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
          rs.map(({ c, o, g }) => conferenceRow(c, o, g, now, changed.has(c.id), stars.has(c.id))).join('') +
          '</details>'
        )
      })
      .join('') || '<p>선택한 조건에 맞는 학회가 없습니다. 필터를 초기화해 전체 일정을 확인하세요.</p>'
  updateGroupButton()
  nextRender = Math.min(now + 60000, ...upcoming.map((o) => o.t + 1))
  tick()
}
function refreshSchedule() {
  const focused = document.activeElement as HTMLElement | null
  const row = focused?.closest<HTMLElement>('.conf-row')
  const group = focused?.closest<HTMLElement>('[data-group]')
  render()
  if (!focused || focused.isConnected) return
  let restore: HTMLElement | null = null
  if (row)
    restore =
      document.getElementById(row.id)?.querySelector(focused.matches('.star') ? '.star' : '.row-main') ?? null
  else if (focused.matches('summary') && group)
    restore = document.querySelector('[data-group="' + group.dataset.group + '"] summary')
  else if (focused.dataset.open) restore = document.querySelector('#next-face button')
  restore?.focus({ preventScroll: true })
}
function tick() {
  for (const el of document.querySelectorAll<HTMLElement>('[data-clock]'))
    el.textContent = remaining(Number(el.dataset.clock) - Date.now(), true) + ' 남음'
}
document.addEventListener('click', (e) => {
  const btn = (e.target as Element).closest<HTMLButtonElement>('button')
  if (!btn) {
    const target = e.target as Element
    if (!target.closest('a') && !getSelection()?.toString())
      target.closest('.conf-row')?.querySelector<HTMLButtonElement>('.row-main')?.click()
    return
  }
  const { star, open, tier: n } = btn.dataset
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
      showDetails(c, changes, snapshot.collectedAt, lastCollection, {
        year: Number(btn.dataset.year),
        slot: Number(btn.dataset.slot),
        estimated: btn.dataset.estimate === '1',
      })
      tick()
    }
  }
})
rowsContainer.addEventListener('toggle', updateGroupButton, true)
toggleGroups.onclick = () => {
  const open = !!rowsContainer.querySelector('details:not([open])')
  for (const group of visibleGroups()) group.open = open
  updateGroupButton()
}
input.oninput = () => setFilter('q', input.value)
field.onchange = () => setFilter('field', field.value)
sort.onchange = () => setFilter('sort', sort.value)
$('ai').onclick = () => toggle('ai')
$('stars').onclick = () => toggle('stars')
$('clear').onclick = reset
$('nav-stars').onclick = () => setFilter('stars', '1')
$('missing-hosts').onclick = () => {
  setFilter('missing', $('missing-hosts').dataset.mode ?? 'all')
  for (const g of visibleGroups()) g.open = true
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
      months = monthRange([...stamps.values()].flat())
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
