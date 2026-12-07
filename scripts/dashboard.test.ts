import { describe, it, expect } from 'vitest'
import { displayedOccurrence, events } from '../src/time'
import { tileMatches } from '../src/dashboard'
import { attachMilestones } from './milestones'
import { fieldColors } from '../src/fields'
import { cardDates, milestoneCalendar } from '../src/card-dates'
import { readFileSync } from 'node:fs'
import type { Entry, Round } from '../src/model'
import { timestamp } from './engine'
const now = Date.parse('2026-10-01T00:00:00Z')
const round: Round = {
  year: 2027,
  slot: 1,
  label: 'Paper (First Cycle)',
  abstract: null,
  paper: timestamp('2026-10-08 00:00:00', 'UTC'),
  event: '',
  place: '',
  url: 'https://example.org',
  source: 'https://example.org',
}
const c = { id: 'S001', abbr: 'Example', rounds: [round], estimates: [] } as unknown as Entry
describe('Dashboard data and calendar exports', () => {
  it('uses the displayed paper deadline for both period tiles and reserves the open tile for confirmed rounds', () => {
    const confirmed = displayedOccurrence(events(c), now)
    const estimated = displayedOccurrence(events({ ...c, rounds: [], estimates: [round] }), now)
    expect(tileMatches(confirmed, 'week', now - 1)).toBe(true)
    expect(tileMatches(confirmed, 'week', Date.parse('2026-09-30T23:59:59+09:00'))).toBe(false)
    expect(tileMatches(estimated, 'week', now)).toBe(true)
    expect(tileMatches(estimated, 'month', now)).toBe(true)
    expect(tileMatches(estimated, 'open', now)).toBe(false)
  })
  it('assigns all 18 field labels to seven named color groups', () => {
    const fields = new Set(
      (JSON.parse(readFileSync('public/deadlines.json', 'utf8')).conferences as Entry[]).map((c) => c.field),
    )
    expect(new Set(fieldColors.keys())).toEqual(fields)
    expect(new Set(fieldColors.values()).size).toBe(7)
  })
  it('matches multi-cycle notifications by cycle without transferring other slots or guesses', () => {
    const r = { ...round }
    attachMilestones(
      r,
      [
        { type: 'notification', label: 'Notification (Second Cycle)', date: '2026-12-05' },
        { type: 'notification', label: 'Notification (First Cycle)', date: '2026-11-01' },
        { type: 'camera_ready', label: 'Final versions', date: '2026-12-06' },
      ],
      2,
    )
    expect(r.notification?.local).toContain('2026-11-01')
    expect(r.cameraReady).toBeUndefined()
    const notification = cardDates(r, false).find((d) => d.kind === 'notification')!
    expect(notification.start).toBe('2026-11-01')
    expect(milestoneCalendar(c, r, notification, false)).toContain('DTSTART;VALUE=DATE:20261101')
    expect(cardDates(r, true).map((x) => x.kind)).toEqual(['paper'])
  })
  it('exports meetings as all-day events with an exclusive end date and individual submission deadlines in UTC', () => {
    const r = { ...round, eventStart: '2027-01-30', eventEnd: '2027-02-01' }
    const dates = cardDates(r, false)
    expect(milestoneCalendar(c, r, dates.at(-1)!, false)).toContain('DTEND;VALUE=DATE:20270202')
    expect(milestoneCalendar(c, r, dates[0], false)).toContain('DTSTART:20261008T000000Z')
  })
})
