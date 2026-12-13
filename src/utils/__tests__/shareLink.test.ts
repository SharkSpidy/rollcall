import { describe, expect, it } from 'vitest'
import LZString from 'lz-string'
import { createSampleSheet } from '../../data/sampleSheet'
import { buildShareUrl, decodeSheetHash, encodeSheetHash, hasSheetHash, sanitizeSheet } from '../shareLink'

describe('share link', () => {
  it('round-trips a sheet through the URL hash', () => {
    const sheet = createSampleSheet(new Date(2026, 0, 1))
    const hash = encodeSheetHash(sheet)
    expect(hash.startsWith('#sheet=')).toBe(true)
    expect(decodeSheetHash(hash)).toEqual(sheet)
  })

  it('round-trips unicode and special characters', () => {
    const sheet = createSampleSheet(new Date(2026, 0, 1))
    sheet.title = 'Café — «Nuit» & 夜勤 #1'
    sheet.location = 'Rue de l’Église, 75001 Paris'
    expect(decodeSheetHash(encodeSheetHash(sheet))).toEqual(sheet)
  })

  it('builds a full URL and strips any old hash', () => {
    const sheet = createSampleSheet(new Date(2026, 0, 1))
    const url = buildShareUrl(sheet, 'https://example.com/app/#sheet=old')
    expect(url.startsWith('https://example.com/app/#sheet=')).toBe(true)
    expect(url).not.toContain('old')
  })

  it('detects share hashes', () => {
    expect(hasSheetHash('#sheet=abc')).toBe(true)
    expect(hasSheetHash('#other')).toBe(false)
    expect(hasSheetHash('')).toBe(false)
  })

  it.each([
    ['empty hash', ''],
    ['wrong key', '#foo=bar'],
    ['empty payload', '#sheet='],
    ['garbage payload', '#sheet=%%%not-lz%%%'],
    ['valid lz but not JSON', `#sheet=${LZString.compressToEncodedURIComponent('hello')}`],
    ['JSON of wrong shape', `#sheet=${LZString.compressToEncodedURIComponent('{"a":1}')}`],
    ['JSON array', `#sheet=${LZString.compressToEncodedURIComponent('[1,2]')}`],
    ['JSON null', `#sheet=${LZString.compressToEncodedURIComponent('null')}`],
  ])('returns null for malformed hash: %s', (_label, hash) => {
    expect(decodeSheetHash(hash)).toBeNull()
  })

  it('sanitises bad fields instead of trusting them', () => {
    const clean = sanitizeSheet({
      title: 42,
      date: 'yesterday',
      location: 'LA',
      generalCall: '25:99',
      scenes: [{ number: '1', description: 'x', time: 'bad' }, 'junk', null],
      cast: [{ actor: 'A', character: 'B', time: '07:00' }],
    })
    expect(clean).not.toBeNull()
    expect(clean!.title).toBe('')
    expect(clean!.date).toBe('')
    expect(clean!.generalCall).toBe('')
    expect(clean!.scenes).toHaveLength(1)
    expect(clean!.scenes[0].time).toBe('')
    expect(clean!.scenes[0].id).toBeTruthy()
    expect(clean!.cast[0].time).toBe('07:00')
  })
})
