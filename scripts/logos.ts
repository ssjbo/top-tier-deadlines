// Finds the mark each conference shows on its own site and records only its address.
// The image itself stays on the conference's server; the detail dialog links to it.
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { load } from 'cheerio'
import { chromium } from 'playwright'

type Conference = { id: string; abbr: string; url: string; rounds: { url?: string }[] }
type Found = { id: string; abbr: string; page: string; src: string; hash: string }
export type Logo = { src: string; ratio: number; dark?: true }

const agent = 'Mozilla/5.0 (compatible; conference-deadline-tracker)'
// Shared platforms answer with their own mark, not the conference's.
const shared =
  /(^|\.)(researchr\.org|sites\.google\.com|openreview\.net|easychair\.org|wikicfp\.com|dl\.acm\.org|ieeexplore\.ieee\.org|springer\.com|github\.com|cmt3\.research\.microsoft\.com|hotcrp\.com|sciencesconf\.org)$/
// Images checked by eye and turned down, keyed by content so a site's new mark is looked at afresh.
const review = JSON.parse(readFileSync('scripts/fixtures/logo-review.json', 'utf8')) as {
  rejected: Record<string, string>
}

async function get(url: string, accept: string) {
  const res = await fetch(url, {
    headers: { 'user-agent': agent, accept },
    redirect: 'follow',
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) throw new Error(res.status + ' ' + url)
  return res
}

// The shorter side in pixels, so that blurry 16px icons are passed over. Vector files count as large.
function pixels(bytes: Uint8Array, type: string) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (type.includes('svg') || new TextDecoder().decode(bytes.slice(0, 400)).includes('<svg')) return 512
  if (bytes[0] === 0x89 && bytes[1] === 0x50) return Math.min(view.getUint32(16), view.getUint32(20))
  if (bytes[0] === 0 && bytes[1] === 0 && bytes[2] === 1) {
    let best = 0
    for (let i = 0; i < view.getUint16(4, true); i++) {
      const at = 6 + i * 16
      best = Math.max(best, Math.min(bytes[at] || 256, bytes[at + 1] || 256))
    }
    return best
  }
  // JPEG, GIF and WebP carry their size deeper in the file; the browser pass below measures them.
  if (bytes[0] === 0xff || bytes[0] === 0x47 || bytes[0] === 0x52) return 64
  return 0
}

