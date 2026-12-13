import type { CallSheet } from '../types/callSheet'
import { createId } from '../utils/timeline'

function isoDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** A realistic one-day shoot. The date defaults to a week from `today`. */
export function createSampleSheet(today: Date = new Date()): CallSheet {
  const shoot = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7)
  return {
    title: 'NIGHT SHIFT — Day 1',
    date: isoDate(shoot),
    location: 'Sunrise Diner, 214 Mercer St, Brooklyn, NY',
    generalCall: '06:00',
    scenes: [
      { id: createId(), number: '1A', description: 'INT. DINER - Maya confronts Sam', time: '07:30' },
      { id: createId(), number: '2', description: 'EXT. PARKING LOT - Sam drives off in the rain', time: '10:15' },
      { id: createId(), number: '4A', description: 'INT. KITCHEN - Lena finds the ledger', time: '13:00' },
      { id: createId(), number: '7', description: 'EXT. ROOFTOP - Dawn confession', time: '16:30' },
    ],
    cast: [
      { id: createId(), actor: 'Priya Nair', character: 'Maya', time: '06:15' },
      { id: createId(), actor: 'Daniel Okoye', character: 'Sam', time: '06:45' },
      { id: createId(), actor: 'Rosa Delgado', character: 'Lena', time: '12:00' },
    ],
  }
}

export function createBlankSheet(today: Date = new Date()): CallSheet {
  return {
    title: '',
    date: isoDate(today),
    location: '',
    generalCall: '07:00',
    scenes: [],
    cast: [],
  }
}
