import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { CalendarDays, Clapperboard, ClipboardPaste, ExternalLink, MapPin, RotateCcw } from 'lucide-react'
import type { CallSheet, TimelineFilter, TimelineItem } from '../types/callSheet'
import {
  buildTimeline,
  displayTitle,
  formatDateLong,
  formatTimeParts,
  isSameDay,
  mapsUrl,
  nextUpIndex,
  sortedCast,
} from '../utils/timeline'
import { btn, btnPrimary, heading, mono, sectionBar } from './ui'

type Status = 'past' | 'next' | 'upcoming'

interface Props {
  sheet: CallSheet
  /** Shown in the empty state. Omit them (crew view) to hide the actions. */
  onQuickPaste?: () => void
  onLoadSample?: () => void
}

/** Current time, refreshed each minute, only while `enabled`. */
function useNow(enabled: boolean): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    if (!enabled) return
    setNow(new Date())
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [enabled])
  return now
}

function Time({ value, className = '' }: { value: string; className?: string }) {
  const parts = formatTimeParts(value)
  if (!parts) return <span className={`${mono} ${className}`}>TBD</span>
  return (
    <span className={`${mono} whitespace-nowrap ${className}`}>
      {parts.clock}
      <span className="ml-0.5 text-[0.7em] font-bold">{parts.meridiem}</span>
    </span>
  )
}

/** Black slate row: the one milestone everything else hangs off. */
function GeneralCallRow({ time }: { time: string }) {
  return (
    <div className="ink-fill flex items-center justify-between gap-3 border-2 border-line bg-ink px-4 py-3 text-on-ink shadow-hard-sm">
      <div>
        <p className="muted font-mono text-xs font-bold tracking-widest text-on-ink/80 uppercase">Milestone</p>
        <p className={`${heading} text-lg leading-tight`}>GENERAL CALL</p>
      </div>
      <Time value={time} className="signal-ink text-2xl font-black text-signal" />
    </div>
  )
}

/** Cast rows are mint so they never blur into the white scene cards. */
function CastRow({ item }: { item: Extract<TimelineItem, { kind: 'cast' }> }) {
  const { actor, character } = item.member
  return (
    <div className="signal-fill flex items-center justify-between gap-3 border-2 border-line bg-mint py-2 pr-2 pl-3 text-black shadow-hard-sm">
      <div className="min-w-0">
        <p className={`${heading} truncate text-sm`}>{actor || 'Unnamed actor'}</p>
        {character && <p className={`${mono} truncate text-xs font-medium`}>as {character}</p>}
      </div>
      <span className="shrink-0 border-2 border-line bg-surface px-2.5 py-1.5 text-sm font-bold text-ink">
        <span className="muted mr-1.5 hidden font-mono text-xs tracking-widest text-muted uppercase sm:inline">Call</span>
        <Time value={item.time} className="signal-ink" />
      </span>
    </div>
  )
}

function SceneCard({ item }: { item: Extract<TimelineItem, { kind: 'scene' }> }) {
  const { number, description } = item.scene
  return (
    <div className="flex items-start gap-3 border-2 border-line bg-surface p-3 text-ink shadow-hard-sm">
      <span className={`${mono} ink-fill shrink-0 border-2 border-line bg-ink px-2.5 py-1.5 text-sm font-bold tracking-wide whitespace-nowrap text-on-ink`}>
        {number ? `SC ${number}` : 'SC —'}
      </span>
      <p className="min-w-0 flex-1 self-center text-sm leading-snug font-bold">
        {description || <span className="muted font-medium text-muted">No description</span>}
      </p>
      <span className="shrink-0 border-2 border-line bg-surface px-2 py-1 text-sm font-bold">
        <Time value={item.time} className="signal-ink" />
      </span>
    </div>
  )
}

