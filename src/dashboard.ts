import type { Entry } from './model'
import { DAY } from './time'
export const tileNames = {
  all: '전체 학회',
  open: '접수 진행·예정',
  month: '30일 이내 마감',
  week: '7일 이내 마감',
}
export type Scope = keyof typeof tileNames
export function tileMatches(c: Entry, scope: Scope, now: number) {
  if (scope === 'all') return true
  return c.rounds.some((r) => {
    const paper = r.paper ? Date.parse(r.paper.utc) : NaN
    if (scope === 'open') return paper >= now || (!!r.abstract && Date.parse(r.abstract.utc) >= now)
    return paper >= now && paper - now <= (scope === 'week' ? 7 : 30) * DAY
  })
}
export function setupPresentation(params: URLSearchParams, update: (key: string, value: string) => void) {
  const stored = () => {
    try {
      return localStorage.getItem('conference-view')
    } catch {
      return null
    }
  }
  const view = () =>
    (['cards', 'rows'].includes(params.get('view') ?? '') ? params.get('view') : stored()) === 'cards'
      ? 'cards'
      : 'rows'
  const tabs = [...document.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
  tabs.forEach((b, i) => {
    b.onclick = () => update('tab', b.dataset.tab!)
    b.onkeydown = (e) => {
      let n: number
      if (['ArrowLeft', 'ArrowRight'].includes(e.key)) n = 1 - i
      else if (e.key === 'Home') n = 0
      else if (e.key === 'End') n = 1
      else return
      e.preventDefault()
      tabs[n].click()
      tabs[n].focus()
    }
  })
  const views = [...document.querySelectorAll<HTMLButtonElement>('button[data-view]')]
  for (const b of views)
    b.onclick = () => {
      try {
        localStorage.setItem('conference-view', b.dataset.view!)
      } catch {}
      update('view', b.dataset.view!)
    }
  const tiles = [...document.querySelectorAll<HTMLButtonElement>('button[data-scope]')]
  for (const b of tiles)
    b.onclick = () => update('scope', params.get('scope') === b.dataset.scope ? '' : b.dataset.scope!)
  function sync() {
    for (const b of tabs) {
      const on = b.dataset.tab === (params.get('tab') === 'map' ? 'map' : 'calendar')
      b.setAttribute('aria-selected', String(on))
      b.tabIndex = on ? 0 : -1
      const panel = document.getElementById(b.getAttribute('aria-controls')!)!
      panel.inert = !on
      panel.hidden = !on
    }
    const mode = view()
    document.getElementById('rows')!.dataset.view = mode
    for (const b of views) b.setAttribute('aria-pressed', String(b.dataset.view === mode))
    for (const b of tiles) b.setAttribute('aria-pressed', String(params.get('scope') === b.dataset.scope))
  }
  sync()
  return {
    sync,
    view,
    count(entries: Entry[], now: number) {
      for (const b of tiles)
        b.querySelector('strong')!.textContent = String(
          entries.filter((c) => tileMatches(c, b.dataset.scope as Scope, now)).length,
        )
    },
  }
}
