import { geoEqualEarth, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { Topology, GeometryCollection } from 'topojson-specification'
import numericCodes from './country-codes.json'
import type { HostEdition } from './host-groups'
import { $, html } from './helpers'
const projection = geoEqualEarth().fitExtent(
    [
      [7, 8],
      [633, 332],
    ],
    { type: 'Sphere' },
  ),
  path = geoPath(projection).digits(2)
const geometry = new Map<string, SVGPathElement>(),
  points = new Map<string, [number, number][]>()
const names = new Intl.DisplayNames('ko', { type: 'region' })
let selected: SVGPathElement | undefined
const layer = () => document.querySelector<SVGGElement>('#map-view')!
export async function initDrawing() {
  const res = await fetch(new URL('geography/countries-50m.json', document.baseURI))
  if (!res.ok) throw Error(String(res.status))
  const atlas = (await res.json()) as Topology<{ countries: GeometryCollection }>
  const shapes = feature(atlas, atlas.objects.countries).features
  $('map-land').innerHTML = shapes
    .map((f) => {
      const code = (numericCodes as Record<string, string>)[String(f.id).padStart(3, '0')]
      return (
        '<path ' +
        (code ? 'data-code="' + code + '"' : '') +
        ' d="' +
        (path(f) ?? '') +
        '"><title>' +
        html(code ? names.of(code) : (f.properties as { name?: string })?.name) +
        '</title></path>'
      )
    })
    .join('')
  for (const el of document.querySelectorAll<SVGPathElement>('#map-land [data-code]'))
    geometry.set(el.dataset.code!, el)
}
export function updateCountries(groups: Map<string, HostEdition[]>) {
  if (!geometry.size) return
  for (const [code, shape] of geometry) {
    const n = new Set(groups.get(code)?.map((o) => o.c.id)).size
    shape.dataset.level = String(n === 0 ? 0 : n < 3 ? 1 : n < 8 ? 2 : 3)
  }
  const dots: string[] = []
  points.clear()
  for (const [code, rows] of groups) {
    const seen = new Set<string>(),
      coords: [number, number][] = []
    for (const { r } of rows)
      for (const h of r?.hosts ?? []) {
        if (h.code !== code || h.lon == null || h.lat == null) continue
        const key = h.lon + ',' + h.lat
        if (seen.has(key)) continue
        seen.add(key)
        const xy = projection([h.lon, h.lat])
        if (!xy) continue
        coords.push(xy)
        dots.push(
          '<g data-code="' +
            code +
            '" transform="translate(' +
            xy.join(' ') +
            ')"><circle r="7" class="hit-dot"/><circle r="2.4" class="city-dot"/><title>' +
            html(h.city) +
            '</title></g>',
        )
      }
    points.set(code, coords)
  }
  $('map-points').innerHTML = dots.join('')
}
export function highlight(code: string, zoom: boolean) {
  if (!geometry.size) return
  selected?.classList.remove('active')
  selected = geometry.get(code)
  selected?.classList.add('active')
  const group = layer()
  const bounds = selected?.getBBox(),
    hostPoints = points.get(code) ?? []
  let scale = 1,
    x = 320,
    y = 170
  if (zoom && (bounds || hostPoints.length)) {
    const extent = bounds ? Math.max(bounds.width, bounds.height) : 30
    scale = Math.min(7, Math.max(1.8, 280 / Math.max(1, extent)))
    if (hostPoints.length) {
      x = hostPoints.reduce((s, p) => s + p[0], 0) / hostPoints.length
      y = hostPoints.reduce((s, p) => s + p[1], 0) / hostPoints.length
    } else if (bounds) {
      x = bounds.x + bounds.width / 2
      y = bounds.y + bounds.height / 2
    }
  }
  group.style.transform =
    'translate(' + (320 - scale * x) + 'px,' + (170 - scale * y) + 'px) scale(' + scale + ')'
  group.dataset.zoom = String(scale)
}
