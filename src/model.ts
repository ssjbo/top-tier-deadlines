export interface Conference {
  id: string
  abbr: string
  name: string
  tier: number
  ai45: boolean
  field: string
  summary: string
  keywords: string[]
  url: string
  aliases: string[]
  // Years between editions when the conference is not yearly; 0 when it follows no fixed cycle, so nothing is forecast.
  every?: number
}
export interface Stamp {
  utc: string
  local: string
  zone: string
  assumed?: boolean
}
export interface VenuePoint {
  code: string
  city?: string
  lon?: number
  lat?: number
}
export interface Round {
  notification?: Stamp & { source: string }
  cameraReady?: Stamp & { source: string }
  hosts?: VenuePoint[]
  year: number
  slot: number
  label: string
  paper: Stamp | null
  abstract: Stamp | null
  url: string
  event: string
  place: string
  eventStart?: string | null
  eventEnd?: string | null
  placeKo?: string
  meetingSource?: string
  source: string
}
export type Status = '확정' | '예상' | '지남' | '미정'
export interface Entry extends Conference {
  rounds: Round[]
  estimates: Round[]
  // The next edition's meeting, announced before any of its deadlines. It carries no deadline.
  announced?: Round
  status: Status
}
export interface Snapshot {
  collectedAt: string
  conferences: Entry[]
}
export interface Change {
  id: string
  year: number
  slot: number
  kind: 'paper' | 'abstract'
  before: Stamp | null
  after: Stamp | null
  at: string
  source: string
}
export const canonical = (s: string) => s.toLowerCase().replace(/[^a-z0-9&+]/g, '')
export function eligible(abbr: string, description: string) {
  if (abbr === 'SAC') return /applied computing/i.test(description)
  if (abbr === 'SEC') return /information security/i.test(description)
  if (abbr === 'FSE') return /software engineering/i.test(description)
  return true
}
