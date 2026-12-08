import { describe, it, expect } from 'vitest'
import { classify, detect, mergeRounds, nextYear, timestamp } from './engine'
import { chesSchedule, chesSource } from './ches'
import { netsoftSchedule } from './netsoft'
import { group, groupNames, calendar, DAY, events, remaining } from '../src/time'
import type { Conference, Round } from '../src/model'
const c: Conference = {
  id: 'S001',
  abbr: 'Demo',
  name: 'Demo Conference',
  tier: 1,
  keywords: [],
  ai45: false,
  summary: '',
  field: '',
  url: 'https://example.org',
  aliases: [],
}
const round = (paper: string, slot = 1): Round => ({
  year: 2027,
  slot,
  label: '',
  source: c.url,
  url: c.url,
  event: '',
  place: '',
  paper: timestamp(paper, 'AoE'),
  abstract: null,
})
describe('원래 시간대', () => {
  it('날짜만 쓰면 해당 날짜의 AoE 23:59', () =>
    expect(timestamp('2026-12-31', 'UTC+9')).toEqual({
      utc: '2027-01-01T11:59:00.000Z',
      local: '2026-12-31 23:59:00',
      zone: 'AoE',
      assumed: true,
    }))
  it.each([
    ['2027-01-01 17:00:00', 'PT', '2027-01-02T01:00:00.000Z'],
    ['2026-07-01 17:00:00', 'PT', '2026-07-02T00:00:00.000Z'],
    ['2026-12-01 09:00:00', 'UTC+9', '2026-12-01T00:00:00.000Z'],
  ])('%s %s', (d, z, utc) => expect(timestamp(d, z)?.utc).toBe(utc))
  it('알 수 없는 시간대를 거부한다', () => expect(() => timestamp('2026-12-01 10:00', 'Mars')).toThrow())
  it('미정 표기는 비워 둔다', () => expect(timestamp('TBD')).toBeNull())
  it('ComSoc의 날짜 전용 안내를 CMS의 정오 시각과 구분한다', () => {
    const field = (name: string, content: string) =>
      '<div class="field__label">' + name + '</div><div>' + content + '</div>'
    const page =
      field('Date', '<time datetime="2027-06-28"></time><time datetime="2027-07-02"></time>') +
      field('Location', 'Seoul, South Korea') +
      field(
        'Call for Technical Papers Deadline',
        '<time datetime="2027-01-15T12:00:00Z">15 January 2027</time>',
      )
    expect(netsoftSchedule(page).paper).toEqual(timestamp('2027-01-15'))
    expect(() => netsoftSchedule('')).toThrow()
  })
})
describe('라운드와 변경', () => {
  it('직접 수정 > CCF > AI > DS, 별도 라운드 보존', () => {
    const a = round('2026-12-01'),
      b = round('2026-12-03'),
      d = round('2026-12-15', 2),
      o = round('2026-12-05')
    expect(mergeRounds([a], [b], [a, d], [o])).toEqual([o, d])
  })
  it('논문 변경과 초록 추가를 구분하며 재실행은 멱등이다', () => {
    const at = '2026-01-01T00:00:00.000Z',
      a = classify(c, [round('2026-12-01')], at),
      b = classify(c, [{ ...round('2026-12-05'), abstract: timestamp('2026-12-02') }], at)
    const changes = detect([a], [b], at)
    expect(changes.map((x) => x.kind)).toEqual(['abstract', 'paper'])
    expect(changes[1].before).toEqual(a.rounds[0].paper)
    expect(changes[1].after).toEqual(b.rounds[0].paper)
    expect(detect([b], [b], at)).toEqual([])
  })
  it('확정, 지난 회차 기준 예상, 지남, 미정을 구분한다', () => {
    const r = round('2026-05-01')
    expect(classify(c, [r], '2026-01-01').status).toBe('확정')
    const est = classify(c, [r], '2026-12-01')
    expect(est.status).toBe('예상')
    expect(est.estimates[0].paper?.local).toBe('2027-05-01 23:59:00')
    expect(est.estimates[0].event).toBe('')
    expect(classify(c, [r], '2028-12-01').status).toBe('지남')
    expect(classify(c, [], '2026-01-01').status).toBe('미정')
  })
  it('공식 현행표에서 변경한 날짜를 취하고 취소한 라운드의 이전 값을 남긴다', () => {
    const dates = ['15 Jul 2026', '15 Oct 2026', '15 Feb 2027', '15 Apr 2027']
    const markup =
      '<article>All submission deadlines are at 23:59:59 Anywhere on Earth' +
      dates
        .map((date, i) => {
          const table =
            '<h5>Schedule for TCHES Volume 2027/' +
            (i + 1) +
            '</h5>' +
            '<div class="customCardRow"><p>Submission</p><h6>' +
            date +
            '</h6></div>'
          return i === 3 ? '<del>' + table + '</del>' : table
        })
        .join('') +
      '</article>'
    const first = round('2026-07-15')
    const previous = [first, round('2026-10-15', 2), round('2027-01-15', 3), round('2027-04-15', 4)]
    const updated = chesSchedule(markup, previous)
    expect(updated.map((r) => r.slot)).toEqual([1, 2, 3])
    expect(updated[2].paper?.local).toBe('2027-02-15 23:59:59')
    expect(updated[2].source).toBe(chesSource)
    const at = '2026-12-01'
    const removed = detect([classify(c, previous, at)], [classify(c, updated, at)], at).find(
      (ch) => ch.slot === 4,
    )
    expect(removed?.before?.utc).toBe(previous[3].paper?.utc)
    expect(removed?.after).toBeNull()
  })
  it('중간 회차 삽입 시 기존 마감을 연장으로 기록하지 않는다', () => {
    const at = '2026-01-01',
      old = [round('2026-03-01'), round('2026-09-01', 2)]
    const updated = [old[0], round('2026-06-01', 2), { ...old[1], slot: 3 }]
    const log = detect([classify(c, old, at)], [classify(c, updated, at)], at)
    expect(log).toHaveLength(1)
    expect(log[0].before).toBeNull()
    expect(log[0].slot).toBe(2)
  })
  it('최신 주기에서 취소된 라운드는 예상을 만들지 않는다', () => {
    const latest = round('2027-02-15')
    const dropped = { ...round('2026-04-15', 4), year: 2026 }
    const e = classify(c, [dropped, latest], '2027-03-01', new Set(['2027/4']))
    expect(e.estimates.map((r) => [r.year, r.slot])).toEqual([[2028, 1]])
    const unannounced = classify(c, [dropped, latest], '2027-03-01')
    expect(unannounced.estimates.some((r) => r.year === 2027 && r.slot === 4)).toBe(true)
  })
  it('격년 학회는 두 해 뒤로 예상하고, 주기가 일정하지 않은 학회는 예상하지 않는다', () => {
    const r = round('2026-03-05')
    const biennial = classify({ ...c, every: 2 }, [r], '2026-12-01')
    expect(biennial.status).toBe('예상')
    expect(biennial.estimates.map((e) => [e.year, e.paper?.local])).toEqual([[r.year + 2, '2028-03-05 23:59:00']])
    const irregular = classify({ ...c, every: 0 }, [r], '2026-12-01')
    expect(irregular.estimates).toEqual([])
    expect(irregular.status).toBe('지남')
  })
  it('윤년은 원래 지역 달력의 2월 말로 맞춘다', () =>
    expect(nextYear(timestamp('2024-02-29'))?.local).toBe('2025-02-28 23:59:00'))
})
describe('화면 표기', () => {
  it.each([
    [19 * DAY, 'D-19'],
    [3 * DAY, '3일 0시간'],
    [2 * DAY + 11 * 3600000, '2일 11시간'],
    [11 * 3600000 + 20 * 60000, '11시간 20분'],
    [0, '마감 지남'],
  ])('경계값 %s', (d, s) => expect(remaining(Number(d))).toBe(s))
  it('초 단위 시계', () => expect(remaining(61000, true)).toBe('00:01:01'))
  it('목록 묶음이 D-day 구간과 같은 경계를 쓴다', () => {
    const o = events(classify(c, [round('2026-12-01')], '2026-01-01'))[0]
    const name = (days: number) => groupNames[group(o, o.t - days * DAY)]
    expect([7, 8, 30, 31, 60, 61].map(name)).toEqual([
      '7일 이내',
      '30일 이내',
      '30일 이내',
      '60일 이내',
      '60일 이내',
      '60일 초과',
    ])
  })
  it('캘린더의 UTC와 라운드 식별자', () => {
    const e = classify(c, [round('2026-12-01')], '2026-01-01')
    expect(calendar(e, events(e))).toContain('DTSTART:20261202T115900Z\r\n')
  })
})
