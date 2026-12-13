/** A time of day in 24-hour `HH:MM` form, or an empty string when not yet set. */
export type TimeString = string

export interface Scene {
  id: string
  /** Scene number as written on the script, e.g. `1A`, `4`. */
  number: string
  description: string
  time: TimeString
}

export interface CastMember {
  id: string
  actor: string
  character: string
  time: TimeString
}

export interface CallSheet {
  /** Optional; displayed as "Untitled Shoot" when blank. */
  title: string
  /** ISO date `YYYY-MM-DD`, or empty. */
  date: string
  location: string
  generalCall: TimeString
  scenes: Scene[]
  cast: CastMember[]
}

export type TimelineFilter = 'all' | 'scenes' | 'cast'

export type TimelineItem =
  | { kind: 'general'; id: string; time: TimeString }
  | { kind: 'cast'; id: string; time: TimeString; member: CastMember }
  | { kind: 'scene'; id: string; time: TimeString; scene: Scene }
