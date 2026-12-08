import { setZone } from './time'
const key = 'reference-zone'
const stored = () => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
// Runs on import, before the calendar module reads today's date. A shared link's zone wins over the saved one.
setZone(new URLSearchParams(location.search).get('tz') ?? stored())
export function chooseZone(next: string) {
  const zone = setZone(next)
  try {
    localStorage.setItem(key, zone)
  } catch {}
  return zone
}
