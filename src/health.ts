const base = 'https://api.github.com/repos/ssjbo/top-tier-deadlines/actions'
const storageKey = 'latest-successful-collection-v1'

import type { Run } from './update-log'
// The successful runs on the newest page of the run list, kept for the collection log.
let listed: Run[] = []
export const collectionRuns = () => listed
export const successfulRuns = (runs: any[]): Run[] =>
  runs
    .filter((r) => r.conclusion === 'success' && r.updated_at)
    .map((r) => ({ start: r.run_started_at ?? r.created_at, end: r.updated_at, url: r.html_url }))

export interface Collection {
  time: string
  runId: number
}
const valid = (value: unknown): value is Collection => {
  const entry = value as Collection | null
  return (
    !!entry && Number.isSafeInteger(entry.runId) && entry.runId > 0 && Number.isFinite(Date.parse(entry.time))
  )
}
export function collectionDelay(time: string, now = Date.now()) {
  const age = now - Date.parse(time)
  // Collection runs every six hours; warn only when a whole run has been missed, with two hours for GitHub's late starts.
  return age > 8 * 3600000 ? Math.floor(age / 3600000) : 0
}

async function request(path: string) {
  const url = new URL(base + path)
  // A shared API cache can serve an earlier run list even with the browser cache bypassed.
  url.searchParams.set('checked', String(Math.floor(Date.now() / 300000)))
  const response = await fetch(url, {
    cache: 'no-store',
    credentials: 'omit',
    signal: AbortSignal.timeout(6000),
  })
  if (!response.ok) throw new Error(String(response.status))
  return response.json()
}

export async function latestCollection(): Promise<{ record: Collection | null; verified: boolean }> {
  if (location.hostname !== 'ssjbo.github.io') return { record: null, verified: false }
  let previous: Collection | null = null
  try {
    const item = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (valid(item)) previous = item
  } catch {}
  try {
    let newest = await findSuccessfulCollection(async (path) => {
      const data = await request(path)
      if (path.includes('/runs?') && path.endsWith('&page=1')) listed = successfulRuns(data.workflow_runs)
      return data
    }, previous)
    if (newest && previous && Date.parse(previous.time) > Date.parse(newest.time)) newest = previous
    if (newest) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(newest))
      } catch {}
      return { record: newest, verified: true }
    }
  } catch {}
  try {
    const response = await fetch(new URL('collection-health.json', location.href), {
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    })
    if (response.ok) {
      const deployed = await response.json()
      if (valid(deployed) && (!previous || Date.parse(deployed.time) > Date.parse(previous.time)))
        previous = deployed
    }
  } catch {}
  return { record: previous, verified: false }
}

export async function findSuccessfulCollection(
  request: (path: string) => Promise<any>,
  previous: Collection | null = null,
) {
  // A failure during deployment does not invalidate a successful collection.
  async function successfulJob(run: { id: number; run_attempt: number }): Promise<Collection | null> {
    if (previous?.runId === run.id && run.run_attempt === 1) return previous
    const jobs = await request('/runs/' + Number(run.id) + '/jobs?filter=all&per_page=100')
    const successes = jobs.jobs
      .filter(
        (j: { name: string; conclusion: string; completed_at?: string }) =>
          j.name === 'collect' && j.conclusion === 'success' && j.completed_at,
      )
      .map((j: { completed_at: string }) => j.completed_at as string)
      .sort()
    const record = { time: successes.at(-1), runId: run.id }
    return valid(record) ? record : null
  }
  let newest: Collection | null = null
  for (let page = 1; !newest; page++) {
    const runs = await request('/workflows/collect.yml/runs?branch=main&per_page=30&page=' + page)
    for (const run of runs.workflow_runs) {
      if (['queued', 'requested', 'waiting'].includes(run.status)) continue
      newest = await successfulJob(run)
      if (newest) break
    }
    if (runs.workflow_runs.length < 30) break
  }
  return newest
}
