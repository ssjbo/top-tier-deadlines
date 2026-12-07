// The inline panels use one page at a time. Their full, chronological lists are also available in a dialog.
import { $ } from './helpers'
const dialog = $<HTMLDialogElement>('all-items-dialog')
$('all-items-close').onclick = () => dialog.close()
export function pagedList(container: string, controls: string, title: () => string) {
  const list = $(container),
    nav = $(controls)
  let page = 0,
    perPage = 1,
    identity = '',
    restore: HTMLElement | null = null
  const children = () => Array.from(list.children) as HTMLElement[]
  function draw() {
    const items = children(),
      pages = Math.ceil(items.length / perPage)
    page = Math.max(0, Math.min(page, pages - 1))
    items.forEach((el, i) => (el.hidden = Math.floor(i / perPage) !== page))
    nav.hidden = pages <= 1
    nav.querySelector<HTMLButtonElement>('[data-prev]')!.disabled = page === 0
    nav.querySelector<HTMLButtonElement>('[data-next]')!.disabled = page === pages - 1
    nav.querySelector('[data-page]')!.textContent = page + 1 + ' / ' + pages
  }
  nav.innerHTML =
    '<button type="button" data-prev aria-label="' +
    title() +
    ' 이전 페이지">이전</button><span data-page aria-live="polite"></span><button type="button" data-next aria-label="' +
    title() +
    ' 다음 페이지">다음</button><button type="button" data-all>전체 보기</button>'
  nav.onclick = (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button')
    if (!b) return
    if ('all' in b.dataset) {
      restore = b
      $('all-items-title').textContent = title()
      const content = $('all-items-content')
      content.replaceChildren()
      const copy = list.cloneNode(true) as HTMLElement
      copy.removeAttribute('id')
      copy.removeAttribute('tabindex')
      copy.classList.add('full-panel-list')
      for (const el of copy.querySelectorAll('[hidden]')) el.removeAttribute('hidden')
      content.append(copy)
      dialog.showModal()
      $('all-items-close').focus()
      dialog.addEventListener('close', () => restore?.focus({ preventScroll: true }), { once: true })
      return
    }
    page += 'next' in b.dataset ? 1 : -1
    draw()
    if (b.disabled)
      nav.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({ preventScroll: true })
  }
  return (key: string, size = 1) => {
    if (key !== identity) {
      identity = key
      page = 0
    }
    perPage = size
    draw()
  }
}
