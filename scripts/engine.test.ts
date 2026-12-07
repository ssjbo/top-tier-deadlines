import { describe,it,expect } from 'vitest'
import { classify,detect,mergeRounds,nextYear,timestamp } from './engine'
import { boundaries,calendar,DAY,events,remaining } from '../src/time'
import type {Conference,Round} from '../src/model'
const c:Conference={id:'S001',abbr:'Demo',name:'Demo Conference',tier:1,keywords:[],ai45:false,summary:'',field:'',url:'https://example.org',aliases:[]}
const round=(paper:string,slot=1):Round=>({year:2027,slot,label:'',source:c.url,url:c.url,event:'',place:'',paper:timestamp(paper,'AoE'),abstract:null})
describe('원래 시간대',()=>{
 it('날짜만 쓰면 해당 날짜의 AoE 23:59',()=>expect(timestamp('2026-12-31','UTC+9')).toEqual({utc:'2027-01-01T11:59:00.000Z',local:'2026-12-31 23:59:00',zone:'AoE',assumed:true}))
 it.each([['2027-01-01 17:00:00','PT','2027-01-02T01:00:00.000Z'],['2026-07-01 17:00:00','PT','2026-07-02T00:00:00.000Z'],['2026-12-01 09:00:00','UTC+9','2026-12-01T00:00:00.000Z']])('%s %s', (d,z,utc)=>expect(timestamp(d,z)?.utc).toBe(utc))
 it('알 수 없는 시간대를 거부한다',()=>expect(()=>timestamp('2026-12-01 10:00','Mars')).toThrow())
 it('미정 표기는 비워 둔다',()=>expect(timestamp('TBD')).toBeNull())
})
describe('라운드와 변경',()=>{
 it('직접 수정 > CCF > AI > DS, 별도 라운드 보존',()=>{
 const a=round('2026-12-01'),b=round('2026-12-03'),d=round('2026-12-15',2),o=round('2026-12-05')
 expect(mergeRounds([a],[b],[a,d],[o])).toEqual([o,d])
 })
 it('논문 변경과 초록 추가를 구분하며 재실행은 멱등이다',()=>{
 const at='2026-01-01T00:00:00.000Z',a=classify(c,[round('2026-12-01')],at),b=classify(c,[{...round('2026-12-05'),abstract:timestamp('2026-12-02')}],at)
 const changes=detect([a],[b],at)
 expect(changes.map(x=>x.kind)).toEqual(['abstract','paper'])
 expect(changes[1].before).toEqual(a.rounds[0].paper);expect(changes[1].after).toEqual(b.rounds[0].paper)
 expect(detect([b],[b],at)).toEqual([])
 })
 it('확정, 작년 기준 예상, 지남, 미정을 구분한다',()=>{
 const r=round('2026-05-01')
 expect(classify(c,[r],'2026-01-01').status).toBe('확정')
 const est=classify(c,[r],'2026-12-01');expect(est.status).toBe('예상');expect(est.estimates[0].paper?.local).toBe('2027-05-01 23:59:00');expect(est.estimates[0].event).toBe('')
 expect(classify(c,[r],'2028-12-01').status).toBe('지남');expect(classify(c,[],'2026-01-01').status).toBe('미정')
 })
 it('윤년은 원래 지역 달력의 2월 말로 맞춘다',()=>expect(nextYear(timestamp('2024-02-29'))?.local).toBe('2025-02-28 23:59:00'))
})
describe('화면 표기',()=>{
 it.each([[19*DAY,'D-19'],[3*DAY,'3일 0시간'],[2*DAY+11*3600000,'2일 11시간'],[11*3600000+20*60000,'11시간 20분'],[0,'마감 지남']])('경계값 %s', (d,s)=>expect(remaining(Number(d))).toBe(s))
 it('초 단위 시계',()=>expect(remaining(61000,true)).toBe('00:01:01'))
 it('한국 날짜로 연속 두 달씩 계산한다',()=>expect(new Date(boundaries(Date.parse('2026-12-31T12:00:00Z'))[1]).toISOString()).toBe('2027-02-27T15:00:00.000Z'))
 it('캘린더의 UTC와 라운드 식별자',()=>{const e=classify(c,[round('2026-12-01')],'2026-01-01');expect(calendar(e,events(e))).toContain('DTSTART:20261202T115900Z\r\n')})
})
