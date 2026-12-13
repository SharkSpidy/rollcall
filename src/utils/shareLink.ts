import LZString from 'lz-string'
import type { CallSheet, CastMember, Scene } from '../types/callSheet'
import { createId, isValidTime } from './timeline'

const PREFIX = 'sheet='
const MAX_ITEMS = 200
const MAX_TEXT = 500

/** Compress a sheet into a URL hash fragment, e.g. `#sheet=N4Ig...`. */
export function encodeSheetHash(sheet: CallSheet): string {
  return `#${PREFIX}${LZString.compressToEncodedURIComponent(JSON.stringify(sheet))}`
}

export function buildShareUrl(sheet: CallSheet, base: string): string {
  return `${base.split('#')[0]}${encodeSheetHash(sheet)}`
}

/** True when the hash looks like a share link (even if its payload is broken). */
export function hasSheetHash(hash: string): boolean {
  return hash.replace(/^#/, '').startsWith(PREFIX)
}

const text = (v: unknown): string => (typeof v === 'string' ? v.slice(0, MAX_TEXT) : '')
const time = (v: unknown): string => (typeof v === 'string' && isValidTime(v) ? v : '')
const isoDate = (v: unknown): string => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '')
const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/**
 * Validate and normalise untrusted data into a CallSheet.
 * Returns `null` if the top-level shape is wrong.
 */
export function sanitizeSheet(raw: unknown): CallSheet | null {
  if (!isRecord(raw)) return null
  if (!Array.isArray(raw.scenes) || !Array.isArray(raw.cast)) return null

  const scenes: Scene[] = raw.scenes
    .filter(isRecord)
    .slice(0, MAX_ITEMS)
    .map((s) => ({
      id: text(s.id) || createId(),
      number: text(s.number),
      description: text(s.description),
      time: time(s.time),
    }))

  const cast: CastMember[] = raw.cast
    .filter(isRecord)
    .slice(0, MAX_ITEMS)
    .map((c) => ({
      id: text(c.id) || createId(),
      actor: text(c.actor),
      character: text(c.character),
      time: time(c.time),
    }))

  return {
    title: text(raw.title),
    date: isoDate(raw.date),
    location: text(raw.location),
    generalCall: time(raw.generalCall),
    scenes,
    cast,
  }
}

/** Decode `#sheet=<payload>` (or `sheet=<payload>`). Never throws; `null` if invalid. */
export function decodeSheetHash(hash: string): CallSheet | null {
  try {
    const clean = hash.replace(/^#/, '')
    if (!clean.startsWith(PREFIX)) return null
    const payload = clean.slice(PREFIX.length)
    if (!payload) return null
    const json = LZString.decompressFromEncodedURIComponent(payload)
    if (!json) return null
    return sanitizeSheet(JSON.parse(json))
  } catch {
    return null
  }
}
