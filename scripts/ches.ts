import { load } from 'cheerio'
import { DateTime } from 'luxon'
import type { Round } from '../src/model'
import { timestamp } from './engine'
export const chesSource = 'https://ches.iacr.org/2027/papersubmission.php'
export function chesSchedule(markup: string, rounds: Round[]): Round[] {
  const $ = load(markup)
  // Superseded tables remain in the CFP. Read only rows the organisers still display as current.
  $('.text-decoration-line-through,del,s').remove()
  const clock = $('article')
    .text()
    .match(/All submission deadlines are at\s+(\d\d:\d\d:\d\d)\s*Anywhere on Earth/i)?.[1]
  if (!clock) throw Error('CHES 2027 timezone rule changed')
  const base = rounds.find((r) => r.year === 2027)
  if (!base) throw Error('CHES edition missing')
  const result: Round[] = []
  $('h5').each((_, h) => {
    const slot = $(h)
      .text()
      .match(/Schedule for TCHES Volume 2027\/(\d+)/)?.[1]
    if (!slot) return
    const row = $(h).nextAll('.customCardRow').first()
    if (row.find('p').text().trim() !== 'Submission') throw Error('CHES paper row missing')
    const raw = row.find('h6').text().trim().replace(/\./g, '')
    const date = DateTime.fromFormat(raw, 'd MMM yyyy', { locale: 'en', zone: 'UTC' }).isValid
      ? DateTime.fromFormat(raw, 'd MMM yyyy', { locale: 'en', zone: 'UTC' })
      : DateTime.fromFormat(raw, 'd MMMM yyyy', { locale: 'en', zone: 'UTC' })
    if (!date.isValid) throw Error('CHES date format changed')
    const milestones: Pick<Round, 'notification' | 'cameraReady'> = {}
    $(h)
      .nextUntil('h5')
      .filter('.customCardRow')
      .each((_, el) => {
        const type = $(el).find('p').text().trim().toLowerCase()
        const key = type === 'notification' ? 'notification' : type === 'camera ready' ? 'cameraReady' : null
        if (!key) return
        const text = $(el).find('h6').text().trim().replace(/\./g, '').replace(/Sept /, 'Sep ')
        const parsed = ['d MMM yyyy', 'd MMMM yyyy']
          .map((f) => DateTime.fromFormat(text, f, { locale: 'en', zone: 'UTC' }))
          .find((x) => x.isValid)
        if (parsed) milestones[key] = { ...timestamp(parsed.toISODate())!, source: chesSource }
      })
    result.push({
      ...base,
      notification: undefined,
      cameraReady: undefined,
      ...milestones,
      slot: Number(slot),
      label: 'TCHES 2027/' + slot,
      abstract: null,
      paper: timestamp(date.toISODate() + ' ' + clock, 'AoE'),
      url: chesSource,
      source: chesSource,
    })
  })
  if (result.length < 3 || new Set(result.map((r) => r.slot)).size !== result.length)
    throw Error('Incomplete CHES submission table')
  return [...rounds.filter((r) => r.year !== 2027), ...result]
}
export async function fetchChes() {
  const res = await fetch(chesSource, { signal: AbortSignal.timeout(30000) })
  if (!res.ok) throw Error('CHES CFP returned ' + res.status)
  return res.text()
}
