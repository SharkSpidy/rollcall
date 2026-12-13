export interface ParsedScene {
  number: string
  description: string
  /** 24h `HH:MM`, or `''` when the line had no time. */
  time: string
}

export interface ParsedCast {
  actor: string
  character: string
  time: string
}

export interface ParsedSchedule {
  scenes: ParsedScene[]
  cast: ParsedCast[]
  /** Non-empty lines we could not classify. */
  skipped: string[]
}

const pad = (n: number) => String(n).padStart(2, '0')

interface TimeMatch {
  time: string
  /** Text of the line with the matched time removed. */
  rest: string
}

/** Find the first time in a line: `7:30am`, `2pm`, `6:45 a.m.`, `07:30`, `14:00`. */
export function extractTime(line: string): TimeMatch | null {
  // 12-hour first (requires am/pm), so "7:30am" is never read as 24-hour.
  const twelve = /(?<![\d:])(\d{1,2})(?::([0-5]\d))?\s?([ap])\.?m\b\.?/i.exec(line)
  if (twelve) {
    const h = Number(twelve[1])
    const min = twelve[2] ? Number(twelve[2]) : 0
    if (h >= 1 && h <= 12) {
      const pm = twelve[3].toLowerCase() === 'p'
      const h24 = (h % 12) + (pm ? 12 : 0)
      return {
        time: `${pad(h24)}:${pad(min)}`,
        rest: line.slice(0, twelve.index) + ' ' + line.slice(twelve.index + twelve[0].length),
      }
    }
  }
  const twentyFour = /(?<![\d:.])([01]?\d|2[0-3]):([0-5]\d)(?![\d:])/.exec(line)
  if (twentyFour) {
    return {
      time: `${pad(Number(twentyFour[1]))}:${twentyFour[2]}`,
      rest: line.slice(0, twentyFour.index) + ' ' + line.slice(twentyFour.index + twentyFour[0].length),
    }
  }
  return null
}

const EDGE_JUNK = /^[\s\-–—:|,@•*·.]+|[\s\-–—:|,@•*·]+$/g
const tidy = (s: string) =>
  s
    .replace(/\s+/g, ' ')
    .replace(EDGE_JUNK, '')
    .replace(/^(?:at|@)\s+/i, '')
    .replace(EDGE_JUNK, '')
    .trim()

const SCENE_MARKER = /^(?:scenes?|sc|#)\.?\s*#?\s*(\d+[A-Za-z]?)(?![A-Za-z0-9])/i
const LEADING_NUMBER = /^(\d+[A-Za-z]?)\s*[-–—:.)]\s*(.*)$/
const SLUG = /^(?:INT|EXT|INT\.?\/EXT|EXT\.?\/INT|I\/E)\b\.?/i
const CAST_PREFIX = /^cast\s*:\s*/i
const HEADER = /^(scenes?|cast(?:\s*list)?|schedule|shot\s*list)\s*:?$/i

function splitCast(body: string, allowDash: boolean): { actor: string; character: string } | null {
  const text = body.trim()
  let parts: string[] | null = null

  const asParts = text.split(/\s+as\s+/i)
  if (asParts.length >= 2) parts = [asParts[0], asParts.slice(1).join(' as ')]

  if (!parts) {
    const slash = text.split(/\s*\/\s*/)
    if (slash.length === 2) parts = slash
  }
  if (!parts) {
    const paren = /^(.+?)\s*\(([^)]+)\)$/.exec(text)
    if (paren) parts = [paren[1], paren[2]]
  }
  if (!parts && allowDash) {
    const dash = text.split(/\s+[-–—]\s+/)
    // Dash-separated is ambiguous ("Crew lunch - 30 min"), so names must be digit-free.
    if (dash.length === 2 && !/\d/.test(dash[0] + dash[1])) parts = dash
  }
  if (!parts) return null

  const actor = tidy(parts[0])
  const character = tidy(parts[1])
  if (!actor || !character) return null
  return { actor, character }
}

function bodyHasLatinWords(s: string) {
  return /[A-Za-z]/.test(s)
}

/**
 * Deterministic parser for messy pasted schedule / cast lists.
 * Pure: no I/O, no randomness, no network.
 */
export function parseScheduleText(input: string): ParsedSchedule {
  const result: ParsedSchedule = { scenes: [], cast: [], skipped: [] }
  let mode: 'scenes' | 'cast' | null = null

  for (const rawLine of input.split(/\r?\n/)) {
    // Strip bullets ("-", "*", "•") at the start of the line.
    const line = rawLine.replace(/^\s*(?:[-*•–—]\s+)+/, '').trim()
    if (!line || !/[A-Za-z0-9]/.test(line)) continue

    const header = HEADER.exec(line)
    if (header) {
      mode = header[1].toLowerCase().startsWith('cast') ? 'cast' : 'scenes'
      continue
    }

    const found = extractTime(line)
    const time = found?.time ?? ''
    let body = tidy(found ? found.rest : line)
    if (!body) {
      result.skipped.push(rawLine.trim())
      continue
    }

    // 1) Explicit "Cast:" prefix.
    let explicitCast = false
    if (CAST_PREFIX.test(body)) {
      body = tidy(body.replace(CAST_PREFIX, ''))
      explicitCast = true
    }

    if (!explicitCast) {
      // 2) Scene marker: Sc 12, Scene 4A, #7
      const marker = SCENE_MARKER.exec(body)
      if (marker) {
        result.scenes.push({
          number: marker[1].toUpperCase(),
          description: tidy(body.slice(marker[0].length)),
          time,
        })
        continue
      }
      // 3) Slugline without a marker: "EXT. ROOFTOP - Chase begins"
      if (SLUG.test(body)) {
        result.scenes.push({ number: '', description: body, time })
        continue
      }
    }

    // 4) Cast: "Sarah Chen as Dr. Park", "Sarah Chen / Dr. Park", "Sarah (Dr. Park)"
    const cast = splitCast(body, explicitCast || mode === 'cast' || (time !== '' && mode !== 'scenes'))
    if (cast && (explicitCast || mode !== 'scenes' || /\sas\s/i.test(body))) {
      if (!/\d/.test(cast.actor) || explicitCast || mode === 'cast') {
        result.cast.push({ ...cast, time })
        continue
      }
    }

    // 5) Under a "SCENES" header, accept "12 - EXT. ROOFTOP" or bare descriptions.
    if (mode === 'scenes' && bodyHasLatinWords(body)) {
      const lead = LEADING_NUMBER.exec(body)
      result.scenes.push(
        lead
          ? { number: lead[1].toUpperCase(), description: tidy(lead[2]), time }
          : { number: '', description: body, time },
      )
      continue
    }

    result.skipped.push(rawLine.trim())
  }

  return result
}
