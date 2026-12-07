import assert from 'node:assert/strict'
import type { Browser } from 'playwright'
import type { Snapshot, Stamp } from '../src/model'

const referenceTime = '2026-12-07T17:40:00+09:00'
const cases = [
  ['ISCA', 'abstract', 7, '오늘'],
  ['CODASPY', 'paper', 8, 'D-1'],
  ['ICS', 'paper', 8, 'D-1'],
  ['CCGrid', 'paper', 9, 'D-2'],
  ['PODS', 'paper', 11, 'D-4'],
  ['ISCA', 'paper', 14, 'D-7'],
] as const

// Preserve the reported dates in this regression test when the live feed rolls over.
function historicalFixture(data: Snapshot): Snapshot {
  return {
    ...data,
    conferences: data.conferences.map((c) => {
      const dates = cases.filter(([abbr]) => abbr === c.abbr)
      if (!dates.length) return { ...c, status: '미정', rounds: [], estimates: [] }
      const stamps: Partial<Record<'abstract' | 'paper', Stamp>> = {}
      for (const [, kind, day] of dates) {
        const local = '2026-12-' + String(day).padStart(2, '0') + 'T20:59:00'
        stamps[kind] = { local, utc: new Date(local + '+09:00').toISOString(), zone: 'Asia/Seoul' }
      }
      if (c.abbr === 'CODASPY')
        stamps.abstract = { local: '2026-12-01T20:59:00', utc: '2026-12-01T11:59:00Z', zone: 'Asia/Seoul' }
      const round = {
        year: 2027,
        slot: 1,
        label: '',
        abstract: null,
        paper: null,
        event: '',
        place: '',
        url: c.url,
        source: c.url,
        ...stamps,
      }
      return { ...c, status: '확정', rounds: [round], estimates: [] }
    }),
  }
}

export async function checkDday(browser: Browser, url: string, fixture?: Snapshot) {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    timezoneId: 'America/New_York',
  })
  try {
    if (fixture)
      await page.route('**/deadlines.json', (route) => route.fulfill({ json: historicalFixture(fixture) }))
    await page.clock.setFixedTime(new Date(referenceTime))
    await page.goto(url)
    await page.waitForSelector('.conf-row')
    const scope = (name: string) => page.locator('button[data-scope="' + name + '"]')
    const tiles: Record<string, number> = {}
    for (const name of ['all', 'open', 'month', 'week'])
      tiles[name] = Number(await scope(name).locator('strong').innerText())
    const red = await page.locator('.conf-row[data-band="week"]').count()
    assert.equal(tiles.week, red)
    assert.equal(tiles.month, red + (await page.locator('.conf-row[data-band="month"]').count()))
    await scope('week').click()
    assert.equal(await page.locator('.conf-row:visible').count(), red)
    await scope('week').click()
    const result: Record<string, string> = {}
    const row = (abbr: string) =>
      page.locator('.conf-row').filter({
        has: page.locator('.home-link[aria-label="' + abbr + ' 홈페이지 (새 탭)"]'),
      })
    for (const [abbr, kind, day, expected] of cases) {
      if (kind === 'paper') assert.equal(await row(abbr).locator('.when').innerText(), expected)
      const chip = page
        .locator('[data-day="2026-12-' + String(day).padStart(2, '0') + '"] .day-chip.' + kind)
        .filter({ has: page.getByText(abbr, { exact: true }) })
      assert.equal(await chip.getAttribute('data-band'), 'week')
      assert.ok((await chip.getAttribute('title'))?.endsWith(' / ' + expected))
    }
    // This abstract has passed even though the same round's paper deadline is tomorrow.
    const oldAbstract = page
      .locator('[data-day="2026-12-01"] .day-chip.abstract')
      .filter({ hasText: 'CODASPY' })
    assert.equal(await oldAbstract.getAttribute('data-band'), 'inactive')
    assert.ok((await oldAbstract.getAttribute('title'))?.endsWith(' / D+6'))
    await page.locator('[data-day="2026-12-07"]').click()
    const iscaDay = page
      .locator('#day-items .agenda-item')
      .filter({ has: page.getByRole('button', { name: 'ISCA', exact: true }) })
    assert.equal(await iscaDay.locator('.due-chip').innerText(), '오늘')
    await iscaDay.locator('button').click()
    await page.locator('#detail .due-chip[aria-label="초록 마감 오늘"]').first().waitFor()
    await page.locator('#detail .due-chip[aria-label="논문 마감 D-7"]').first().waitFor()
    await page.keyboard.press('Escape')
    await page.locator('[data-view=cards]').click()
    for (const [abbr, kind, , expected] of cases) {
      const name = kind === 'abstract' ? '초록 마감' : '논문 마감'
      const chip = row(abbr)
        .locator('.card-dates li')
        .filter({ has: page.getByText(name, { exact: true }) })
        .locator('.due-chip')
      result[abbr + ' ' + name] = await chip.innerText()
      assert.equal(result[abbr + ' ' + name], expected)
      assert.equal(await chip.getAttribute('data-band'), 'week')
    }
    if (fixture) {
      // Keep the page open through a Korean midnight between the usual one-minute redraws.
      await page.clock.setFixedTime(new Date('2026-12-07T23:59:57+09:00'))
      await page.locator('[data-view=rows]').click()
      const isca = row('ISCA')
      await isca.locator('.row-main').click()
      await page.locator('#detail .due-chip[aria-label="초록 마감 마감됨"]').first().waitFor()
      await page.clock.setFixedTime(new Date('2026-12-08T00:00:00+09:00'))
      await page.locator('#detail .due-chip[aria-label="논문 마감 D-6"]').first().waitFor({ timeout: 5000 })
      assert.equal(await isca.locator('.when').textContent(), 'D-6')
      assert.equal(await row('CODASPY').locator('.when').textContent(), '오늘')
    }
    return { time: referenceTime, cases: result, tiles, redRows: red }
  } finally {
    await page.close()
  }
}
