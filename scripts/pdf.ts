import { execFileSync } from 'node:child_process'

// The six pages share fixed column positions. Wrapped cells can straddle the code's baseline.
export function readReference(path: string) {
  const extract = (mode: string) => execFileSync('pdftotext', [mode, path, '-'], { encoding: 'utf8' })
  const aiSection = extract('-layout').split('T1(9종):').at(-1)!
  const ai = new Set(
    aiSection
      .replace(/- T[234]\(\d+종\):/g, ',')
      .trim()
      .split(/\s*,\s*/)
      .map((x) => (x.trim() === 'CWS' ? 'ICWS' : x.trim())),
  )
  return [...extract('-bbox').matchAll(/<page [^>]+>([\s\S]*?)<\/page>/g)].flatMap((page) => {
    const words = [
      ...page[1].matchAll(
        /<word xMin="([.\d]+)" yMin="([.\d]+)" xMax="([.\d]+)" yMax="[.\d]+">([^<]+)<\/word>/g,
      ),
    ].map((m) => ({
      x: (+m[1] + +m[3]) / 2,
      y: +m[2],
      s: m[4].replaceAll('&amp;', '&').replaceAll('&apos;', "'").replaceAll('&quot;', '"'),
    }))
    return words
      .filter((w) => w.x < 95 && /^S\d{3}$/.test(w.s))
      .sort((a, b) => a.y - b.y)
      .map((code) => {
        const line = words
          .filter((w) => Math.abs(w.y - code.y) < 7)
          .sort((a, b) => Math.round((a.y - b.y) / 2) || a.x - b.x)
        const cell = (min: number, max: number) =>
          line
            .filter((w) => w.x > min && w.x < max)
            .map((w) => w.s)
            .join(' ')
        const abbr = cell(95, 158).replace('MIDDLEWAR E', 'MIDDLEWARE').replace('PERFORMAN CE', 'PERFORMANCE')
        return {
          id: code.s,
          abbr,
          name: cell(158, 500),
          tier: Number(cell(500, 550).slice(1)),
          ai45: ai.has(abbr),
        }
      })
  })
}
