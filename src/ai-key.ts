import type { Entry } from './model'
import { html } from './helpers'

// The conferences behind the "AI 45종" filter, one line per tier, read from the same data the filter uses.
export function aiKey(conferences: Entry[]) {
  const tiers = [1, 2, 3, 4].map((tier) =>
    conferences.filter((c) => c.ai45 && c.tier === tier).sort((a, b) => a.abbr.localeCompare(b.abbr)),
  )
  return {
    count: tiers.map((members, i) => 'T' + (i + 1) + ' ' + members.length + '종').join(' · '),
    list: tiers
      .map(
        (members, i) =>
          '<div><dt>T' +
          (i + 1) +
          '<small>' +
          members.length +
          '종</small></dt><dd>' +
          members
            .map(
              (c) =>
                '<button type="button" data-open="' +
                html(c.id) +
                '" title="' +
                html(c.name) +
                '">' +
                html(c.abbr) +
                '</button>',
            )
            .join('') +
          '</dd></div>',
      )
      .join(''),
  }
}
