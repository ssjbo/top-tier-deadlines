import type {Entry,Snapshot,Change} from './model'
import {DAY,boundaries,events,group,groupNames,kindName,kst,remaining,type Occurrence} from './time'
import {$,html,tier} from './helpers'
import {changeText,recent,refreshDetails,setupDialog,showDetails} from './details'
const input=$<HTMLInputElement>('q'),field=$<HTMLSelectElement>('field'),sort=$<HTMLSelectElement>('sort')
const params=new URLSearchParams(location.search)
let snapshot:Snapshot|null=null,changes:Change[]=[],loading=false,nextRender=0
let stars=new Set<string>()
try{stars=new Set(JSON.parse(localStorage.getItem('starred-conferences')??'[]'))}catch{}
const folded=new Map<number,boolean>()
const stamps=new Map<string,Occurrence[]>()
let shown:Occurrence[]=[], lastSync=0
function setFilter(key:string,value:string){
 if(value)params.set(key,value);else params.delete(key)
 const url=new URL(location.href);url.search=params.toString();history.replaceState(null,'',url);render()
}
function toggle(key:string){setFilter(key,params.get(key)==='1'?'':'1')}
function reset(){for(const k of [...params.keys()])params.delete(k);setFilter('q','')}
const shortDate=(t:number)=>kst(t,{month:'short',day:'numeric'})
const month=(t:number)=>kst(t,{month:'numeric'})
const dateLabel=(o:Occurrence)=>o.c.abbr+' '+kindName(o.kind)+' '+kst(o.t)+(o.estimated?' (작년 기준 예상)':'')
let noteTimer=0
function notice(s:string){$('notice').textContent=s;$('notice').classList.add('visible');clearTimeout(noteTimer);noteTimer=window.setTimeout(()=>$('notice').classList.remove('visible'),12000)}
function controls(){
 input.value=params.get('q')??'';field.value=params.get('field')??'';sort.value=params.get('sort')??''
 for(const btn of document.querySelectorAll<HTMLButtonElement>('[data-tier]'))btn.setAttribute('aria-pressed',String((params.get('tier')??'').includes(btn.dataset.tier!)))
 for(const k of ['ai','stars'])$(k).setAttribute('aria-pressed',String(params.get(k)==='1'))
 $('clear').hidden=!params.size
}
function paintHero(all:Occurrence[],now:number) {
 const first=all.find(o=>!o.estimated)??all[0]
 const date=first?.t??now
 const [y,m,d]=new Date(date+9*3600000).toISOString().slice(0,10).split('-').map(Number)
 const firstDay=new Date(Date.UTC(y,m-1,1)).getUTCDay(), days=new Date(Date.UTC(y,m,0)).getUTCDate()
 $('calendar-face').innerHTML='<div class="cal-head"><b>'+y+'년 '+m+'월</b><span>한국 시간</span></div><div class="cal-grid">'+[...'일월화수목금토'].map(s=>'<small>'+s+'</small>').join('')+'<i></i>'.repeat(firstDay)+Array.from({length:days},(_,i)=>'<span'+(i+1===d?' class="circled"':'')+'>'+(i+1)+'</span>').join('')+'</div>'
 $('next-face').innerHTML=first?'<span class="sheet-label"><i></i> 다음 '+kindName(first.kind)+' 마감'+(first.estimated?' (예상)':'')+'</span><button class="face-link" data-open="'+first.c.id+'">'+html(first.c.abbr)+'</button><p>'+tier(first.c.tier)+' <span>'+html(first.c.field)+'</span></p><strong class="live-clock" data-clock="'+first.t+'"></strong><small>'+kst(first.t)+'</small>':'<p>선택한 조건에 다가오는 마감이 없습니다.</p>'
 const week=all.filter(o=>!o.estimated&&o.t<=now+7*DAY)
 $('mini-face').innerHTML='<div class="mini-head">이번 주 확정 마감 <b>'+week.length+'건</b></div>'+week.slice(0,3).map(o=>'<div class="mini-row"><b>'+html(o.c.abbr)+'</b><span>'+shortDate(o.t)+'</span></div>').join('')+(week.length?'':'<p>등록된 일정이 없습니다.</p>')
}
function paintHorizon(occ:Occurrence[],edges:number[],active:string){
 const from=edges[0],to=edges[6],monthSpan=(t:number)=>Math.max(0,Math.min(100,(t-from)/(to-from)*100))
 shown=occ.filter(o=>o.t>=from&&o.t<to)
 $('hz-dates').textContent=kst(from,{year:'numeric',month:'long',day:'numeric'})+' — '+kst(to,{year:'numeric',month:'long',day:'numeric'})
 $('hz-total').textContent=shown.length+'개 마감'
 const ends:number[]=[]
 const marks=shown.map((o,i)=>{
 const pos=monthSpan(o.t)
 let lane=ends.findIndex(end=>pos-end>1.4);if(lane===-1)lane=ends.length;ends[lane]=pos
 return '<button class="tick level-'+o.c.tier+(o.estimated?' estimated':'')+'" style="left:'+pos+'%;--lane:'+lane+'" data-mark="'+i+'" aria-label="'+html(dateLabel(o)+' T'+o.c.tier)+'" title="'+html(dateLabel(o)+' T'+o.c.tier)+'"><i></i></button>'
 }).join('')
 $('ruler').innerHTML='<div class="axis-labels"><span>오늘</span><span>12개월 뒤</span></div><div class="ticks" style="--lanes:'+Math.max(4,ends.length)+'">'+marks+'</div><div class="segments">'+edges.slice(0,6).map((lo,i)=>'<button data-seg="'+i+'" aria-pressed="'+(active===String(i))+'" title="'+shortDate(lo)+' – '+shortDate(edges[i+1]-1)+'"><b>'+month(lo)+' – '+month(edges[i+1]-DAY)+'</b><span>'+shown.filter(o=>o.t>=lo&&o.t<edges[i+1]).length+'개 마감</span></button>').join('')+'</div>'
}
function render(){
 controls()
 if(!snapshot)return
 const now=Date.now(),edges=boundaries(now),seg=params.get('segment')??'',idx=/^[0-5]$/.test(seg)?Number(seg):-1
 const query=(params.get('q')??'').trim().toLowerCase(),tiers=params.get('tier')??''
 const entries=snapshot.conferences.filter(c=>(!tiers||tiers.includes(String(c.tier)))&&(!field.value||field.value===c.field)&&(!params.has('ai')||c.ai45)&&(!params.has('stars')||stars.has(c.id))&&(!query||[c.abbr,c.name,c.summary,c.field,...c.keywords,...c.aliases].join(' ').toLowerCase().includes(query)))
 const rows:{c:Entry;o:Occurrence|undefined;g:number}[]=[], all:Occurrence[]=[]
 for(const c of entries){
 const es=stamps.get(c.id)!,up=es.filter(o=>o.t>=now&&(idx<0||o.t>=edges[idx]&&o.t<edges[idx+1]))
 if(idx>=0&&!up.length)continue
 all.push(...up)
 const chosen=up.find(o=>!o.estimated)??up[0]??es.filter(o=>!o.estimated).at(-1)
 rows.push({c,o:chosen,g:group(chosen,now)})
 }
 all.sort((a,b)=>a.t-b.t);paintHero(all,now);paintHorizon(all,edges,seg)
 rows.sort((a,b)=>a.g-b.g||(sort.value==='tier'?a.c.tier-b.c.tier:0)||(sort.value==='name'?a.c.abbr.localeCompare(b.c.abbr):0)||(a.g===5?-1:1)*((a.o?.t??Infinity)-(b.o?.t??Infinity))||a.c.abbr.localeCompare(b.c.abbr))
 const changed=new Set(changes.filter(ch=>recent(ch,now)).map(ch=>ch.id))
 $('result-count').textContent='학회 '+rows.length+'개'+(idx<0?'':'　'+shortDate(edges[idx])+' – '+shortDate(edges[idx+1]-1))
 $('rows').innerHTML=groupNames.map((name,i)=>{
 const rs=rows.filter(x=>x.g===i);if(!rs.length)return ''
 const open=folded.get(i)??(i<=3||!!params.size||rows.length<30)
 return '<details class="group" data-group="'+i+'" '+(open?'open':'')+'><summary>'+name+' <span>'+rs.length+'</span></summary>'+rs.map(({c,o,g})=>'<div class="conf-row" id="row-'+c.id+'"><button data-open="'+c.id+'" class="row-main"><strong>'+html(c.abbr)+'</strong>'+tier(c.tier)+'<span class="field-name">'+html(c.field)+'</span><span class="when">'+(o?html(remaining(o.t-now)):'일정 미정')+'</span><span class="status">'+(g<4?'확정':g===4?'작년 기준 예상':g===5?'지남':'미정')+'</span>'+(changed.has(c.id)?'<span class="changed">변경됨</span>':'')+'</button><button data-star="'+c.id+'" class="star" aria-pressed="'+stars.has(c.id)+'" aria-label="'+html(c.abbr)+' 즐겨찾기">'+(stars.has(c.id)?'★':'☆')+'</button></div>').join('')+'</details>'
 }).join('')||'<p>선택한 조건에 맞는 학회가 없습니다. 필터를 초기화해 전체 일정을 확인하세요.</p>'
 nextRender=Math.min(now+60000,...all.map(o=>o.t+1))
 tick()
}
function tick(){for(const el of document.querySelectorAll<HTMLElement>('[data-clock]'))el.textContent=remaining(Number(el.dataset.clock)-Date.now(),true)+' 남음'}
function setHint(target:HTMLElement){const el=target.closest<HTMLElement>('[data-mark]');if(el)$('mark-hint').textContent=dateLabel(shown[Number(el.dataset.mark)])+'　T'+shown[Number(el.dataset.mark)].c.tier}
$('ruler').addEventListener('focusin',e=>setHint(e.target as HTMLElement))
$('ruler').onpointerover=e=>setHint(e.target as HTMLElement)
document.addEventListener('click',e=>{
 const btn=(e.target as Element).closest<HTMLButtonElement>('button');if(!btn)return
 const {star,open,mark,seg,tier:n}=btn.dataset
 if(n){const t=new Set(params.get('tier')??'');if(t.has(n))t.delete(n);else t.add(n);setFilter('tier',[...t].sort().join(''))}
 if(star){if(stars.has(star))stars.delete(star);else stars.add(star);try{localStorage.setItem('starred-conferences',JSON.stringify([...stars]))}catch{}render();document.querySelector<HTMLButtonElement>('[data-star="'+star+'"]')?.focus()}
 if(open&&snapshot){const c=snapshot.conferences.find(c=>c.id===open);if(c){showDetails(c,changes,snapshot.collectedAt);tick()}}
 if(seg!==undefined){setFilter('segment',params.get('segment')===seg?'':seg);document.querySelector<HTMLButtonElement>('[data-seg="'+seg+'"]')?.focus()}
 if(mark!==undefined){const row=$('row-'+shown[Number(mark)].c.id);if(row){row.closest('details')!.open=true;row.querySelector('button')?.focus();row.scrollIntoView({block:'center'})}}
})
$('rows').addEventListener('toggle',e=>{const el=e.target as HTMLDetailsElement;if(el.dataset.group)folded.set(Number(el.dataset.group),el.open)},true)
input.oninput=()=>setFilter('q',input.value)
field.onchange=()=>setFilter('field',field.value)
sort.onchange=()=>setFilter('sort',sort.value)
$('ai').onclick=()=>toggle('ai');$('stars').onclick=()=>toggle('stars');$('clear').onclick=reset
$('nav-stars').onclick=()=>setFilter('stars','1')
$('filters').onsubmit=e=>e.preventDefault()
setupDialog()
async function fetchJson<T>(path:string):Promise<T>{const res=await fetch(new URL(path,document.baseURI),{cache:'no-store'});if(!res.ok)throw Error(String(res.status));return res.json()}
async function sync(){
 if(loading)return
 loading=true
 try{
 const [data,log]=await Promise.all([fetchJson<Snapshot>('deadlines.json'),fetchJson<Change[]>('changes.json')])
 if(data.conferences.length!==194||!Array.isArray(log)||!data.collectedAt)throw Error('Incomplete snapshot')
 const old=snapshot
 if(!old||old.collectedAt!==data.collectedAt||JSON.stringify(log)!==JSON.stringify(changes)){
 const seen=new Set(changes.map(ch=>JSON.stringify(ch))),fresh=log.filter(ch=>!seen.has(JSON.stringify(ch)))
 snapshot=data;changes=log
 for(const c of data.conferences)stamps.set(c.id,events(c))
 field.innerHTML='<option value="">전체 분야</option>'+[...new Set(data.conferences.map(c=>c.field))].sort().map(f=>'<option>'+html(f)+'</option>').join('')
 render();refreshDetails(data.conferences,log,data.collectedAt);tick()
 if(old&&fresh.length){const ch=fresh.at(-1)!,c=data.conferences.find(c=>c.id===ch.id)!;notice(changeText(c,ch)+(fresh.length>1?' 외 '+(fresh.length-1)+'건':''))}
 }
 lastSync=Date.now()
 $('checked').textContent='마지막 파일 확인　'+kst(lastSync)+'　|　자료 수집　'+kst(data.collectedAt)
 }catch{
 const msg='일정을 불러오지 못했습니다. 연결 상태를 확인하고 다시 시도하세요.'
 if(snapshot)notice(msg+' 이전 일정을 표시합니다.');else{$('rows').innerHTML='<p>'+msg+'</p><button class="btn btn--secondary" id="retry">다시 시도</button>';$('next-face').textContent=msg;$('retry').onclick=sync}
 }finally{loading=false}
}
void sync();setInterval(sync,300000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)void sync()})
setInterval(()=>{if(snapshot&&Date.now()>=nextRender)render();else tick()},1000)
