import { timestamp } from './engine'
import type { Round } from '../src/model'
export interface FeedDate {
  type: string
  date: string
  timezone?: string
  label?: string
}
const cycleTag = (label = '') =>
  label
    .toLowerCase()
    .match(
      /(?:first|second|third|fourth|spring|summer|fall|autumn|winter)\s+(?:cycle|round|deadline)|(?:cycle|round)\s*[1-9]/,
    )?.[0]
export function attachMilestones(round: Round, dates: FeedDate[], slots: number) {
  for (const kind of ['notification', 'cameraReady'] as const) {
    const types =
      kind === 'notification' ? ['notification', 'final-notification'] : ['camera_ready', 'camera-ready']
    let matches = dates.filter((d) => types.includes(d.type))
    if (slots > 1 || matches.length > 1) {
      const tag = cycleTag(round.label)
      matches = matches.filter((d) => tag && cycleTag(d.label) === tag)
    }
    if (matches.length !== 1) continue
    const d = matches[0]
    const stamp = timestamp(d.date, d.timezone)
    if (stamp && stamp.utc >= (round.paper ?? round.abstract)!.utc)
      round[kind] = { ...stamp, source: round.source }
  }
}