function Timeline({
  items,
  nextIndex = -1,
  live = false,
  className = '',
}: {
  items: TimelineItem[]
  nextIndex?: number
  live?: boolean
  className?: string
}) {
  return (
    <ol className={`space-y-3 ${className}`} aria-label="Call sheet timeline">
      {items.map((item, i) => {
        // Only mark progress on the shoot day itself.
        const status: Status = !live ? 'upcoming' : nextIndex === -1 || i < nextIndex ? 'past' : i === nextIndex ? 'next' : 'upcoming'
        return (
          <li
            key={`${item.kind}-${item.id}`}
            className={`timeline-card rise relative transition-opacity ${status === 'past' ? 'opacity-55' : ''}`}
            style={{ '--d': `${Math.min(i, 10) * 35}ms` } as CSSProperties}
            aria-current={status === 'next' ? 'step' : undefined}
          >
            {status === 'next' && (
              <span className="no-print absolute -top-3 left-3 z-10 border-2 border-line bg-signal px-2 py-0.5 font-mono text-xs font-bold tracking-widest text-black uppercase shadow-hard-sm">
                Next up
              </span>
            )}
            <div className={status === 'next' ? 'outline-3 outline-offset-4 outline-ink outline-dashed' : ''}>
              {item.kind === 'general' && <GeneralCallRow time={item.time} />}
              {item.kind === 'cast' && <CastRow item={item} />}
              {item.kind === 'scene' && <SceneCard item={item} />}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

const FILTERS: { id: TimelineFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'scenes', label: 'Scenes' },
  { id: 'cast', label: 'Cast' },
]

export function CallSheetView({ sheet, onQuickPaste, onLoadSample }: Props) {
  const [filter, setFilter] = useState<TimelineFilter>('all')

  const live = isSameDay(sheet.date, new Date())
  const now = useNow(live)

  const visible = useMemo(() => buildTimeline(sheet, filter), [sheet, filter])
  // Print always shows the full day, whichever filter is active on screen.
  const full = useMemo(() => (filter === 'all' ? visible : buildTimeline(sheet, 'all')), [sheet, filter, visible])
  const cast = useMemo(() => sortedCast(sheet), [sheet])

  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  const nextIndex = live ? nextUpIndex(visible, nowMinutes) : -1

  const dateLabel = formatDateLong(sheet.date)
  const location = sheet.location.trim()
  const hasContent = sheet.scenes.length > 0 || sheet.cast.length > 0
  const gcParts = formatTimeParts(sheet.generalCall)

  const counts: Record<TimelineFilter, number> = {
    all: sheet.scenes.length + sheet.cast.length,
    scenes: sheet.scenes.length,
    cast: sheet.cast.length,
  }

  return (
    <article className="sheet-card mx-auto w-full max-w-3xl border-2 border-black bg-white shadow-hard">
      <div className="slate-bar" aria-hidden="true" />
      {/* `.paper` pins the tokens to light values so the sheet looks the same in both themes. */}
      <div className="paper sheet-body space-y-6 p-4 sm:p-8">
        {/* Shoot day header */}
        <header className="space-y-5">
          <div>
            <p className="inline-block border-2 border-line bg-ink px-2 py-0.5 font-mono text-xs font-bold tracking-widest text-on-ink uppercase ink-fill">
              Call Sheet
            </p>
            <h1 className={`${heading} mt-3 text-[1.7rem] leading-none break-words text-ink sm:text-5xl`}>
              {displayTitle(sheet.title)}
            </h1>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
            <div>
              <p className="mb-2 font-mono text-xs font-bold tracking-widest text-ink uppercase">General Call</p>
              <div className="signal-fill inline-block border-2 border-line bg-signal px-4 py-2 shadow-hard sm:px-5">
                <p
                  className={`${mono} gc-time text-[3.75rem] leading-[0.95] font-black tracking-tighter text-black sm:text-8xl`}
                  aria-label={`General call ${gcParts ? `${gcParts.clock} ${gcParts.meridiem}` : 'to be determined'}`}
                >
                  {gcParts ? (
                    <>
                      {gcParts.clock}
                      <span className="ml-2 text-[0.3em] font-bold tracking-normal">{gcParts.meridiem}</span>
                    </>
                  ) : (
                    'TBD'
                  )}
                </p>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              {dateLabel && (
                <p className={`${mono} flex flex-wrap items-center gap-2 font-bold text-ink`}>
                  <CalendarDays size={16} className="shrink-0" aria-hidden="true" />
                  {dateLabel}
                  {live && (
                    <span className="no-print border-2 border-line bg-signal px-2 py-0.5 text-xs font-bold text-black">
                      TODAY
                    </span>
                  )}
                </p>
              )}
              {location && (
                <div className="space-y-2">
                  <p className={`${mono} flex items-start gap-2 font-bold text-ink`}>
                    <MapPin size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span className="break-words">{location}</span>
                  </p>
                  <a href={mapsUrl(location)} target="_blank" rel="noopener noreferrer" className={`${btn} no-print w-fit text-xs`}>
                    Open in Maps <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Filter controls (screen only) */}
        <div className="no-print border-t-2 border-line pt-5">
          <div role="group" aria-label="Filter timeline" className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={`${filter === f.id ? btnPrimary : btn} min-w-[5.5rem]`}
              >
                {f.label}
                <span className="text-xs">{counts[f.id]}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Timeline (the on-screen version honours the filter) */}
        <div className={filter === 'all' ? '' : 'print:hidden'}>
          {visible.length === 0 ? (
            <p className="muted border-2 border-dashed border-line p-6 text-center font-mono text-sm font-bold text-muted uppercase">
              No {filter} on the sheet yet.
            </p>
          ) : (
            <Timeline key={filter} items={visible} nextIndex={nextIndex} live={live} />
          )}

          {!hasContent && filter === 'all' && (
            <div className="no-print mt-4 flex flex-col items-center gap-4 border-2 border-dashed border-line bg-surface px-4 py-8 text-center">
              <span className="border-2 border-line bg-signal p-3 shadow-hard-sm">
                <Clapperboard size={28} className="text-black" aria-hidden="true" />
              </span>
              <div>
                <p className={`${heading} text-lg`}>No scenes or cast yet</p>
                <p className="mt-1 text-sm font-medium text-muted">
                  Add the first scene in the editor, or paste a schedule you already have.
                </p>
              </div>
              {(onQuickPaste || onLoadSample) && (
                <div className="flex flex-wrap justify-center gap-3">
                  {onQuickPaste && (
                    <button type="button" onClick={onQuickPaste} className={btnPrimary}>
                      <ClipboardPaste size={16} aria-hidden="true" />
                      Paste a schedule
                    </button>
                  )}
                  {onLoadSample && (
                    <button type="button" onClick={onLoadSample} className={btn}>
                      <RotateCcw size={16} aria-hidden="true" />
                      Load the sample shoot
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
        {filter !== 'all' && <Timeline items={full} className="print-only" />}

        {/* Cast summary */}
        {cast.length > 0 && (
          <section className="cast-summary space-y-3" aria-label="Cast summary">
            <h2 className={`${sectionBar} ink-fill`}>Cast Summary</h2>
            <table className="w-full border-collapse border-2 border-line text-sm">
              <thead>
                <tr className="border-b-2 border-line bg-mint text-left font-mono text-xs tracking-wider text-black uppercase signal-fill">
                  <th className="px-3 py-2 font-bold">Actor</th>
                  <th className="px-3 py-2 font-bold">Character</th>
                  <th className="px-3 py-2 text-right font-bold">Call</th>
                </tr>
              </thead>
              <tbody>
                {cast.map((c) => (
                  <tr key={c.id} className="border-b-2 border-line last:border-b-0">
                    <td className="px-3 py-2 font-black uppercase">{c.actor || '—'}</td>
                    <td className={`${mono} px-3 py-2`}>{c.character || '—'}</td>
                    <td className="px-3 py-2 text-right font-bold">
                      <Time value={c.time} className="signal-ink" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        <footer className="ink-fill border-2 border-line bg-ink py-2 text-center">
          <p className="font-mono text-xs font-bold tracking-widest text-on-ink uppercase">GENERATED WITH ROLLCALL</p>
        </footer>
      </div>
    </article>
  )
}
