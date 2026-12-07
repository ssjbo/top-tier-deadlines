export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
export const html = (s: unknown) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  )
export function link(url: string, label: string) {
  try {
    if (!['https:', 'http:'].includes(new URL(url).protocol)) return html(label)
  } catch {
    return html(label)
  }
  return (
    '<a class="link" target="_blank" rel="noopener noreferrer" href="' +
    html(url) +
    '">' +
    html(label) +
    '</a>'
  )
}
export const tier = (n: number) =>
  '<span class="tier"><i class="fill t' + n + '" aria-hidden="true"></i>T' + n + '</span>'
export const sourceName = (u: string) =>
  u.includes('ccfddl/')
    ? 'CCF Deadlines'
    : u.includes('huggingface/')
      ? 'Hugging Face AI Deadlines'
      : u.includes('DS-Deadlines/')
        ? 'DS Deadlines'
        : '공식 근거'
