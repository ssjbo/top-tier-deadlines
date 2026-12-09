import assert from 'node:assert/strict'
import type { Browser } from 'playwright'

/** Exercise the public-origin footer against controlled GitHub responses, without touching the live site. */
export async function checkHealth(browser: Browser, local: string) {
  const page = await browser.newPage()
  let elapsed = 9,
    online = true,
    id = 100
  const origin = 'https://ssjbo.github.io'
  await page.route(origin + '/**', async (r) => {
    const u = new URL(r.request().url())
    if (u.pathname.endsWith('/collection-health.json'))
      return r.fulfill({ json: { runId: 99, time: new Date(Date.now() - 12 * 3600000).toISOString() } })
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
  assert.match(await status.innerText(), /마지막 확인 9시간 전.*지연/)
  assert.match(await page.locator('#checked').innerText(), /마지막 성공 수집/)
  elapsed = 0
  id = 101
  await page.reload()
  await page.waitForFunction(() => document.querySelector<HTMLElement>('#collection-delay')?.hidden)
  online = false
  await page.reload()
  // The fresh run cached by the browser is still used, so an unreachable API raises no warning.
  await page.waitForFunction(() => /마지막/.test(document.querySelector('#checked')?.textContent ?? ''))
  assert.equal(await status.isHidden(), true)
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.waitForFunction(() =>
    /12시간 전/.test(document.querySelector('#collection-delay')?.textContent ?? ''),
  )
  console.log('Footer: missed six-hour run, fresh successful job, and cached result on API failure passed.')
  await page.close()
}
