import numericCodes from '../src/country-codes.json'
import cityCoordinates from '../data/venue-coordinates.json'
import type { VenuePoint } from '../src/model'
const regionCodes: Record<string, string> = {
  미국: 'US',
  캐나다: 'CA',
  독일: 'DE',
  일본: 'JP',
  네덜란드: 'NL',
  중국: 'CN',
  대한민국: 'KR',
  이탈리아: 'IT',
  프랑스: 'FR',
  영국: 'GB',
  스페인: 'ES',
  호주: 'AU',
  뉴질랜드: 'NZ',
  인도: 'IN',
  멕시코: 'MX',
  핀란드: 'FI',
  브라질: 'BR',
  그리스: 'GR',
  스웨덴: 'SE',
  포르투갈: 'PT',
  모로코: 'MA',
  폴란드: 'PL',
  대만: 'TW',
  베트남: 'VN',
  벨기에: 'BE',
  키프로스: 'CY',
  체코: 'CZ',
  튀르키예: 'TR',
  싱가포르: 'SG',
  아랍에미리트: 'AE',
  스위스: 'CH',
  오스트리아: 'AT',
  헝가리: 'HU',
  덴마크: 'DK',
  아일랜드: 'IE',
  노르웨이: 'NO',
  말레이시아: 'MY',
  인도네시아: 'ID',
  태국: 'TH',
  바베이도스: 'BB',
  '세인트키츠 네비스': 'KN',
}
// Geographic aliases from the deadline feeds. Preserve unrecognised venue text for future editions.
const cities = new Map<string, string>()
const countries = new Map<string, string>()
const key = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
const stateCode =
  /^(?:AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC)$/
