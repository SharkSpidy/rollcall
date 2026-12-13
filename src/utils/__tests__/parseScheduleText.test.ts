import { describe, expect, it } from 'vitest'
import { extractTime, parseScheduleText } from '../parseScheduleText'

describe('extractTime', () => {
  it.each([
    ['7:30am Sc 1', '07:30'],
    ['7:30 AM Sc 1', '07:30'],
    ['2pm lunch', '14:00'],
    ['12am turnaround', '00:00'],
    ['12:15pm', '12:15'],
    ['6:45 a.m. call', '06:45'],
    ['07:30 Sc 1', '07:30'],
    ['14:00 wrap', '14:00'],
    ['0:05 slate', '00:05'],
  ])('%s → %s', (line, expected) => {
    expect(extractTime(line)?.time).toBe(expected)
  })

  it.each(['Sc 12', 'no time here', '25:00 late', '13pm nonsense', 'Scene 4A'])(
    'finds nothing in %s',
    (line) => {
      expect(extractTime(line)).toBeNull()
    },
  )
})

describe('parseScheduleText — scenes', () => {
  it('parses the headline example', () => {
    const r = parseScheduleText('07:30 Sc 12 - EXT. ROOFTOP - Chase begins')
    expect(r.scenes).toEqual([{ number: '12', description: 'EXT. ROOFTOP - Chase begins', time: '07:30' }])
    expect(r.cast).toEqual([])
    expect(r.skipped).toEqual([])
  })

  it('handles Sc / Scene / # markers, letter suffixes and trailing times', () => {
    const r = parseScheduleText(
      ['Scene 4A: INT. DINER - Maya confronts Sam @ 9am', '#7 - EXT. ALLEY 14:30', 'sc. 2b INT. LAB 11:00pm'].join('\n'),
    )
    expect(r.scenes).toEqual([
      { number: '4A', description: 'INT. DINER - Maya confronts Sam', time: '09:00' },
      { number: '7', description: 'EXT. ALLEY', time: '14:30' },
      { number: '2B', description: 'INT. LAB', time: '23:00' },
    ])
  })

  it('keeps scenes without a time (time is empty)', () => {
    const r = parseScheduleText('Sc 9 - INT. OFFICE')
    expect(r.scenes).toEqual([{ number: '9', description: 'INT. OFFICE', time: '' }])
  })

  it('accepts bare sluglines and bulleted lines', () => {
    const r = parseScheduleText('- 3pm INT. GARAGE - Fight\n• 4:30pm Scene 11')
    expect(r.scenes).toEqual([
      { number: '', description: 'INT. GARAGE - Fight', time: '15:00' },
      { number: '11', description: '', time: '16:30' },
    ])
  })
})

describe('parseScheduleText — cast', () => {
  it('parses "as", "/", "Cast:" and parenthesised forms', () => {
    const r = parseScheduleText(
      [
        '6:45am Sarah Chen as Dr. Park',
        'Cast: Tom Reyes / Detective Cole 08:15',
        '- 7pm Lina Ortiz (Mother)',
      ].join('\n'),
    )
    expect(r.cast).toEqual([
      { actor: 'Sarah Chen', character: 'Dr. Park', time: '06:45' },
      { actor: 'Tom Reyes', character: 'Detective Cole', time: '08:15' },
      { actor: 'Lina Ortiz', character: 'Mother', time: '19:00' },
    ])
  })

  it('does not mistake an actor named Scott for a scene marker', () => {
    const r = parseScheduleText('6:00 Scott Lang as Ant')
    expect(r.scenes).toEqual([])
    expect(r.cast).toEqual([{ actor: 'Scott Lang', character: 'Ant', time: '06:00' }])
  })

  it('accepts dash-separated names with a time, but not dash-separated notes with digits', () => {
    const r = parseScheduleText('6:45am - Sarah Chen - Dr. Park\n12:30 Crew lunch - 30 min')
    expect(r.cast).toEqual([{ actor: 'Sarah Chen', character: 'Dr. Park', time: '06:45' }])
    expect(r.skipped).toEqual(['12:30 Crew lunch - 30 min'])
  })
})

describe('parseScheduleText — mixed input', () => {
  it('handles mixed 12h/24h scenes and cast with section headers and noise', () => {
    const text = `
      SCENES
      07:30 Sc 12 - EXT. ROOFTOP - Chase begins
      2pm Scene 14: INT. STAIRWELL
      3 - INT. BASEMENT 16:00

      CAST
      6:45am Sarah Chen as Dr. Park
      14:00 Marcus Bell / Officer Dunn
      Bob - Steve 9am
      random words
    `
    const r = parseScheduleText(text)
    expect(r.scenes.map((s) => [s.number, s.time])).toEqual([
      ['12', '07:30'],
      ['14', '14:00'],
      ['3', '16:00'],
    ])
    expect(r.cast.map((c) => [c.actor, c.character, c.time])).toEqual([
      ['Sarah Chen', 'Dr. Park', '06:45'],
      ['Marcus Bell', 'Officer Dunn', '14:00'],
      ['Bob', 'Steve', '09:00'],
    ])
    expect(r.skipped).toEqual(['random words'])
  })

  it('handles CRLF, blank input and unparseable lines', () => {
    expect(parseScheduleText('')).toEqual({ scenes: [], cast: [], skipped: [] })
    const r = parseScheduleText('Sc 1 - INT. A 7am\r\nrandom words\r\n')
    expect(r.scenes).toHaveLength(1)
    expect(r.skipped).toEqual(['random words'])
  })

  it('is deterministic', () => {
    const t = '07:30 Sc 12 - EXT. ROOFTOP\n6:45am Sarah Chen as Dr. Park'
    expect(parseScheduleText(t)).toEqual(parseScheduleText(t))
  })
})
