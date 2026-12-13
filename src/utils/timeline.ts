import type { CallSheet, TimelineFilter, TimelineItem } from '../types/callSheet'

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/

export function isValidTime(value: string): boolean {
  return TIME_RE.test(value)
}

/** Minutes since midnight, or `null` when the value is not a valid `HH:MM`. */
export function timeToMinutes(value: string): number | null {
  const m = TIME_RE.exec(value)
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}

/** `07:30` → `{ clock: '7:30', meridiem: 'AM' }`; `null` for invalid input. */
export function formatTimeParts(value: string): { clock: string; meridiem: 'AM' | 'PM' } | null {
  const m = TIME_RE.exec(value)
  if (!m) return null
  const h = Number(m[1])
  const meridiem = h >= 12 ? 'PM' : 'AM'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return { clock: `${h12}:${m[2]}`, meridiem }
}

/** `14:05` → `2:05 PM`; invalid → `TBD`. */
export function formatTime12(value: string): string {
  const p = formatTimeParts(value)
  return p ? `${p.clock} ${p.meridiem}` : 'TBD'
}

/** `2026-03-14` → `Saturday, March 14, 2026`. Returns `''` for invalid input. */
export function formatDateLong(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!m) return ''
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const date = new Date(y, mo - 1, d)
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return ''
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export function mapsUrl(location: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location.trim())}`
}

export function displayTitle(title: string): string {
  return title.trim() || 'Untitled Shoot'
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

const KIND_RANK: Record<TimelineItem['kind'], number> = { general: 0, cast: 1, scene: 2 }

/**
 * Build the chronological call-sheet timeline.
 * Order: time ascending → General Call, then Cast Call, then Scene on ties →
 * original entry order. Items with no valid time sort to the end.
 */
export function buildTimeline(sheet: CallSheet, filter: TimelineFilter = 'all'): TimelineItem[] {
  const items: TimelineItem[] = []
  if (filter === 'all') {
    items.push({ kind: 'general', id: 'general-call', time: sheet.generalCall })
  }
  if (filter !== 'scenes') {
    for (const member of sheet.cast) {
      items.push({ kind: 'cast', id: member.id, time: member.time, member })
    }
  }
  if (filter !== 'cast') {
    for (const scene of sheet.scenes) {
      items.push({ kind: 'scene', id: scene.id, time: scene.time, scene })
    }
  }

  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const ma = timeToMinutes(a.item.time) ?? Number.POSITIVE_INFINITY
      const mb = timeToMinutes(b.item.time) ?? Number.POSITIVE_INFINITY
      if (ma !== mb) return ma < mb ? -1 : 1
      const ra = KIND_RANK[a.item.kind]
      const rb = KIND_RANK[b.item.kind]
      if (ra !== rb) return ra - rb
      return a.index - b.index
    })
    .map(({ item }) => item)
}

/** Cast sorted by call time (invalid last), for the cast summary. */
export function sortedCast(sheet: CallSheet) {
  return buildTimeline({ ...sheet, scenes: [] }, 'cast').flatMap((i) =>
    i.kind === 'cast' ? [i.member] : [],
  )
}

/** `true` when the ISO date (`YYYY-MM-DD`) is the same local calendar day as `now`. */
export function isSameDay(iso: string, now: Date): boolean {
  const pad = (n: number) => String(n).padStart(2, '0')
  return iso === `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/**
 * Index of the first timed item at or after `nowMinutes` in an already sorted
 * timeline, or -1 when everything with a time has passed. Untimed items are skipped.
 */
export function nextUpIndex(items: TimelineItem[], nowMinutes: number): number {
  return items.findIndex((item) => {
    const m = timeToMinutes(item.time)
    return m !== null && m >= nowMinutes
  })
}
