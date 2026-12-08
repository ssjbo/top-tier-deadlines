import { afterEach, describe, expect, it } from 'vitest'
import { classify, timestamp } from './engine'
import { parseEventDates, placeLabel } from './venues'
import { addMonths, daysInMonth, monthRange } from '../src/month'
import { DAY, deadlineDay, events, setZone, zoneDate, zoned } from '../src/time'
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
    expect(zoneDate(round.paper!.utc)).toBe('2027-01-01')
    expect(zoneDate('2026-12-31T14:59:59Z')).toBe('2026-12-31')
    expect(zoneDate('2026-12-31T15:00:00Z')).toBe('2027-01-01')
  })
  it('현재 달과 모든 투고 마감 사이의 달을 이동할 수 있다', () => {
    const items = events(classify(conference, [round], '2026-06-01'))
    expect(monthRange(items, '2026-10')).toEqual(['2026-10', '2026-11', '2026-12', '2027-01'])
    expect(monthRange([], '2027-02')).toEqual(['2027-02'])
    expect(addMonths('2027-01', -1)).toBe('2026-12')
    expect(daysInMonth('2028-02').at(-1)).toBe('2028-02-29')
  })
})
describe('달력에 싣는 연도', () => {
  const old = { ...round, year: 2024, paper: timestamp('2024-03-10 23:59:00', 'AoE'), abstract: null }
  const entry = (rounds: Round[]) => events({ ...conference, rounds, estimates: [], status: '확정' })
  const items = entry([old, round])
  it('올해 1월보다 앞선 달은 싣지 않는다', () => {
    const months = monthRange(items, '2026-12')
    expect(months[0]).toBe('2026-01')
    expect(months.at(-1)).toBe('2027-01')
  })
  it('해가 바뀌면 지난해를 빼고, 새 마감이 생긴 해까지 자동으로 늘어난다', () => {
    const later = { ...round, year: 2028, paper: timestamp('2028-02-01 23:59:00', 'AoE'), abstract: null }
    const months = monthRange(entry([old, round, later]), '2027-03')
    expect(months[0]).toBe('2027-01')
    expect(months.at(-1)).toBe('2028-02')
  })
})
describe('기준 시각대', () => {
  afterEach(() => setZone('kst'))
  const paper = round.paper!
  // Node versions differ on whether the Korean weekday is wrapped in brackets.
  const shown = (...args: Parameters<typeof zoned>) => zoned(...args).replace(/[()]/g, '')
  it('같은 마감을 한국 표준시, 협정 세계시, 학회 발표 시각으로 읽는다', () => {
    expect(shown(paper)).toBe('2027년 1월 1일 금 20:59')
    setZone('utc')
    expect(shown(paper)).toBe('2027년 1월 1일 금 11:59 UTC')
    expect(zoneDate(paper)).toBe('2027-01-01')
    setZone('aoe')
    expect(shown(paper)).toBe('2026년 12월 31일 목 23:59 AoE')
    expect(zoneDate(paper)).toBe('2026-12-31')
    expect(shown(round.abstract!)).toBe('2026년 12월 1일 화 12:00 UTC')
  })
  it('발표 시각대가 없는 시각은 학회 기준에서 AoE로 읽는다', () => {
    setZone('aoe')
    expect(shown('2026-12-08T00:00:00Z')).toBe('2026년 12월 7일 월 12:00 AoE')
    expect(zoneDate('2026-12-08T00:00:00Z')).toBe('2026-12-07')
  })
  it('D-day는 고른 시각대의 날짜로 센다', () => {
    const now = Date.parse('2026-12-31T16:00:00Z')
    expect(deadlineDay(paper, now).text).toBe('오늘')
    setZone('utc')
    expect(deadlineDay(paper, now).text).toBe('D-1')
    setZone('aoe')
    expect(deadlineDay(paper, now).text).toBe('오늘')
    expect(deadlineDay('2026-12-31', Date.parse('2027-01-01T11:59:59Z')).text).toBe('오늘')
  })
  it('알 수 없는 값은 한국 표준시로 되돌린다', () => {
    expect(setZone('mars')).toBe('kst')
    expect(setZone(null)).toBe('kst')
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
    expect(meetingText(c.estimates[0])).toBe('개최 정보 미정')
    expect(
      meetingText({ ...c.estimates[0], eventStart: '2028-06-01', eventEnd: '2028-06-03', placeKo: '대한민국 서울' }),
    ).toBe('2028년 6월 1일–3일, 대한민국 서울')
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

describe('한국 달력 날짜 기준 D-day', () => {
  const now = Date.parse('2026-12-07T17:40:00+09:00')
  const thisEvening = Date.parse('2026-12-07T20:59:00+09:00')
  it.each([
    [0, '오늘', 'week'],
    [1, 'D-1', 'week'],
    [7, 'D-7', 'week'],
    [8, 'D-8', 'month'],
    [30, 'D-30', 'month'],
    [31, 'D-31', 'two-months'],
    [60, 'D-60', 'two-months'],
    [61, 'D-61', 'later'],
  ] as const)('%i일 뒤 마감은 %s, %s다', (days, text, band) => {
    expect(deadlineDay(thisEvening + days * DAY, now)).toEqual({ text, band })
  })
  it('한국 시간 연말 23:59에서 새해 00:00이 될 때 날짜와 색을 바꾼다', () => {
    const target = '2027-01-08T20:59:00+09:00'
    expect(deadlineDay(target, Date.parse('2026-12-31T23:59:59.999+09:00'))).toEqual({
      text: 'D-8',
      band: 'month',
    })
    expect(deadlineDay(target, Date.parse('2027-01-01T00:00:00+09:00'))).toEqual({
      text: 'D-7',
      band: 'week',
    })
  })
  it('당일 마감이 지나면 비활성으로 표시하고 이후 날짜는 D+로 센다', () => {
    expect(deadlineDay(thisEvening, thisEvening)).toEqual({ text: '오늘', band: 'week' })
    expect(deadlineDay(thisEvening, thisEvening + 1)).toEqual({ text: '마감됨', band: 'inactive' })
    expect(deadlineDay('2026-12-03T00:01:00+09:00', now)).toEqual({ text: 'D+4', band: 'inactive' })
    expect(deadlineDay(undefined, now)).toEqual({ text: '미정', band: 'inactive' })
  })
  it('시각 미발표 일정은 당일 전체를 오늘로 표시한다', () => {
    expect(deadlineDay('2026-12-07', Date.parse('2026-12-07T23:59:59.999+09:00')).text).toBe('오늘')
    expect(deadlineDay('2026-12-07', Date.parse('2026-12-08T00:00:00+09:00')).text).toBe('D+1')
  })
})
