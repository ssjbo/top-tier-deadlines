import { afterEach, describe, expect, it, vi } from 'vitest'
import { collectionDelay, latestCollection } from '../src/health'

describe('collection status', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('shows a delay only after a six-hour run is missed and labels the elapsed hours', () => {
    const time = '2026-12-07T04:29:20Z'
    expect(collectionDelay(time, Date.parse(time) + 8 * 3600000)).toBe(0)
    expect(collectionDelay(time, Date.parse(time) + 8 * 3600000 + 1)).toBe(8)
    expect(collectionDelay(time, Date.parse(time) + 9.5 * 3600000)).toBe(9)
  })
  it('uses the successful collection job, including when a later publish job fails', async () => {
    vi.stubGlobal('location', { hostname: 'ssjbo.github.io' })
    const setItem = vi.fn()
    vi.stubGlobal('localStorage', { getItem: () => null, setItem })
    const get = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ workflow_runs: [{ id: 53 }, { id: 52 }] }))
      .mockResolvedValueOnce(Response.json({ jobs: [{ name: 'collect', conclusion: 'failure' }] }))
      .mockResolvedValueOnce(
        Response.json({
          jobs: [
            { name: 'publish', conclusion: 'failure' },
            { name: 'collect', conclusion: 'success', completed_at: '2026-12-07T04:29:20Z' },
          ],
        }),
      )
    vi.stubGlobal('fetch', get)
    await expect(latestCollection()).resolves.toEqual({
      record: { time: '2026-12-07T04:29:20Z', runId: 52 },
      verified: true,
    })
    expect(setItem).toHaveBeenCalled()
  })
  it('follows the next page after pending runs and selects the latest successful attempt', async () => {
    vi.stubGlobal('location', { hostname: 'ssjbo.github.io' })
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: vi.fn() })
    const get = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({
          workflow_runs: Array.from({ length: 30 }, (_, i) => ({ id: 100 - i, status: 'queued' })),
        }),
      )
      .mockResolvedValueOnce(
        Response.json({ workflow_runs: [{ id: 69, status: 'completed', run_attempt: 2 }] }),
      )
      .mockResolvedValueOnce(
        Response.json({
          jobs: [
            { name: 'collect', conclusion: 'success', completed_at: '2026-12-07T04:29:20Z' },
            { name: 'collect', conclusion: 'success', completed_at: '2026-12-07T06:19:51Z' },
          ],
        }),
      )
    vi.stubGlobal('fetch', get)
    await expect(latestCollection()).resolves.toEqual({
      verified: true,
      record: { runId: 69, time: '2026-12-07T06:19:51Z' },
    })
    expect(String(get.mock.calls[1][0])).toContain('page=2')
  })
  it('preserves a known confirmation if the API is unavailable', async () => {
    const record = { time: '2026-12-07T04:29:20Z', runId: 52 }
    vi.stubGlobal('location', { hostname: 'ssjbo.github.io' })
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(record) })
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    await expect(latestCollection()).resolves.toEqual({ record, verified: false })
  })
})
