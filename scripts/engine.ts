import { DateTime } from 'luxon'
import type { Conference, Entry, Round, Stamp, Change } from '../src/model'
const zones: Record<string,string> = { AoE: 'UTC-12', PT:'America/Los_Angeles', PST:'UTC-8', PDT:'UTC-7' }
export function timestamp(input?: string | null, zone?: string): Stamp | null {
  if (input == null || /^(TBD|TBA|TBC|Unknown|)$/i.test(input.trim())) return null
  const assumed = /^\d{4}-\d\d-\d\d$/.test(input)
  const local = assumed ? input+' 23:59:00' : input.trim().replace('T',' ')
  const original = assumed ? 'AoE' : zone?.trim()
  if (!original) throw Error('Missing timezone: '+input)
  const dt = DateTime.fromISO(local.replace(' ','T'), { zone:zones[original]??original.replace(/^GMT/,'UTC'), setZone:true })
  if (!dt.isValid) throw Error('Invalid date or timezone: '+input+' '+original)
  return {utc:dt.toUTC().toISO()!,local,zone:original,...assumed&&{assumed:true}}
}
export function nextYear(s:Stamp | null):Stamp|null {
  if(!s)return null
  const local = DateTime.fromISO(s.utc,{zone:zones[s.zone]??s.zone.replace(/^GMT/,'UTC')}).plus({years:1}).toFormat('yyyy-MM-dd HH:mm:ss')
  return {...timestamp(local,s.zone)!,...s.assumed&&{assumed:true}}
}
export const roundTime=(r:Round)=>r.paper?.utc??r.abstract!.utc
// Inputs have ascending priority. Each independent submission round has its own slot.
export function mergeRounds(...feeds:Round[][]) {
  const rounds = new Map<string,Round>()
  for(const list of feeds) for(const r of list) {
    const key=r.year+'/'+r.slot
    rounds.set(key,r)
  }
  return [...rounds.values()].sort((a,b)=>a.year-b.year||a.slot-b.slot)
}
export function classify(c:Conference, all:Round[], now:string):Entry {
  const latest=Math.max(...all.map(r=>r.year))
  const rounds=all.filter(r=>r.year>=latest-1 || roundTime(r)>=now)
  const future=rounds.filter(r=>roundTime(r)>=now)
  const estimates:Round[]=[]
  if(!future.length) {
    // The most recent observed deadline of each round is shifted only once.
    const bySlot=new Map(rounds.map(r=>[r.slot,r]))
    for(const r of bySlot.values()) {
      const year=r.year+1
      if(year<latest || rounds.some(x=>x.year===year&&x.slot===r.slot))continue
      const est={...r,year,abstract:nextYear(r.abstract),paper:nextYear(r.paper),event:'',place:'',url:c.url}
      if(roundTime(est)>=now)estimates.push(est)
    }
  }
  return {...c,rounds,estimates,status:future.length?'확정':estimates.length?'예상':rounds.length?'지남':'미정'}
}
export function detect(previous:Entry[],next:Entry[],at:string):Change[] {
  const changes:Change[]=[]
  for(const c of next) {
    const old=previous.find(x=>x.id===c.id)
    if(!old)continue
    const years=new Set(c.rounds.map(r=>r.year))
    const prev=old.rounds.filter(r=>years.has(r.year)||roundTime(r)>=at)
    const keys=new Set([...prev,...c.rounds].map(r=>r.year+'/'+r.slot))
    for(const key of keys) {
      const [year,slot]=key.split('/').map(Number)
      const match=(r:Round)=>r.year===year&&r.slot===slot
      const a=prev.find(match), b=c.rounds.find(match)
      for(const kind of ['abstract','paper'] as const) {
        const before=a?.[kind]??null, after=b?.[kind]??null
        if(before?.utc!==after?.utc)changes.push({id:c.id,year,slot,kind,before,after,at,source:(b??a)!.source})
      }
    }
  }
  return changes
}
