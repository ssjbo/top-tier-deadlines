import type { Change, Entry } from './model'
import { html } from './helpers'
import { kindName, zoned } from './time'
import { changeKind } from './update-log'

// Newest first; among changes recorded at the same moment, a new or later date comes before a withdrawn one.
export const bulletins = (changes: Change[]) =>
  changes
    .map((ch, i) => ({ ch, i }))
    .sort(
      (a, b) =>
        Date.parse(b.ch.at) - Date.parse(a.ch.at) || Number(!a.ch.after) - Number(!b.ch.after) || a.i - b.i,
    )
    .map((x) => x.ch)

const headline = { added: '신규', extended: '연장', moved: '변경', withdrawn: '철회' }
const short: Intl.DateTimeFormatOptions = {
  month: 'long',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
}
const megaphone =
  '<svg class="bulletin-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.800v4.400h3.200l8.300 4.300V5.500L7.200 9.800H4z" /><path d="M8 14.400l1.100 4.600h2.600" /><path d="M18.600 9.200a4.200 4.200 0 0 1 0 5.600" /></svg>'
// One announcement at a time; the arrows appear only when there is more than one.
export function bulletinMarkup(list: Change[], index: number, conferences: Entry[]) {
  if (!list.length)
    return megaphone + '<p class="bulletin-text bulletin-quiet">최근 2주 동안 새로 공개되거나 바뀐 마감이 없습니다.</p>'
  const ch = list[index],
    c = conferences.find((x) => x.id === ch.id),
    kind = changeKind(ch)
  const stamp = (s: Change['after']) => (s ? zoned(s, short) : '')
  const step = (by: number, label: string, mark: string) =>
    '<button type="button" class="bulletin-step" data-bulletin="' + by + '" aria-label="' + label + '">' + mark + '</button>'
  return (
    megaphone +
    '<p class="bulletin-text"><span class="bulletin-kind" data-kind="' +
    kind.key +
    '">' +
    headline[kind.key] +
    '</span><button type="button" class="bulletin-open" data-open="' +
    html(ch.id) +
    '">' +
    html((c?.abbr ?? ch.id) + ' ' + ch.year) +
    '</button><span class="bulletin-date">' +
    kindName(ch.kind) +
    ' 마감 ' +
    (ch.before && ch.after
      ? '<s>' + stamp(ch.before) + '</s> → <span>' + stamp(ch.after) + '</span>'
      : ch.after
        ? '<span>' + stamp(ch.after) + '</span>'
        : '<s>' + stamp(ch.before) + '</s>') +
    '</span><time class="bulletin-at" datetime="' +
    html(ch.at) +
    '">' +
    zoned(ch.at, { month: 'long', day: 'numeric' }, false) +
    ' 확인</time></p>' +
    (list.length > 1
      ? '<span class="bulletin-steps">' +
        step(-1, '이전 공지', '‹') +
        '<small>' +
        (index + 1) +
        ' / ' +
        list.length +
        '</small>' +
        step(1, '다음 공지', '›') +
        '</span>'
      : '')
  )
}
