import { load } from 'cheerio'
import { parseEventDates } from './venues'
export const modelsMeetingUrl = 'https://conf.researchr.org/home/models-2027'
export async function modelsMeeting() {
  const res = await fetch(modelsMeetingUrl, { signal: AbortSignal.timeout(30000) })
  if (!res.ok) throw Error('MODELS meeting schedule returned ' + res.status)
  const $ = load(await res.text())
  const place = $('.logobar .place').first().clone()
  place.children().remove()
  const raw = place.text().trim()
  if (!parseEventDates(raw).eventStart) throw Error('Unrecognised MODELS meeting dates: ' + raw)
  return raw
}
