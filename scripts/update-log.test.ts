import { describe, expect, it } from 'vitest'
import type { Change } from '../src/model'
import { bulletins } from '../src/bulletin'
import { changeKind, updateLog, updateLogLines } from '../src/update-log'

const stamp = (utc: string) => ({ utc, local: utc.slice(0, 19).replace('T', ' '), zone: 'UTC' })
const change = (at: string, before: string | null, after: string | null, id = 'S001'): Change => ({
  id,
  year: 2027,
  slot: 1,
  kind: 'paper',
  before: before ? stamp(before) : null,
  after: after ? stamp(after) : null,
  at,
  source: 'https://example.org/',
})
const run = (start: string, minutes = 2) => ({
  start,
  end: new Date(Date.parse(start) + minutes * 60000).toISOString(),
})
describe('수집 기록', () => {
  const changes = [
    change('2026-12-07T03:50:07.797Z', '2027-01-16T11:59:59.000Z', '2027-02-16T11:59:59.000Z'),
    change('2026-12-07T09:01:10.000Z', null, '2027-03-01T11:59:59.000Z', 'S002'),
    change('2026-12-07T09:01:10.000Z', '2027-04-16T11:59:59.000Z', null, 'S003'),
  ]
  const runs = [
    run('2026-12-08T03:00:20Z'),
    run('2026-12-07T21:00:20Z'),
    run('2026-12-07T15:00:20Z'),
    run('2026-12-07T09:00:20Z'),
  ]
  it('수집 실행에 그때 기록된 변경을 붙이고 최신순으로 늘어놓는다', () => {
    const rows = updateLog(runs, changes)
    expect(rows.map((r) => [r.time.slice(0, 16), r.changes.map((c) => c.id)])).toEqual([
      ['2026-12-07T09:02', ['S002', 'S003']],
      ['2026-12-07T03:50', ['S001']],
    ])
  })
  it('수집 시각은 링크 없이 표시하고 학회 버튼은 유지한다', () => {
    const [line] = updateLogLines(updateLog(runs, changes), [])
    expect(line).toContain(`<time datetime="${runs[3].end}">`)
    expect(line).not.toContain('<a ')
    expect(line).toContain('data-open="S002"')
  })
  it('변경 없이 끝난 수집은 싣지 않는다', () => {
    expect(updateLog(runs, [])).toEqual([])
    expect(updateLog(runs, changes).every((r) => r.changes.length)).toBe(true)
  })
  it('실행 기록을 못 받으면 변경 이력만으로 만든다', () => {
    const rows = updateLog([], changes)
    expect(rows.map((r) => [r.time.slice(0, 16), r.changes.length])).toEqual([
      ['2026-12-07T09:01', 2],
      ['2026-12-07T03:50', 1],
    ])
  })
  it('공지는 최신순이고, 같은 때 기록된 것은 철회를 뒤에 둔다', () => {
    const withdrawnFirst = [changes[2], changes[1], changes[0]]
    expect(bulletins(withdrawnFirst).map((c) => c.id)).toEqual(['S002', 'S003', 'S001'])
  })
  it('추가, 연장, 조정, 철회를 구분한다', () => {
    expect(changeKind(changes[1]).text).toBe('추가')
    expect(changeKind(changes[0]).text).toBe('연장')
    expect(changeKind(change('2026-12-07T00:00:00Z', '2027-02-16T11:59:59Z', '2027-02-10T11:59:59Z')).text).toBe('조정')
    expect(changeKind(changes[2]).text).toBe('철회')
  })
})
