import { checkDashboard } from './check-dashboard'
import { checkMap } from './check-map'
import assert from 'node:assert/strict'
import type { Page } from 'playwright'
import type { Snapshot } from '../src/model'

/** Run the same checks on the production build and on the deployed Pages URL. */
export async function checkSchedule(page: Page) {
  const data: Snapshot = await (await page.request.get(new URL('deadlines.json', page.url()).href)).json()
  const byId = new Map(data.conferences.map((c) => [c.id, c]))
  const sections = await page.locator('main > section').evaluateAll((nodes) => nodes.map((e) => e.id))
  assert.deepEqual(sections, ['calendar', 'schedule'])
  assert.equal(await page.locator('.hero-text, .hero, #collage, #toggle-groups, #month-events').count(), 0)
  const opening = await page.evaluate(() => {
    const grid = document.querySelector('#month-days')!.getBoundingClientRect()
    const wrap = document.querySelector('#calendar > .wrap')!.getBoundingClientRect()
    const map = document.querySelector('#map-section')!.getBoundingClientRect()
    return { grid: grid.width, container: wrap.width, bottom: grid.bottom + scrollY, map: map.top + scrollY }
  })
  assert.ok(Math.abs(opening.grid - opening.container) < 1)
  const counts = await checkDashboard(page, data)
  const rows = page.locator('#rows .conf-row:visible')
  assert.equal(await rows.count(), 194)
  const checked = await rows.evaluateAll((items) =>
    items.map((row) => {
      const title = row.querySelector<HTMLElement>('.full-name')!,
        field = row.querySelector<HTMLElement>('.field-name')!
      const a = row.querySelector<HTMLAnchorElement>('.home-link')!
      const children = [...row.querySelectorAll<HTMLElement>('.row-head > *, .full-name, .row-facts > *')]
      const within = children.every((el) => {
        const b = el.getBoundingClientRect(),
          parent = row.getBoundingClientRect()
        return (
          b.width > 0 &&
          b.height > 0 &&
          b.left >= parent.left - 1 &&
          b.right <= parent.right + 1 &&
          b.bottom <= parent.bottom + 1 &&
          el.scrollWidth <= el.clientWidth + 2
        )
      })
      const boxes = children.map((el) => el.getBoundingClientRect())
      const overlap = boxes.some((p, i) =>
        boxes
          .slice(i + 1)
          .some(
            (q) =>
              Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 &&
              Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1,
          ),
      )
      return {
        id: row.id.slice(4),
        group: Number(row.closest('[data-group]')?.getAttribute('data-group')),
        year: Number(row.querySelector<HTMLElement>('.row-main')!.dataset.year),
        slot: Number(row.querySelector<HTMLElement>('.row-main')!.dataset.slot),
        band: row.querySelector<HTMLElement>('.when')!.dataset.band,
        forecast: row.querySelector<HTMLElement>('.row-main')!.dataset.estimate === '1',
        name: title.innerText,
        field: field.innerText,
        href: a.getAttribute('href'),
        target: a.target,
        insideButton: a.closest('button') !== null,
        height: a.getBoundingClientRect().height,
        accessible: a.getAttribute('aria-label'),
        within,
        overlap,
      }
    }),
  )
  assert.equal(new Set(checked.map((c) => c.id)).size, 194)
  const fmt = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Seoul',
  })
  const now = await page.evaluate(() => Date.now())
  const dayAt = (t: number) => Date.parse(fmt.format(new Date(t))) / 86400000
  for (const item of checked) {
    const c = byId.get(item.id)!
    const selected = c.rounds.find((r) => r.year === item.year && r.slot === item.slot)
    const r = (item.forecast ? c.estimates : c.rounds).find(
      (r) => r.year === item.year && r.slot === item.slot,
    )
    const t = r?.paper && Date.parse(r.paper.utc)
    const days = t && t >= now ? dayAt(t) - dayAt(now) : -1
    assert.equal(
      item.band,
      days < 0 ? 'inactive' : days <= 7 ? 'week' : days <= 30 ? 'month' : days <= 60 ? 'two-months' : 'later',
    )
    const official =
      !item.forecast && selected?.url && /^https?:\/\//.test(selected.url) ? selected.url : c.url
    assert.equal(item.href, new URL(official).href)
    assert.equal(item.name, c.name)
    assert.equal(item.field, c.field)
    assert.ok(
      item.href &&
        /^https?:\/\//.test(item.href) &&
        item.target === '_blank' &&
        !item.insideButton &&
        item.height >= 44,
    )
    assert.ok(item.accessible?.includes(c.abbr))
    assert.ok(item.within && !item.overlap, 'Row clipping or overlap: ' + JSON.stringify(item))
  }
  const picker = page.locator('#month-picker'),
    original = await picker.inputValue()
  const expected = (month: string, includeEstimates = true, tiers: number[] = []) =>
    data.conferences
      .filter((c) => !tiers.length || tiers.includes(c.tier))
      .flatMap((c) =>
        [...c.rounds, ...(includeEstimates ? c.estimates : [])].flatMap((r) =>
          [r.abstract, r.paper].filter((s) => s && fmt.format(new Date(s.utc)).startsWith(month)),
        ),
      )
  async function monthCount(includeEstimates = true, ...tiers: number[]) {
    const value = await picker.inputValue(),
      expectedCount = expected(value, includeEstimates, tiers).length
    const gridCount = await page
      .locator('#month-days [data-count]')
      .evaluateAll((cells) => cells.reduce((a, c) => a + Number(c.getAttribute('data-count')), 0))
    assert.equal(gridCount, expectedCount)
    assert.equal(
      (await page.locator('#month-total').innerText()).replace(/\s+/g, ' '),
      '마감 ' + expectedCount + '건 한국 시간',
    )
    const cells = await page.locator('#month-days .date-cell').evaluateAll((es) =>
      es.map((e) => ({
        count: Number(e.getAttribute('data-count')),
        chips: e.querySelectorAll('.day-chip').length,
      })),
    )
    const width = page.viewportSize()!.width
    const chipLimit = width < 640 ? 0 : width < 1100 ? 4 : 5
    assert.ok(cells.every((c) => c.chips === Math.min(chipLimit, c.count)))
    return { month: value, data: expectedCount, grid: gridCount }
  }
  const confirmed = checked
    .filter((i) => i.group < 4)
    .map((i) => {
      const r = byId.get(i.id)!.rounds.find((r) => r.year === i.year && r.slot === i.slot)!
      return Math.min(
        ...[r.abstract, r.paper].filter((x) => x && Date.parse(x.utc) >= now).map((x) => Date.parse(x!.utc)),
      )
    })
  assert.deepEqual(
    confirmed,
    [...confirmed].sort((a, b) => a - b),
  )
  const current = await monthCount()
  let other
  if (await page.locator('#next-month').isEnabled()) {
    await page.locator('#next-month').click()
    assert.notEqual(await picker.inputValue(), original)
    other = await monthCount()
    await page.locator('#prev-month').click()
  } else {
    await page.locator('#prev-month').click()
    other = await monthCount()
    await page.locator('#next-month').click()
  }
  assert.equal(await picker.inputValue(), original)
  const monthOptions = picker.locator('option')
  await picker.selectOption((await monthOptions.first().getAttribute('value')) ?? '')
  assert.ok(await page.locator('#prev-month').isDisabled())
  await picker.selectOption((await monthOptions.last().getAttribute('value')) ?? '')
  assert.ok(await page.locator('#next-month').isDisabled())
  await page.locator('#this-month').click()
  assert.equal(await picker.inputValue(), original)
  await page.locator('#include-estimates').uncheck()
  await monthCount(false)
  await page.locator('#include-estimates').check()
  const chosen = page.locator('#month-days .date-cell:not([data-count="0"])').first()
  if (await chosen.count()) {
    const n = Number(await chosen.getAttribute('data-count'))
    await chosen.locator('[data-day]').click()
    assert.equal(await page.locator('#day-items .agenda-item').count(), n)
    await page.locator('#day-items button[data-open]').first().click()
    assert.ok(await page.locator('#detail').isVisible())
    await page.keyboard.press('Escape')
    await page.locator('#day-close').click()
  }
  const first = page.locator('#month-days [data-day]').first()
  await first.focus()
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.locator(':focus').getAttribute('data-day'), original + '-02')
  const tier = (n: number) => page.locator(`#calendar-pane [data-tier="${n}"]`)
  await tier(1).click()
  await monthCount(true, 1)
  assert.equal(await rows.count(), data.conferences.filter((c) => c.tier === 1).length)
  await tier(2).click()
  await monthCount(true, 1, 2)
  assert.equal(await page.locator('#filters [data-tier][aria-pressed="true"]').count(), 2)
  await tier(1).click()
  await monthCount(true, 2)
  await tier(2).click()
  await monthCount()
  await tier(4).click()
  await page.locator('#clear').click()
  assert.equal(await tier(4).getAttribute('aria-pressed'), 'false')
  await page.locator('#map-tab').click()
  const map = await checkMap(page, data)
  await page.locator('#calendar-tab').click()
  return {
    counts,
    map,
    width: page.viewportSize()?.width,
    visibleRows: checked.length,
    fullNames: checked.length,
    fields: checked.length,
    homeLinks: checked.length,
    confirmedAscending: confirmed.length,
    current,
    other,
  }
}
