import assert from 'node:assert/strict'
import type { Page } from 'playwright'
import type { Snapshot } from '../src/model'
export async function checkMap(page: Page, data: Snapshot) {
  const picker = page.locator('#country-picker'),
    map = page.locator('#map-frame'),
    drawing = page.locator('#map-view')
  const byCountry = new Map<string, Set<string>>(),
    absent = new Set<string>(),
    now = Date.now()
  for (const c of data.conferences) {
    const dated = c.rounds
      .flatMap((r) => [r.abstract, r.paper].flatMap((s) => (s ? [{ r, t: Date.parse(s.utc) }] : [])))
      .sort((a, b) => a.t - b.t)
    const r = dated.find((o) => o.t >= now)?.r ?? (c.estimates.length ? undefined : dated.at(-1)?.r)
    if (!r?.hosts?.length && r?.placeKo !== '온라인') absent.add(c.id)
    for (const h of r?.hosts ?? []) {
      const ids = byCountry.get(h.code) ?? new Set()
      ids.add(c.id)
      byCountry.set(h.code, ids)
    }
  }
  await map.scrollIntoViewIfNeeded()
  await page.waitForSelector('#map-points g')
  const codes = await picker
    .locator('option')
    .evaluateAll((opts) => opts.map((e) => (e as HTMLOptionElement).value).filter(Boolean))
  assert.deepEqual(new Set(codes), new Set(byCountry.keys()))
  assert.equal(await page.locator('#missing-hosts').innerText(), '개최지 미정 ' + absent.size + '개')
  const code = byCountry.has('SG') ? 'SG' : codes[0]
  const pt = await page
    .locator('#map-points [data-code="' + code + '"] .hit-dot')
    .first()
    .boundingBox()
  assert.ok(pt)
  const x = pt.x + pt.width / 2,
    y = pt.y + pt.height / 2
  const control = page.locator('#map-reset')
  if (page.viewportSize()!.width >= 1000) {
    const shape = page.locator('#map-land [data-code="' + code + '"]')
    const initial = await shape.evaluate((el) => getComputedStyle(el).fill)
    await page.mouse.move(x, y)
    await page.waitForFunction(
      (c) => document.querySelector('#map-frame')?.getAttribute('data-active') === c,
      code,
    )
    assert.notEqual(initial, await shape.evaluate((el) => getComputedStyle(el).fill))
    await page.waitForFunction(
      () => Number(document.querySelector('#map-view')?.getAttribute('data-zoom')) > 1,
    )
    const start = await drawing.evaluate((el) => getComputedStyle(el).transform)
    for (let i = 0; i < 5; i++) {
      await page.waitForTimeout(130)
      assert.equal(await map.getAttribute('data-active'), code)
    }
    assert.notEqual(await drawing.evaluate((el) => getComputedStyle(el).transform), start)
    await page.mouse.click(x, y)
    await page.mouse.move(0, 0)
    assert.equal(await picker.inputValue(), code)
    await control.click()
    assert.equal(await drawing.getAttribute('data-zoom'), '1')
    await page.waitForTimeout(650)
    await page.mouse.move(x, y)
    await page.waitForTimeout(240)
    await page.mouse.move(0, 0)
    assert.equal(await map.getAttribute('data-active'), '')
    assert.equal(await drawing.getAttribute('data-zoom'), '1')
  } else {
    await page.touchscreen.tap(x, y)
    assert.equal(await picker.inputValue(), code)
    await control.click()
  }
  await picker.focus()
  await picker.press('Home')
  await picker.press('ArrowDown')
  const key = await picker.inputValue()
  assert.ok(key && byCountry.has(key))
  assert.equal(await map.getAttribute('data-active'), key)
  assert.ok(Number(await drawing.getAttribute('data-zoom')) > 1)
  assert.deepEqual(
    new Set(
      await page
        .locator('[data-host-edition]')
        .evaluateAll((nodes) => nodes.map((e) => e.getAttribute('data-host-edition')!)),
    ),
    byCountry.get(key),
  )
  assert.equal(
    await page.locator('#country-events .home-link').count(),
    await page.locator('#country-events article').count(),
  )
  await control.click()
  await page.locator('#map-month').check()
  const month = await page.locator('#month-picker').inputValue()
  const zone = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const monthCountries = new Set(
    data.conferences.flatMap((c) =>
      c.rounds
        .filter((r) => [r.paper, r.abstract].some((s) => s && zone.format(new Date(s.utc)).startsWith(month)))
        .flatMap((r) => (r.hosts ?? []).map((h) => h.code)),
    ),
  )
  assert.equal(await picker.locator('option').count(), monthCountries.size + 1)
  await page.locator('#map-month').uncheck()
  await page.locator('#missing-hosts').click()
  assert.deepEqual(
    new Set(
      await page.locator('#rows .conf-row:visible').evaluateAll((nodes) => nodes.map((e) => e.id.slice(4))),
    ),
    absent,
  )
  await page.locator('#clear').click()
  return {
    mapped: new Set([...byCountry.values()].flatMap((s) => [...s])).size,
    countries: codes.length,
    withoutHost: absent.size,
    mode: page.viewportSize()!.width >= 1000 ? 'hover and keyboard' : 'touch and keyboard',
  }
}
