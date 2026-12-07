import { checkMap } from './check-map'
import assert from 'node:assert/strict'
import type { Page } from 'playwright'
import type { Snapshot } from '../src/model'

/** Run the same checks on the production build and on the deployed Pages URL. */
export async function checkSchedule(page: Page) {
  const data: Snapshot = await (await page.request.get(new URL('deadlines.json', page.url()).href)).json()
  const byId = new Map(data.conferences.map((c) => [c.id, c]))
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
        year: Number(row.querySelector<HTMLElement>('.row-main')!.dataset.year),
        slot: Number(row.querySelector<HTMLElement>('.row-main')!.dataset.slot),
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
  for (const item of checked) {
    const c = byId.get(item.id)!
    const selected = c.rounds.find((r) => r.year === item.year && r.slot === item.slot)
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
  const fmt = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Seoul',
  })
  const expected = (month: string, includeEstimates = true, tier = 0) =>
    data.conferences
      .filter((c) => !tier || c.tier === tier)
      .flatMap((c) =>
        [...c.rounds, ...(includeEstimates ? c.estimates : [])].flatMap((r) =>
          [r.abstract, r.paper].filter((s) => s && fmt.format(new Date(s.utc)).startsWith(month)),
        ),
      )
  async function monthCount(includeEstimates = true, tier = 0) {
    const value = await picker.inputValue(),
      expectedCount = expected(value, includeEstimates, tier).length
    const gridCount = await page
      .locator('#month-days [data-count]')
      .evaluateAll((cells) => cells.reduce((a, c) => a + Number(c.getAttribute('data-count')), 0))
    const listed = await page.locator('#month-events [data-occurrence]').count()
    assert.equal(gridCount, expectedCount)
    assert.equal(listed, expectedCount)
    assert.equal(await page.locator('#month-events .home-link').count(), expectedCount)
    return { month: value, data: expectedCount, grid: gridCount, list: listed }
  }
  const current = await monthCount()
  if (await page.locator('#month-pages').isVisible()) {
    const top = page.locator('#month-events [data-occurrence]:visible').first()
    const first = await top.getAttribute('data-occurrence')
    await page.locator('#month-pages [data-next]').click()
    assert.notEqual(await top.getAttribute('data-occurrence'), first)
    await page.locator('#month-pages [data-prev]').click()
    await page.locator('#month-pages [data-all]').click()
    assert.equal(await page.locator('#all-items-content [data-occurrence]:visible').count(), current.data)
    await page.locator('#all-items-close').click()
  }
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
  await page.locator('button[data-tier="1"]').click()
  await monthCount(true, 1)
  assert.equal(await rows.count(), data.conferences.filter((c) => c.tier === 1).length)
  await page.locator('#clear').click()
  const map = await checkMap(page, data)
  return {
    map,
    width: page.viewportSize()?.width,
    visibleRows: checked.length,
    fullNames: checked.length,
    fields: checked.length,
    homeLinks: checked.length,
    openGroups: await page.locator('#rows details[open]').count(),
    current,
    other,
  }
}
