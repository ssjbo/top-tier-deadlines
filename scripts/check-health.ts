import assert from 'node:assert/strict'
import type { Browser } from 'playwright'

/** Exercise the public-origin footer against controlled GitHub responses, without touching the live site. */
export async function checkHealth(browser: Browser, local: string) {
  const page = await browser.newPage()
  let elapsed = 27,
    online = true,
    id = 100
  const origin = 'https://ssjbo.github.io'
  await page.route(origin + '/**', async (r) => {
    const u = new URL(r.request().url())
    if (u.pathname.endsWith('/collection-health.json'))
      return r.fulfill({ json: { runId: 99, time: new Date(Date.now() - 30 * 3600000).toISOString() } })
    await r.fulfill({ response: await page.request.get(local + u.pathname + u.search) })
  })
  await page.route('https://api.github.com/**', async (r) => {
    if (!online) return r.fulfill({ status: 503, body: 'unavailable' })
    const time = new Date(Date.now() - elapsed * 3600000 - 2000).toISOString()
    const json = r.request().url().includes('/jobs?')
      ? { jobs: [{ name: 'collect', conclusion: 'success', completed_at: time }] }
      : { workflow_runs: [{ id, run_attempt: 1 }] }
    await r.fulfill({ json })
  })
  const site = origin + '/top-tier-deadlines/'
  await page.goto(site)
  const status = page.locator('#collection-delay')
  await status.waitFor()
  assert.match(await status.innerText(), /마지막 확인 27시간 전.*지연/)
  assert.match((await page.locator('#collection-link').getAttribute('href')) ?? '', /runs\/100$/)
  elapsed = 0
  id = 101
  await page.reload()
  await page.waitForFunction(() =>
    document.querySelector<HTMLAnchorElement>('#collection-link')?.href.endsWith('/101'),
  )
  assert.ok(await status.isHidden())
  online = false
  await page.reload()
  await status.waitFor()
  assert.match(await status.innerText(), /기록을 확인할 수 없/)
  assert.match((await page.locator('#collection-link').getAttribute('href')) ?? '', /runs\/101$/)
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.waitForFunction(() =>
    document.querySelector<HTMLAnchorElement>('#collection-link')?.href.endsWith('/99'),
  )
  assert.match(await status.innerText(), /30시간 전/)
  console.log('Footer: missed daily run, fresh successful job, and cached result on API failure passed.')
  await page.close()
}
