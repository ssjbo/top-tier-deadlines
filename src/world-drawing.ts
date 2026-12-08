import { geoMercator, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { Topology, GeometryCollection } from 'topojson-specification'
import numericCodes from './country-codes.json'
import type { HostEdition } from './host-groups'
import { mapNavigation } from './map-navigation'
import { $, html } from './helpers'
// A flat, rectangular map: 360 degrees of longitude span the full width, and the frame shows
// about 77°N to 55°S, which leaves out Antarctica and the empty Arctic.
const W = 640,
  H = 340,
  scale = W / (2 * Math.PI),
  mercatorY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))
const projection = geoMercator()
    .scale(scale)
    .translate([W / 2, scale * mercatorY(77)])
    .clipExtent([
      [0, 0],
      [W, H],
    ]),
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
    // One dot per city, carrying the conferences held there for the hover bubble.
    const spots = new Map<string, { xy: [number, number]; city: string; abbrs: Set<string> }>()
    for (const { c, r } of rows)
      for (const h of r?.hosts ?? []) {
        if (h.code !== code || h.lon == null || h.lat == null) continue
        const key = h.lon + ',' + h.lat
        let spot = spots.get(key)
        if (!spot) {
          const xy = projection([h.lon, h.lat])
          if (!xy) continue
          spots.set(key, (spot = { xy, city: h.city ?? '', abbrs: new Set() }))
        }
        spot.abbrs.add(c.abbr)
      }
    for (const { xy, city, abbrs } of spots.values())
      dots.push(
        '<g data-code="' +
          code +
          '" data-city="' +
          html(city) +
          '" data-held="' +
          html([...abbrs].sort((a, b) => a.localeCompare(b)).join('|')) +
          '" transform="translate(' +
          xy.join(' ') +
          ')"><circle r="7" class="hit-dot"/><circle r="2.9" class="city-dot"/></g>',
      )
    points.set(
      code,
      [...spots.values()].map((s) => s.xy),
    )
  }
  $('map-points').innerHTML = dots.join('')
}
const svg = document.querySelector<SVGSVGElement>('#world-map')!
const camera = mapNavigation(svg, ({ k, x, y }) => {
  const group = layer()
  group.setAttribute('transform', 'translate(' + x + ' ' + y + ') scale(' + k + ')')
  group.style.setProperty('--city-radius', 2.9 / k + 'px')
  group.style.setProperty('--hit-radius', 7 / k + 'px')
  group.dataset.zoom = String(k)
  $('zoom-value').textContent = Number(k.toFixed(1)) + '×'
  $<HTMLButtonElement>('zoom-in').disabled = k >= 8
  $<HTMLButtonElement>('zoom-out').disabled = k <= 1
})
camera.reset()
$('zoom-in').onclick = () => camera.scale(1.5)
$('zoom-out').onclick = () => camera.scale(1 / 1.5)
export const resetCamera = camera.reset
export const dragged = camera.suppressClick
export function highlight(code: string) {
  selected?.classList.remove('active')
  selected = geometry.get(code)
  selected?.classList.add('active')
}
export function focusCountry(code: string) {
  const bounds = geometry.get(code)?.getBBox(),
    hosts = points.get(code) ?? []
  if (!bounds && !hosts.length) return
  const k = Math.min(7, Math.max(1.8, 280 / Math.max(1, bounds ? Math.max(bounds.width, bounds.height) : 30)))
  const x = hosts.length ? hosts.reduce((n, p) => n + p[0], 0) / hosts.length : bounds!.x + bounds!.width / 2
  const y = hosts.length ? hosts.reduce((n, p) => n + p[1], 0) / hosts.length : bounds!.y + bounds!.height / 2
  camera.focus(k, x, y)
}