async function mark(c: Conference): Promise<Found | undefined> {
  const pages = [...new Set([c.url, ...c.rounds.map((r) => r.url ?? '').reverse()].filter(Boolean))]
  const name = c.abbr.toLowerCase().replace(/[^a-z0-9]/g, '')
  for (const page of pages.slice(0, 3)) {
    try {
      const res = await get(page, 'text/html,*/*')
      const at = new URL(res.url)
      if (shared.test(at.hostname)) continue
      const $ = load(await res.text())
      const icons = $('link[rel]')
        .toArray()
        .flatMap((el) => {
          const rel = ($(el).attr('rel') ?? '').toLowerCase(),
            href = $(el).attr('href')
          if (!href || !/(^|\s)(icon|apple-touch-icon(-precomposed)?)(\s|$)/.test(rel)) return []
          const stated = Math.max(0, ...($(el).attr('sizes') ?? '').split(/\s+/).map((s) => parseInt(s) || 0))
          const svg = /svg/.test($(el).attr('type') ?? '') || /\.svg(\?|$)/.test(href)
          return [{ href, rank: svg ? 600 : stated || (rel.includes('apple') ? 180 : 32) }]
        })
        .sort((a, b) => b.rank - a.rank)
      // A site without an icon often carries its mark in the page header; take it only when it names the conference.
      const banner = $('img')
        .toArray()
        .flatMap((el) => {
          // The file's own name and its alt text, not the folder: a sponsor's logo sits under the conference's path too.
          const href = $(el).attr('src') ?? '',
            words = ((href.split(/[?#]/)[0].split('/').pop() ?? '') + ' ' + ($(el).attr('alt') ?? '')).toLowerCase()
          return /logo/.test(words) && name.length > 2 && words.replace(/[^a-z0-9]/g, '').includes(name)
            ? [{ href }]
            : []
        })
        .slice(0, 1)
      for (const { href } of [...icons, ...banner, { href: '/favicon.ico' }]) {
        try {
          if (href.startsWith('data:')) continue
          const src = new URL(href, at)
          src.protocol = 'https:'
          const img = await get(src.href, 'image/*,*/*')
          const bytes = new Uint8Array(await img.arrayBuffer())
          if (pixels(bytes, img.headers.get('content-type') ?? '') < 32) continue
          const hash = createHash('sha1').update(bytes).digest('hex')
          if (review.rejected[hash]) continue
          return { id: c.id, abbr: c.abbr, page: at.href, src: new URL(img.url).href, hash }
        } catch {
          // Try the next candidate.
        }
      }
    } catch {
      // Try the next page of this conference.
    }
  }
}

const { conferences } = JSON.parse(readFileSync('public/deadlines.json', 'utf8')) as {
  conferences: Conference[]
}
const found: Found[] = []
const queue = [...conferences]
await Promise.all(
  Array.from({ length: 10 }, async () => {
    for (let c = queue.shift(); c; c = queue.shift()) {
      const hit = await mark(c)
      if (hit) found.push(hit)
    }
  }),
)
found.sort((a, b) => a.id.localeCompare(b.id))

// A browser pass: the image has to load the way a visitor's browser loads it, and it has to be visible.
// White marks drawn for a dark page header are kept with a dark tile behind them.
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } })
await page.setContent(
  '<style>body{margin:0}div{display:flex;gap:8px;padding:4px}span{display:grid;place-items:center;width:96px;height:96px}' +
    'span+span{background:#1c1c1c}img{max-width:80px;max-height:80px}</style>' +
    found
      .map(
        (f, i) =>
          '<div id="r' +
          i +
          '">' +
          '<span><img referrerpolicy="no-referrer" src="' +
          f.src.replace(/"/g, '%22') +
          '"></span>' +
          '<span><img referrerpolicy="no-referrer" src="' +
          f.src.replace(/"/g, '%22') +
          '"></span></div>',
      )
      .join(''),
)
await page.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => {})
const judge = await browser.newPage()
// Share of pixels that differ clearly from the tile's own colour.
const ink = (png: Buffer, ground: number) =>
  judge.evaluate(
    `(async () => {
      const img = new Image()
      img.src = 'data:image/png;base64,${png.toString('base64')}'
      await img.decode()
      const c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      const g = c.getContext('2d')
      g.drawImage(img, 0, 0)
      const d = g.getImageData(0, 0, c.width, c.height).data
      let n = 0
      for (let i = 0; i < d.length; i += 4)
        if (Math.abs(d[i] - ${ground}) + Math.abs(d[i + 1] - ${ground}) + Math.abs(d[i + 2] - ${ground}) > 90) n++
      return n / (d.length / 4)
    })()`,
  ) as Promise<number>
const logos: Record<string, Logo> = {}
const report: (Found & { verdict: string })[] = []
for (const [i, f] of found.entries()) {
  const spans = page.locator('#r' + i + ' span')
  const size = (await page.evaluate(
    `(async () => {
      const el = document.querySelector('#r${i} img')
      // A broken image still takes up room, so ask the browser whether it could decode the file.
      const ok = await el.decode().then(() => true, () => false)
      return ok ? [el.naturalWidth, el.naturalHeight, el.clientWidth, el.clientHeight] : [0, 0, 0, 0]
    })()`,
  )) as number[]
  let verdict = 'failed to load'
  if (size[2] > 0 && size[3] > 0) {
    const onWhite = await ink(await spans.nth(0).screenshot(), 255)
    const onDark = await ink(await spans.nth(1).screenshot(), 28)
    verdict = onWhite >= 0.015 ? 'light' : onDark >= 0.015 ? 'dark' : 'blank'
    if (verdict !== 'blank')
      logos[f.id] = {
        src: f.src,
        ratio: Math.round((size[2] / size[3]) * 100) / 100,
        ...(verdict === 'dark' ? { dark: true as const } : {}),
      }
  }
  report.push({ ...f, verdict })
}
await browser.close()
writeFileSync('src/logos.json', JSON.stringify(logos, null, 1) + '\n')
if (process.env.LOGO_REPORT) writeFileSync(process.env.LOGO_REPORT, JSON.stringify(report, null, 1))
console.log(
  conferences.length + ' conferences, ' + found.length + ' marks found, ' + Object.keys(logos).length + ' usable',
)
