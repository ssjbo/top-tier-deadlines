import { describe, expect, it } from 'vitest'
import { classify, timestamp } from './engine'
import { parseEventDates, placeLabel } from './venues'
import { addMonths, daysInMonth, koreaDate, monthRange } from '../src/month'
import { events } from '../src/time'
import { homepage, meetingText } from '../src/meeting'
import type { Conference, Round } from '../src/model'

const conference: Conference = {
  id: 'S001',
  abbr: 'Demo',
  name: 'Example meeting',
  tier: 1,
  field: '데이터베이스',
  ai45: false,
  summary: '',
  keywords: [],
  url: 'https://example.org/',
  aliases: [],
}
const round: Round = {
  year: 2026,
  slot: 1,
  label: '',
  paper: timestamp('2026-12-31 23:59:00', 'AoE'),
  abstract: timestamp('2026-12-01 12:00:00', 'UTC'),
  event: 'June 14-18, 2026',
  place: 'Vancouver, Canada',
  source: 'https://example.org/source',
  url: 'https://example.org/2026',
  eventStart: '2026-06-14',
  eventEnd: '2026-06-18',
  placeKo: '캐나다 밴쿠버',
}
describe('한국 시간 기준 월별 달력', () => {
  it('연말 AoE 마감을 새해 한국 날짜에 배치한다', () => {
    expect(koreaDate(round.paper!.utc)).toBe('2027-01-01')
    expect(koreaDate('2026-12-31T14:59:59Z')).toBe('2026-12-31')
    expect(koreaDate('2026-12-31T15:00:00Z')).toBe('2027-01-01')
  })
  it('현재 달과 모든 투고 마감 사이의 달을 이동할 수 있다', () => {
    const items = events(classify(conference, [round], '2026-06-01'))
    expect(monthRange(items, '2026-10')).toEqual(['2026-10', '2026-11', '2026-12', '2027-01'])
    expect(monthRange([], '2027-02')).toEqual(['2027-02'])
    expect(addMonths('2027-01', -1)).toBe('2026-12')
    expect(daysInMonth('2028-02').at(-1)).toBe('2028-02-29')
  })
})
describe('회차별 개최 정보', () => {
  it.each([
    ['June 14–18, 2027', '2027-06-14', '2027-06-18'],
    ['Sun 26 September - Fri 1 October 2027', '2027-09-26', '2027-10-01'],
    ['2026-12-28 / 2027-01-02', '2026-12-28', '2027-01-02'],
    ['2026-06-07', '2026-06-07', '2026-06-07'],
    ['February 30, 2027', null, null],
    ['TBA', null, null],
  ])('%s', (raw, start, end) => expect(parseEventDates(raw!)).toEqual({ eventStart: start, eventEnd: end }))
  it('장소와 개최 형식을 함께 표시한다', () => {
    expect(placeLabel('Vancouver, Canada (hybrid)')).toBe('캐나다 밴쿠버 / 하이브리드')
    expect(placeLabel('Virtual')).toBe('온라인')
  })
  it('예상 회차에는 지난 회차의 날짜, 장소와 링크를 사용하지 않는다', () => {
    const c = classify(conference, [round], '2027-03-01')
    expect(c.status).toBe('예상')
    expect(c.estimates[0]).toMatchObject({ eventStart: null, eventEnd: null, place: '', placeKo: '' })
    expect(meetingText(round, true)).toBe('개최 정보 미정')
    expect(meetingText(round)).toContain('캐나다 밴쿠버')
    expect(homepage(c, round, true)).toBe(conference.url)
    expect(homepage(c, round)).toBe(round.url)
  })
})

import { hosts } from './venues'
describe('지도 개최국', () => {
  it.each([
    ['Baltimore, MD', 'US'],
    ['Unknownville, MD', 'US'],
    ['Edinburgh, Scotland', 'GB'],
    ['U.K.', 'GB'],
    ['Singapore EXPO, Singapore', 'SG'],
    ['Virtual', undefined],
    ['Unknown venue', undefined],
  ])('%s', (p, code) => expect(hosts(p!)[0]?.code).toBe(code))
  it('복수 개최지를 보존한다', () =>
    expect(hosts('Seoul, Korea; Tokyo, Japan').map((h) => h.code)).toEqual(['KR', 'JP']))
})

import { deadlineBand, paperDeadline } from '../src/paper-deadline'
it('sets paper-deadline bands at the exact 7, 30 and 60 day instants', () => {
  const now = Date.UTC(2026, 11, 7),
    day = 86400000
  for (const [ms, band] of [
    [-1, 'inactive'],
    [0, 'week'],
    [7 * day, 'week'],
    [7 * day + 1, 'month'],
    [30 * day, 'month'],
    [30 * day + 1, 'two-months'],
    [60 * day, 'two-months'],
    [60 * day + 1, 'later'],
  ] as const)
    expect(deadlineBand(now + ms, now)).toBe(band)
  expect(deadlineBand(undefined, now)).toBe('inactive')
})

it('counts displayed D days across Korean midnight', () => {
  const now = Date.parse('2026-12-07T13:00:00Z')
  const withPaper = (utc: string) => ({ ...round, paper: { ...round.paper!, utc } })
  expect(paperDeadline(withPaper('2026-12-07T14:30:00Z'), now).text).toBe('오늘 (D-0)')
  expect(paperDeadline(withPaper('2026-12-07T15:00:00Z'), now).text).toBe('D-1')
})

it('keeps the displayed day number consistent with the color threshold', () => {
  const now = Date.parse('2026-12-07T09:00:00Z')
  for (const days of [7, 30, 60]) {
    const until = now + days * 86400000 + 1
    const r = { ...round, paper: { ...round.paper!, utc: new Date(until).toISOString() } }
    expect(paperDeadline(r, now).text).toBe('D-' + (days + 1))
  }
})
