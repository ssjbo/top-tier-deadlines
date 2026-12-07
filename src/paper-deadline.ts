import { deadlineDay, kindName } from './time'

export function dueChip(
  target: string | number | undefined,
  now: number,
  predicted = false,
  extra = '',
  kind: 'abstract' | 'paper' = 'paper',
) {
  const { band, text } = deadlineDay(target, now)
  return (
    '<span class="due-chip ' +
    extra +
    (predicted ? ' predicted' : '') +
    '" data-band="' +
    band +
    '" aria-label="' +
    kindName(kind) +
    ' 마감 ' +
    text +
    '">' +
    text +
    '</span>'
  )
}
