import assert from 'node:assert/strict'
import type { Page } from 'playwright'
import type { Snapshot } from '../src/model'
export async function checkDashboard(page: Page, data: Snapshot) {
  const now = await page.evaluate(() => Date.now())
  const counts: Record<string, number> = { all: data.conferences.length }
  counts.open = data.conferences.filter((c) =>
    c.rounds.some((r) => [r.abstract, r.paper].some((s) => s && Date.parse(s.utc) >= now)),
  ).length
  counts.week = await page.locator('#rows .conf-row[data-band="week"]').count()
  counts.month = counts.week + (await page.locator('#rows .conf-row[data-band="month"]').count())
  for (const [scope, num] of Object.entries(counts)) {
    const tile = page.locator('button[data-scope="' + scope + '"]')
    assert.equal(Number(await tile.locator('strong').textContent()), num)
    await tile.click()
    assert.equal(await page.locator('#rows .conf-row:visible').count(), num)
    await tile.click()
  }
  await page.locator('#calendar-tab').focus()
  await page.keyboard.press('End')
  assert.equal(await page.locator('#map-tab').getAttribute('aria-selected'), 'true')
  assert.equal(new URL(page.url()).searchParams.get('tab'), 'map')
  {
    // The frame has the map's own proportions, so there is no empty band above or below the map.
    const frame = await page.locator('#map-frame').boundingBox(),
      map = await page.locator('#world-map').boundingBox()
    assert.ok(frame && map)
    assert.ok(Math.abs(map.width / map.height - 640 / 340) < 0.03, 'The map should keep its own proportions')
    assert.ok(map.width > frame.width - 3, 'The map should span its frame')
    if (page.viewportSize()!.width >= 1024)
      assert.ok(map.height > frame.height - 3, 'The map should fill its frame from top to bottom')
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
