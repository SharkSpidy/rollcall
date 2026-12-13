import { describe, expect, it } from 'vitest'
import type { CallSheet } from '../../types/callSheet'
import {
  buildTimeline,
  formatDateLong,
  formatTime12,
  isSameDay,
  isValidTime,
  mapsUrl,
  nextUpIndex,
  timeToMinutes,
} from '../timeline'

const sheet = (over: Partial<CallSheet> = {}): CallSheet => ({
  title: 'T',
  date: '2026-03-14',
  location: 'Somewhere',
  generalCall: '06:00',
  scenes: [],
  cast: [],
  ...over,
})

const keys = (s: CallSheet, f: 'all' | 'scenes' | 'cast' = 'all') =>
  buildTimeline(s, f).map((i) => `${i.kind}@${i.time}`)

describe('time helpers', () => {
  it('validates HH:MM', () => {
    expect(isValidTime('00:00')).toBe(true)
    expect(isValidTime('23:59')).toBe(true)
    expect(isValidTime('24:00')).toBe(false)
    expect(isValidTime('7:30')).toBe(false)
    expect(isValidTime('')).toBe(false)
    expect(timeToMinutes('01:30')).toBe(90)
    expect(timeToMinutes('nope')).toBeNull()
  })

  it('formats 12-hour edge cases', () => {
    expect(formatTime12('00:30')).toBe('12:30 AM')
    expect(formatTime12('12:00')).toBe('12:00 PM')
    expect(formatTime12('13:05')).toBe('1:05 PM')
    expect(formatTime12('')).toBe('TBD')
  })

  it('formats dates and rejects impossible ones', () => {
    expect(formatDateLong('2026-03-14')).toBe('Saturday, March 14, 2026')
    expect(formatDateLong('2026-02-31')).toBe('')
    expect(formatDateLong('')).toBe('')
  })

  it('builds an encoded maps URL', () => {
    expect(mapsUrl(' 1 Main St & 2nd ')).toBe(
      'https://www.google.com/maps/search/?api=1&query=1%20Main%20St%20%26%202nd',
    )
  })
})

describe('buildTimeline', () => {
  it('sorts everything chronologically', () => {
    const s = sheet({
      scenes: [
        { id: 's1', number: '1', description: '', time: '09:00' },
        { id: 's2', number: '2', description: '', time: '07:00' },
      ],
      cast: [{ id: 'c1', actor: 'A', character: 'B', time: '08:00' }],
    })
    expect(keys(s)).toEqual(['general@06:00', 'scene@07:00', 'cast@08:00', 'scene@09:00'])
  })

  it('breaks ties: General Call, then Cast, then Scene', () => {
    const s = sheet({
      generalCall: '07:00',
      scenes: [{ id: 's1', number: '1', description: '', time: '07:00' }],
      cast: [{ id: 'c1', actor: 'A', character: 'B', time: '07:00' }],
    })
    expect(keys(s)).toEqual(['general@07:00', 'cast@07:00', 'scene@07:00'])
  })

  it('treats 00:30 as earlier than 23:45', () => {
    const s = sheet({
      generalCall: '23:45',
      scenes: [{ id: 's1', number: '1', description: '', time: '00:30' }],
    })
    expect(keys(s)).toEqual(['scene@00:30', 'general@23:45'])
  })

  it('keeps entry order for equal items and puts untimed items last', () => {
    const s = sheet({
      scenes: [
        { id: 'a', number: '1', description: '', time: '' },
        { id: 'b', number: '2', description: '', time: '08:00' },
        { id: 'c', number: '3', description: '', time: '08:00' },
      ],
    })
    expect(buildTimeline(s).map((i) => i.id)).toEqual(['general-call', 'b', 'c', 'a'])
  })

  it('filters by kind and does not mutate the sheet', () => {
    const s = sheet({
      scenes: [{ id: 's1', number: '1', description: '', time: '09:00' }],
      cast: [{ id: 'c1', actor: 'A', character: 'B', time: '08:00' }],
    })
    const before = JSON.stringify(s)
    expect(keys(s, 'scenes')).toEqual(['scene@09:00'])
    expect(keys(s, 'cast')).toEqual(['cast@08:00'])
    expect(JSON.stringify(s)).toBe(before)
  })
})

describe('shoot-day helpers', () => {
  const sheetWithTimes = sheet({
    generalCall: '06:00',
    scenes: [
      { id: 's1', number: '1', description: '', time: '09:00' },
      { id: 's2', number: '2', description: '', time: '' },
    ],
    cast: [{ id: 'c1', actor: 'A', character: 'B', time: '07:30' }],
  })

  it('matches only the same local calendar day', () => {
    expect(isSameDay('2026-03-14', new Date(2026, 2, 14, 23, 59))).toBe(true)
    expect(isSameDay('2026-03-14', new Date(2026, 2, 15, 0, 1))).toBe(false)
    expect(isSameDay('', new Date())).toBe(false)
  })

  it('finds the next timed item and skips untimed ones', () => {
    const items = buildTimeline(sheetWithTimes) // general 06:00, cast 07:30, scene 09:00, untimed scene
    expect(nextUpIndex(items, 0)).toBe(0)
    expect(nextUpIndex(items, 6 * 60 + 1)).toBe(1)
    expect(nextUpIndex(items, 7 * 60 + 30)).toBe(1) // an item due right now is still "next"
    expect(nextUpIndex(items, 9 * 60 + 1)).toBe(-1) // the untimed scene never counts
  })
})