const english = new Intl.DisplayNames('en', { type: 'region' })
const korean = new Intl.DisplayNames('ko', { type: 'region' })
for (const code of Object.values(numericCodes)) {
  const label = Object.keys(regionCodes).find((name) => regionCodes[name] === code) ?? korean.of(code)!
  regionCodes[label] = code
  countries.set(key(english.of(code)!), label)
  countries.set(key(code), label)
}
function region(country: string, aliases: string, names: string) {
  for (const alias of aliases.split('|')) countries.set(key(alias), country)
  for (const item of names.split(';').filter(Boolean)) {
    const [keys, city] = item.split('=')
    for (const n of keys.split('|')) cities.set(key(n), country + ' ' + city)
  }
}
region(
  '미국',
  'USA|US|United States|United State|United States of America',
  'Indianapolis|Indiana University Indianapolis=인디애나폴리스;Alexandria=알렉산드리아;Ann Arbor=앤아버;Atlanta=애틀랜타;Austin=오스틴;Baltimore=볼티모어;Bellevue=벨뷰;Boise=보이시;Boston=보스턴;Boulder=볼더;Charlotte=샬럿;Chicago=시카고;Cleveland=클리블랜드;Dallas=댈러스;Dallas-Fort Worth=댈러스·포트워스;Denver=덴버;Detroit=디트로이트;El Paso=엘패소;Buena Vista=부에나비스타;Fort Collins=포트콜린스;Honolulu=호놀룰루;Houston=휴스턴;Huntington Beach=헌팅턴비치;Irvine=어바인;Long Beach=롱비치;Los Angeles=로스앤젤레스;Minneapolis=미니애폴리스;Monterey=몬터레이;New Brunswick=뉴브런즈윅;New Orleans=뉴올리언스;New York City|New York=뉴욕;Oakland=오클랜드;Philadelphia=필라델피아;Phoenix=피닉스;Pittsburgh=피츠버그;Providence=프로비던스;Raleigh=롤리;Renton=렌턴;Richardson=리처드슨;Salt Lake City=솔트레이크시티;San Antonio=샌안토니오;San Diego|San Diego Convention Center=샌디에이고;San Francisco=샌프란시스코;San Jose=새너제이;Santa Barbara=샌타바버라;Santa Clara=샌타클래라;Seaside=시사이드;Seattle=시애틀;Tempe=템피;Tucson=투손;Waikoloa|Waikoloa Village=와이콜로아;Washington=워싱턴 D.C.',
)
region('캐나다', 'Canada', 'Montreal=몬트리올;Toronto=토론토;Vancouver=밴쿠버;Edmonton=에드먼턴')
region(
  '독일',
  'Germany',
  'Aachen=아헨;Berlin=베를린;Bremen=브레멘;Dresden=드레스덴;Frankfurt am Main=프랑크푸르트;Goettingen|Göttingen=괴팅겐;Hannover=하노버;Karlsruhe=카를스루에;Munich=뮌헨;Stuttgart=슈투트가르트',
)
region(
  '일본',
  'Japan',
  'Aizuwakamatsu=아이즈와카마쓰;Kobe=고베;Kyoto=교토;Nagoya=나고야;Nara=나라;Osaka=오사카;Sapporo=삿포로;Tokyo=도쿄;Yokohama=요코하마',
)
region(
  '네덜란드',
  'Netherlands|The Netherlands',
  'Amsterdam=암스테르담;Eindhoven=에인트호번;Groningen=흐로닝언;Nijmegen=네이메헌;Utrecht=위트레흐트;Hague|The Hague=헤이그',
)
region(
  '중국',
  'China',
  'Hong Kong|Hong Kong SAR=홍콩;Macau|Macao|Macao SAR|Macau SAR=마카오;Hangzhou=항저우;Shanghai=상하이;Shenyang=선양;Shenzhen=선전;Suzhou=쑤저우;Wuhan=우한',
)
region(
  '대한민국',
  'Korea|South Korea|Republic of Korea',
  'Busan=부산;Daegu=대구;Daejeon=대전;Gwangju=광주;Jeju|Jeju Island=제주;Seoul=서울',
)
region(
  '이탈리아',
  'Italy',
  "Bari=바리;Benevento=베네벤토;Bologna=볼로냐;Florence=피렌체;Genova=제노바;L’Aquila|L'Aquila=라퀼라;Lucca=루카;Milan|Milano=밀라노;Naples=나폴리;Pisa=피사;Rome=로마;Turin=토리노;Verona=베로나",
)
region(
  '프랑스',
  'France',
  'Bordeaux=보르도;Lille=릴;Paris=파리;Rennes=렌;Saint Malo|Saint-Malo=생말로;Strasbourg=스트라스부르;Toulouse=툴루즈',
)
region(
  '영국',
  'UK|U.K.|GB|Great Britain|United Kingdom|England|Scotland|Wales|Northern Ireland',
  'Belfast=벨파스트;Cambridge=케임브리지;Edinburgh=에든버러;Egham=에검;Lancaster=랭커스터;London=런던;Nottingham=노팅엄;Sheffield=셰필드',
)
region(
  '스페인',
  'Spain',
  'Bilbao=빌바오;Barcelona=바르셀로나;Madrid=마드리드;Malaga=말라가;Palma=팔마;San Sebastian=산세바스티안;Tarragona=타라고나;Zaragoza=사라고사',
)
region(
  '호주',
  'Australia',
  'Brisbane=브리즈번;Gold Coast=골드코스트;Melbourne=멜버른;Perth=퍼스;Sydney=시드니',
)
region('뉴질랜드', 'New Zealand', 'Auckland=오클랜드;Wellington=웰링턴')
region('인도', 'India', 'Bangalore|Bengaluru=벵갈루루;Goa=고아')
region('멕시코', 'Mexico', 'Cancun=칸쿤;Mexico City=멕시코시티;Santa Maria Huatulco=산타마리아우아툴코')
region('핀란드', 'Finland', 'Espoo=에스포;Helsinki=헬싱키;Tampere=탐페레')
region('브라질', 'Brazil', 'Rio de Janeiro=리우데자네이루;Sao Paulo=상파울루')
region('그리스', 'Greece', 'Athens=아테네;Heraklion=이라클리온;Thessaloniki=테살로니키')
region('스웨덴', 'Sweden', 'Linkoping=린셰핑;Malmo=말뫼;Stockholm=스톡홀름')
region('포르투갈', 'Portugal', 'Lisbon=리스본;Porto=포르투;Vila Nova de Gaia=빌라노바드가이아')
region('모로코', 'Morocco', 'Rabat=라바트;Tangier=탕헤르')
region('폴란드', 'Poland', 'Krakow=크라쿠프;Warsaw=바르샤바')
region('대만', 'Taiwan', 'Tainan=타이난;Taipei=타이베이')
region('베트남', 'Vietnam', 'Hanoi=하노이;Ho Chi Minh City=호찌민시')
region('벨기에', 'Belgium', 'Brussels=브뤼셀;Ghent=헨트')
region('키프로스', 'Cyprus', 'Limassol=리마솔;Paphos=파포스')
region('체코', 'Czech Republic|Czechia', 'Prague=프라하')
region('튀르키예', 'Türkiye|Turkey', 'Antalya=안탈리아')
region('싱가포르', 'Singapore', 'Singapore|Singapore EXPO=싱가포르')
region('아랍에미리트', 'UAE|United Arab Emirates', 'Dubai=두바이')
region('스위스', 'Switzerland', 'Bern=베른;Lugano=루가노;Neuchatel|Neuchâtel=뇌샤텔')
region('오스트리아', 'Austria', 'Vienna=빈')
region('헝가리', 'Hungary', 'Budapest=부다페스트')
region('덴마크', 'Denmark', 'Copenhagen=코펜하겐')
region('아일랜드', 'Ireland', 'Dublin=더블린')
region('노르웨이', 'Norway', 'Bergen=베르겐')
region('말레이시아', 'Malaysia', 'Kuala Lumpur=쿠알라룸푸르')
region('인도네시아', 'Indonesia', 'Bali=발리')
region('태국', 'Thailand', 'Bangkok=방콕')
region('남아프리카', 'South Africa', 'Cape Town=케이프타운')
region('아이슬란드', 'Iceland', 'Reykjavik|Reykjavík=레이캬비크')
region('우루과이', 'Uruguay', 'Montevideo=몬테비데오')
region('바베이도스', 'Barbados', '')
region('세인트키츠 네비스', 'St. Kitts', '')
export function placeLabel(raw: string) {
  if (!raw || /^(tba|tbd|unknown|tbc)$/i.test(raw.trim())) return ''
  return raw
    .split(';')
    .map((part) => {
      const online = /\b(online|virtual|remote)\b/i.test(part)
      const hybrid = /\bhybrid\b/i.test(part)
      const clean = part.replace(/[\s(/,-]*(hybrid|online|virtual|remote)[)\s]*/gi, '').trim()
      const pieces = clean
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
      const city = pieces.map((s) => cities.get(key(s))).find(Boolean)
      const suffix = pieces.at(-1) ?? ''
      const state = pieces.length === 2 && stateCode.test(suffix)
      const country = state ? '미국' : countries.get(key(suffix))
      const locationMatches =
        city &&
        (!country || city.startsWith(country + ' ') || (city === '중국 홍콩' && country.startsWith('홍콩')))
      let location = locationMatches ? city : country ? [country, ...pieces.slice(0, -1)].join(' ') : clean
      if (location === '싱가포르 싱가포르') location = '싱가포르'
      return [location, hybrid || (online && location) ? '하이브리드' : online ? '온라인' : '']
        .filter(Boolean)
        .join(' / ')
    })
    .join(', ')
}
const months = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ')
function iso(year: number, month: number, day: number) {
  const d = new Date(Date.UTC(year, month, day))
  return d.getUTCMonth() === month && d.getUTCDate() === day ? d.toISOString().slice(0, 10) : null
}
export function parseEventDates(raw: string) {
  const missing = { eventStart: null, eventEnd: null }
  const standard = raw.trim().match(/^(\d{4}-\d\d-\d\d)(?:\s*(?:–|—|\/|to|\s-\s)\s*(\d{4}-\d\d-\d\d))?$/i)
  if (standard) {
    const valid = (s: string) => iso(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8)) === s
    const end = standard[2] ?? standard[1]
    return valid(standard[1]) && valid(end) && end >= standard[1]
      ? { eventStart: standard[1], eventEnd: end }
      : missing
  }
  const clean = raw
    .replace(/\([^)]*\)/g, '')
    .replace(/(\d)(?:st|nd|rd|th)\b/gi, '$1')
    .replace(/\b(?:Sun|Mon|Tue|Wed|Thu|Fri|Sat)\s+(\d{1,2})\s+([A-Za-z]+)/g, '$2 $1')
    .trim()
  const match = clean.match(/^(.+?)\s*,?\s+(\d{4})$/)
  if (!match) return missing
  let month = -1
  const days: string[] = []
  for (const segment of match[1]
    .split(/\s+and\s+|,/i)
    .map((s) => s.trim())
    .filter(Boolean)) {
    const m = segment.match(
      /^(?:([a-z]+)\.?\s+)?(\d{1,2})(?:\s*(?:-|–|—|to)\s*(?:([a-z]+)\.?\s+)?(\d{1,2}))?$/i,
    )
    if (!m) return missing
    if (m[1]) month = months.indexOf(m[1].toLowerCase().slice(0, 3))
    const endMonth = m[3] ? months.indexOf(m[3].toLowerCase().slice(0, 3)) : month
    if (month < 0 || endMonth < 0) return missing
    const year = +match[2],
      start = iso(endMonth < month ? year - 1 : year, month, +m[2]),
      end = iso(year, endMonth, +(m[4] ?? m[2]))
    if (!start || !end || end < start) return missing
    days.push(start, end)
    month = endMonth
  }
  days.sort()
  return days.length ? { eventStart: days[0], eventEnd: days.at(-1)! } : missing
}

// Return every physical host in multi-location editions. Online-only editions do not have a point.
export function hosts(raw: string): VenuePoint[] {
  const result: VenuePoint[] = []
  for (const part of raw.split(';')) {
    if (!part.trim()) continue
    const local = placeLabel(part).split(' / ')[0]
    const cityKey = local === '싱가포르' ? '싱가포르 싱가포르' : local
    const coords = (cityCoordinates as Record<string, (string | number)[]>)[cityKey]
    const ko = Object.keys(regionCodes).find((name) => local === name || local.startsWith(name + ' '))
    const code = coords ? String(coords[0]) : ko ? regionCodes[ko] : ''
    if (cityKey === '미국 댈러스·포트워스') {
      for (const city of ['댈러스', '포트워스']) {
        const [cc, lon, lat] = (cityCoordinates as Record<string, (string | number)[]>)['미국 ' + city]
        result.push({ code: String(cc), city, lon: Number(lon), lat: Number(lat) })
      }
      continue
    }
    if (code)
      result.push({
        code,
        ...(coords
          ? { city: cityKey.slice((ko?.length ?? 0) + 1), lon: Number(coords[1]), lat: Number(coords[2]) }
          : {}),
      })
  }
  return result
}
