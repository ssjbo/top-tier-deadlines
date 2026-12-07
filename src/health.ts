// Public Pages can read the hourly run without making timestamp-only commits.
export async function latestCollection(): Promise<string | null> {
  if (location.hostname !== 'ssjbo.github.io') return null
  try {
    const url =
      'https://api.github.com/repos/ssjbo/top-tier-deadlines/actions/workflows/collect.yml/runs?status=success&branch=main&per_page=1'
    const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(4500) })
    if (!res.ok) return null
    const body = await res.json()
    return body.workflow_runs?.[0]?.updated_at ?? null
  } catch {
    return null
  }
}
