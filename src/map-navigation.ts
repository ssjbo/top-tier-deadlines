export interface Camera {
  k: number
  x: number
  y: number
}
export const fullView: Camera = { k: 1, x: 0, y: 0 }
export function boundCamera(k: number, x: number, y: number): Camera {
  k = Math.max(1, Math.min(8, k))
  return { k, x: Math.max(640 * (1 - k), Math.min(0, x)), y: Math.max(340 * (1 - k), Math.min(0, y)) }
}
export function zoomAt(old: Camera, ratio: number, from: DOMPointInit, to = from) {
  const k = Math.max(1, Math.min(8, old.k * ratio)),
    r = k / old.k
  return boundCamera(
    k,
    (to.x ?? 320) - ((from.x ?? 320) - old.x) * r,
    (to.y ?? 170) - ((from.y ?? 170) - old.y) * r,
  )
}
/**
 * The wheel zooms the map. At full view a wheel-down has nothing left to zoom out,
 * so it is left alone and the page keeps scrolling past the map.
 */
export function mapNavigation(svg: SVGSVGElement, draw: (c: Camera) => void) {
  let view = { ...fullView },
    drag: { x: number; y: number; start: Camera } | null = null,
    moved = false
  let pinch: { center: DOMPointInit; distance: number; start: Camera } | null = null
  const put = (c: Camera) => {
    view = c
    draw(c)
  }
  const point = (x: number, y: number) => new DOMPoint(x, y).matrixTransform(svg.getScreenCTM()!.inverse())
  function scale(factor: number, p: DOMPointInit = { x: 320, y: 170 }) {
    put(zoomAt(view, factor, p))
  }
  function pan(dx: number, dy: number) {
    put(boundCamera(view.k, view.x + dx, view.y + dy))
  }
  svg.addEventListener(
    'wheel',
    (e) => {
      const dy = Math.max(-250, Math.min(250, e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 340 : 1)))
      if (!dy || (dy > 0 && view.k <= 1)) return
      e.preventDefault()
      // A trackpad pinch arrives as small ctrl+wheel steps; a mouse wheel notch is about 100px.
      const pinching = e.ctrlKey || e.metaKey
      scale(Math.exp(-dy * (pinching ? 0.012 : 0.0025)), point(e.clientX, e.clientY))
    },
    { passive: false },
  )
  svg.onpointerdown = (e) => {
    if (e.pointerType === 'touch' || e.button !== 0) return
    moved = false
    if (view.k <= 1) return
    const p = point(e.clientX, e.clientY)
    drag = { x: p.x, y: p.y, start: view }
  }
  svg.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerType === 'touch') return
    const p = point(e.clientX, e.clientY),
      dx = p.x - drag.x,
      dy = p.y - drag.y
    if (!moved && Math.hypot(dx, dy) < 3) return
    if (!moved) svg.setPointerCapture(e.pointerId)
    moved = true
    put(boundCamera(view.k, drag.start.x + dx, drag.start.y + dy))
  })
  window.addEventListener('pointerup', () => {
    drag = null
  })
  svg.addEventListener('pointercancel', () => {
    drag = null
  })
  const pair = (touches: TouchList) => {
    const a = point(touches[0].clientX, touches[0].clientY),
      b = point(touches[1].clientX, touches[1].clientY)
    return {
      center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
    }
  }
  svg.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 1) {
        moved = false
        return
      }
      if (e.touches.length === 2) {
        e.preventDefault()
        pinch = { ...pair(e.touches), start: view }
        moved = true
      }
    },
    { passive: false },
  )
  svg.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length !== 2 || !pinch) return
      e.preventDefault()
      const now = pair(e.touches)
      put(zoomAt(pinch.start, now.distance / pinch.distance, pinch.center, now.center))
    },
    { passive: false },
  )
  svg.addEventListener('touchend', (e) => {
    if (e.touches.length < 2) pinch = null
  })
  svg.addEventListener('touchcancel', () => {
    pinch = null
  })
  svg.addEventListener('keydown', (e) => {
    const commands: Record<string, () => void> = {
      '+': () => scale(1.5),
      '=': () => scale(1.5),
      '-': () => scale(1 / 1.5),
      ArrowLeft: () => pan(45, 0),
      ArrowRight: () => pan(-45, 0),
      ArrowUp: () => pan(0, 35),
      ArrowDown: () => pan(0, -35),
      Home: () => put(fullView),
    }
    if (commands[e.key]) {
      e.preventDefault()
      commands[e.key]()
    }
  })
  return {
    scale,
    reset: () => put(fullView),
    focus: (k: number, x: number, y: number) => put(boundCamera(k, 320 - k * x, 170 - k * y)),
    suppressClick: () => moved,
  }
}
