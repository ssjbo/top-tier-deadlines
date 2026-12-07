import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { mkdtempSync, readFileSync, writeFileSync, existsSync, mkdirSync, cpSync, rmSync } from 'node:fs'
import { join, resolve, extname } from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import assert from 'node:assert/strict'
import type { Snapshot, Change } from '../src/model'
const root = process.cwd(),
  scratch = join(root, '.scratch')
mkdirSync(scratch, { recursive: true })
const dir = mkdtempSync(join(scratch, 'browser-'))
cpSync('data', join(dir, 'data'), { recursive: true })
mkdirSync(join(dir, 'public'))
for (const n of ['deadlines.json', 'changes.json']) cpSync('public/' + n, join(dir, 'public', n))
const file = join(dir, 'public/deadlines.json'),
  snapshot: Snapshot = JSON.parse(readFileSync(file, 'utf8'))
const actual = Date.now()
const c = snapshot.conferences.find(
  (x) =>
    x.status === '확정' && x.rounds.some((r) => r.paper && Date.parse(r.paper.utc) > actual + 3 * 86400000),
)!
const round = c.rounds.find((r) => r.paper && Date.parse(r.paper.utc) > actual + 3 * 86400000)!
const real = round.paper!.utc
round.paper!.utc = new Date(Date.parse(real) - 86400000).toISOString()
writeFileSync(file, JSON.stringify(snapshot))
const prefix = '/top-tier-deadlines/'
const types: Record<string, string> = {
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.css': 'text/css',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
}
const server = createServer((req, res) => {
  const path = new URL(req.url!, 'http://localhost').pathname
  if (!path.startsWith(prefix)) {
    res.writeHead(404).end()
    return
  }
  const rel = path.slice(prefix.length) || 'index.html',
    base = ['changes.json', 'deadlines.json'].includes(rel) ? join(dir, 'public') : join(root, 'dist')
  const target = resolve(base, rel)
  if (!target.startsWith(base + '/') || !existsSync(target)) {
    res.writeHead(404).end()
    return
  }
  res
    .writeHead(200, {
      'Content-Type': types[extname(target)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    })
    .end(readFileSync(target))
})
await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok))
const address = server.address() as { port: number }
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('http://127.0.0.1:' + address.port + prefix)
  await page.waitForSelector('.face-link')
  await page.evaluate(() => document.fonts.ready)
  const widths = await page.locator('.live-clock').evaluate((el) => {
    const probe = el.cloneNode(false) as HTMLElement
    probe.removeAttribute('data-clock')
    Object.assign(probe.style, { position: 'absolute', visibility: 'hidden', width: 'max-content' })
    el.parentElement!.append(probe)
    const widths = ['11:11:11', '00:00:00', '88:88:88'].map((text) => {
      probe.textContent = text
      return probe.getBoundingClientRect().width
    })
    probe.remove()
    return widths
  })
  assert.ok(Math.max(...widths) - Math.min(...widths) < 0.1)
  console.log('Countdown digit widths:', widths.join(', '), 'px')
  await page.locator('#q').fill(c.abbr)
  await page.locator('[data-star="' + c.id + '"]').click()
  await page.reload()
  await page.waitForSelector('[data-star="' + c.id + '"][aria-pressed="true"]')
  assert.equal(await page.locator('#q').inputValue(), c.abbr)
  await page.locator('.row-main[data-open="' + c.id + '"]').click()
  assert.equal(await page.locator('dialog').evaluate((el) => (el as HTMLDialogElement).open), true)
  const download = page.waitForEvent('download')
  await page.locator('#ics').click()
  assert.match((await download).suggestedFilename(), /\.ics$/)
  await page.keyboard.press('Escape')
  await promisify(execFile)(
    process.execPath,
    [join(root, 'node_modules/tsx/dist/cli.mjs'), join(root, 'scripts/collect.ts')],
    { cwd: dir },
  )
  const history: Change[] = JSON.parse(readFileSync(join(dir, 'public/changes.json'), 'utf8'))
  const ch = history.at(-1)!
  assert.equal(ch.id, c.id)
  assert.equal(ch.before?.utc, round.paper!.utc)
  assert.equal(ch.after?.utc, real)
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await page.waitForSelector('#notice.visible')
  assert.match(await page.locator('#notice').innerText(), /바뀌었습니다/)
  assert.equal(await page.locator('#row-' + c.id + ' .changed').count(), 1)
  console.log('Isolated real collection and live notification:', await page.locator('#notice').innerText())
  await page.locator('#q').fill('제로찾기-absent')
  await page.getByText('선택한 조건에 맞는 학회가 없습니다.', { exact: false }).waitFor()
  await page.locator('#clear').click()
  await page.locator('.ticks').focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  assert.ok(await page.locator(':focus').getAttribute('data-open'))
  for (const width of [1440, 1024, 820, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'Overflow at ' + width,
    )
    if (width === 320) {
      assert.ok(
        await page.locator('.nav__toggle').evaluate((el) => el.getBoundingClientRect().right <= innerWidth),
      )
    }
  }
  assert.deepEqual(errors, [])
  console.log('Subpath, six widths, filters, favorites, keyboard, ICS and badge passed.')
} finally {
  await browser.close()
  server.close()
  rmSync(dir, { recursive: true, force: true })
}
