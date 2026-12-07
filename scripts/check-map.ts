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
  const control = page.locator('#map-reset'),
    svg = page.locator('#world-map')
  const camera = () => drawing.getAttribute('transform'),
    zoom = async () => Number(await drawing.getAttribute('data-zoom'))
  await control.click()
  await svg.scrollIntoViewIfNeeded()
  if (page.viewportSize()!.width >= 1000) {
    const before = await camera()
    for (let i = 0; i < 7; i++) {
      await page.mouse.move(x + (i % 2), y)
      await page.waitForTimeout(150)
      assert.equal(await camera(), before)
    }
    assert.equal(await map.getAttribute('data-active'), code)
    assert.match(await page.locator('#map-name').innerText(), /학회/)
    assert.ok(await page.locator('#country-panel').isHidden())
    await page.mouse.click(x, y)
    assert.equal(await camera(), before)
    assert.ok(await page.locator('#country-panel').isVisible())
    await control.click()
    await page.locator('#zoom-in').click()
    assert.ok((await zoom()) > 1)
    await page.locator('#zoom-out').click()
    assert.equal(await zoom(), 1)
    const box = (await svg.boundingBox())!,
      px = box.x + box.width * 0.45,
      py = box.y + box.height * 0.4
    await page.mouse.move(px, py)
    await page.keyboard.down('Control')
    await page.mouse.wheel(0, -80)
    await page.keyboard.up('Control')
    await page.waitForFunction(
      () => Number(document.querySelector('#map-view')?.getAttribute('data-zoom')) > 1,
    )
    const was = await camera()
    await page.mouse.down()
    await page.mouse.move(px + 40, py + 32, { steps: 5 })
    await page.mouse.up()
    assert.notEqual(await camera(), was)
    const prevY = await page.evaluate(() => scrollY),
      fixed = await camera()
    await page.mouse.wheel(0, 180)
    await page.waitForFunction((y) => scrollY > y, prevY)
    assert.equal(await camera(), fixed)
    await svg.focus()
    await page.keyboard.press('+')
    const k = await zoom()
    await page.keyboard.press('-')
    assert.ok((await zoom()) < k)
    const beforeKey = await camera()
    await page.keyboard.press('ArrowRight')
    assert.notEqual(await camera(), beforeKey)
    await control.click()
  } else {
    await page.touchscreen.tap(x, y)
    assert.equal(await picker.inputValue(), code)
    assert.equal(await zoom(), 1)
    assert.ok(await page.locator('#country-panel').isVisible())
    await control.click()
    const client = await page.context().newCDPSession(page)
    const box = (await svg.boundingBox())!,
      cx = box.x + box.width * 0.5,
      cy = box.y + box.height * 0.38
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [
        { x: cx - 20, y: cy },
        { x: cx + 20, y: cy },
      ],
    })
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [
        { x: cx - 40, y: cy + 8 },
        { x: cx + 40, y: cy + 8 },
      ],
    })
    const pinchedCamera = await camera()
    const pinchedZoom = await zoom()
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [
        { x: cx - 26, y: cy + 18 },
        { x: cx + 54, y: cy + 18 },
      ],
    })
    assert.ok(Math.abs((await zoom()) - pinchedZoom) < 0.000001)
    assert.notEqual(await camera(), pinchedCamera)
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    assert.ok(pinchedZoom > 1)
    const beforeSwipe = await page.evaluate(() => scrollY),
      mapBeforeSwipe = await camera()
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy }] })
    for (let dy = 10; dy <= 90; dy += 10) {
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: cx, y: cy - dy }],
      })
    }
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await page.waitForFunction((y) => scrollY > y, beforeSwipe)
    assert.equal(await camera(), mapBeforeSwipe)
    await control.click()
    await client.detach()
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
  const overlay = page.locator('#country-panel')
  assert.ok(await overlay.isVisible())
  await overlay.evaluate(async (el) => {
    await Promise.all(el.getAnimations().map((a) => a.finished))
  })
  const inside = await overlay.evaluate((el) => {
    const a = el.getBoundingClientRect(),
      b = document.querySelector('#map-frame')!.getBoundingClientRect()
    return a.left >= b.left && a.right <= b.right && a.top >= b.top && a.bottom <= b.bottom
  })
  assert.ok(inside)
  assert.ok(await overlay.locator('article button[data-open]').first().isVisible())
  assert.equal(
    await overlay.locator('h3').innerText(),
    new Intl.DisplayNames('ko', { type: 'region' }).of(key),
  )
  assert.equal(
    await overlay.locator('#country-count').innerText(),
    '개최 학회 ' + byCountry.get(key)!.size + '개',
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
    mode:
      page.viewportSize()!.width >= 1000
        ? 'stable hover, wheel, drag and keyboard'
        : 'tap, pinch and keyboard',
  }
}
