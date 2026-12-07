import { load } from 'cheerio'
import { DateTime } from 'luxon'
import { timestamp } from './engine'
import type { Round } from '../src/model'

export const netsoftSource =
  'https://www.comsoc.org/conferences-events/ieee-international-conference-network-softwarization-2027'

export function netsoftSchedule(markup: string): Round {
  const $ = load(markup)
  const field = (name: string) =>
    $('.field__label')
      .filter((_, element) => $(element).text().trim() === name)
      .next()
  // ComSoc's visible deadline has a date only. Its CMS fills in noon in the time element.
  const date = DateTime.fromFormat(
    field('Call for Technical Papers Deadline').find('time').text().trim(),
    'd MMMM yyyy',
    { locale: 'en', zone: 'UTC' },
  )
  const event = field('Date')
    .find('time')
    .map((_, element) => $(element).attr('datetime'))
    .get()
  const place = field('Location').text().replace(/\s+/g, ' ').trim()
  if (!date.isValid || event.length !== 2 || !place) throw Error('Incomplete IEEE NetSoft official schedule')
  return {
    year: Number(event[0].slice(0, 4)),
    slot: 1,
    label: 'Technical Papers',
    source: netsoftSource,
    url: netsoftSource,
    event: event.join(' – '),
    place,
    abstract: null,
    paper: timestamp(date.toISODate()),
  }
}
export async function fetchNetsoft() {
  const response = await fetch(netsoftSource, { signal: AbortSignal.timeout(30000) })
  if (!response.ok) throw Error('NetSoft CFP returned ' + response.status)
  return netsoftSchedule(await response.text())
}
