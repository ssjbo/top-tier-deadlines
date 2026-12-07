import assert from 'node:assert/strict'
import type { Page } from 'playwright'
import type { Snapshot } from '../src/model'
export async function checkDashboard(page: Page, data: Snapshot) {
  const now = Date.now(),
    day = 86400000
  const counts: Record<string, number> = { all: data.conferences.length }
  counts.open = data.conferences.filter((c) =>
    c.rounds.some((r) => [r.abstract, r.paper].some((s) => s && Date.parse(s.utc) >= now)),
  ).length
  for (const [key, n] of [
    ['week', 7],
    ['month', 30],
  ] as const)
    counts[key] = data.conferences.filter((c) =>
      c.rounds.some(
        (r) => r.paper && Date.parse(r.paper.utc) >= now && Date.parse(r.paper.utc) <= now + n * day,
      ),
    ).length
  for (const [scope, num] of Object.entries(counts)) {
    const tile = page.locator('button[data-scope="' + scope + '"]')
    assert.equal(Number(await tile.locator('strong').textContent()), num)
    await tile.click()
    assert.equal(await page.locator('#rows .conf-row:visible').count(), num)
    await tile.click()
  }
  const scheduleY = () =>
    page.locator('#schedule').evaluate((e) => Math.round(e.getBoundingClientRect().top + scrollY))
  const y = await scheduleY()
  await page.locator('#calendar-tab').focus()
  await page.keyboard.press('End')
  assert.equal(await page.locator('#map-tab').getAttribute('aria-selected'), 'true')
  assert.equal(new URL(page.url()).searchParams.get('tab'), 'map')
  assert.equal(await scheduleY(), y)
  if (page.viewportSize()!.width >= 1024) {
    const map = await page.locator('#world-map').boundingBox(),
      pane = await page.locator('#map-section').boundingBox()
    assert.ok(map && pane && map.height > pane.height * 0.7, 'The map should fill its shared tab panel')
  }
  await page.reload()
  await page.waitForSelector('.conf-row')
  assert.ok(await page.locator('#map-frame').isVisible())
  await page.locator('#map-tab').focus()
  await page.keyboard.press('Home')
  assert.ok(await page.locator('#month-days').isVisible())
  const group = page.locator('#rows details').first(),
    visible = page.locator('.conf-row:visible')
  await group.locator('summary').click()
  const fewer = await visible.count()
  assert.ok(fewer < 194 && fewer > 0)
  await page.locator('button[data-view=cards]').click()
  assert.equal(await visible.count(), fewer)
  await group.locator('summary').click()
  assert.equal(await page.locator('.conf-card:visible').count(), 194)
  const card = page.locator('.conf-card').first()
  assert.ok(await card.locator('.full-name').getAttribute('title'))
  assert.equal(await page.locator('.conf-card .field-name[data-field-color]').count(), 194)
  const download = page.waitForEvent('download')
  await page.locator('.conf-card [data-ics]').first().click()
  assert.match((await download).suggestedFilename(), /\.ics$/)
  await card.locator('.row-main').click()
  assert.ok(await page.locator('#detail').isVisible())
  await page.keyboard.press('Escape')
  const url = new URL(page.url())
  assert.equal(url.searchParams.get('view'), 'cards')
  url.searchParams.delete('view')
  await page.goto(url.href)
  await page.waitForSelector('.conf-card')
  assert.equal(await page.locator('.conf-card:visible').count(), 194)
  await page.locator('button[data-view=rows]').click()
  return counts
}
