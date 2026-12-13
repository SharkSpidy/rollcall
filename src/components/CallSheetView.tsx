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

const mono = 'font-mono tabular-nums'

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
      <span className="ml-0.5 text-[0.7em] font-semibold">{parts.meridiem}</span>
    </span>
  )
}

function GeneralCallRow({ time }: { time: string }) {
  return (
    <div className="ink-fill flex items-center justify-between gap-3 rounded-xl bg-paper-ink px-4 py-3.5 text-white">
      <div>
        <p className="muted text-[11px] font-bold tracking-[0.2em] text-white/70 uppercase">Milestone</p>
        <p className="text-base font-extrabold tracking-wide">GENERAL CALL</p>
      </div>
      <Time value={time} className="signal-ink text-2xl font-bold text-paper-signal" />
    </div>
  )
}

function CastRow({ item }: { item: Extract<TimelineItem, { kind: 'cast' }> }) {
  const { actor, character } = item.member
  return (
    <div className="signal-fill flex items-center justify-between gap-3 rounded-full border border-paper-signal/30 bg-paper-soft py-2 pr-2 pl-4">
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-paper-ink">{actor || 'Unnamed actor'}</p>
        {character && <p className="muted truncate text-xs text-paper-muted">as {character}</p>}
      </div>
      <span className="ink-fill shrink-0 rounded-full bg-white px-3 py-1.5 text-sm font-bold text-paper-signal-text shadow-sm">
        <span className="muted mr-1.5 hidden text-[11px] font-semibold tracking-widest text-paper-muted uppercase sm:inline">Call</span>
        <Time value={item.time} className="signal-ink" />
      </span>
    </div>
  )
}

function SceneCard({ item }: { item: Extract<TimelineItem, { kind: 'scene' }> }) {
  const { number, description } = item.scene
  return (
    <div className="flex items-start gap-3 rounded-xl border border-paper-line bg-white p-3">
      <span className={`${mono} ink-fill shrink-0 rounded-md bg-paper-jet px-2.5 py-1.5 text-sm font-bold tracking-wide whitespace-nowrap text-white`}>
        {number ? `SC ${number}` : 'SC —'}
      </span>
      <p className="min-w-0 flex-1 self-center text-sm leading-snug font-medium text-paper-ink">
        {description || <span className="muted text-paper-muted">No description</span>}
      </p>
      <span className="signal-fill shrink-0 rounded-md bg-paper-soft px-2 py-1 text-sm font-bold text-paper-signal-text">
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
    <ol className={`space-y-2.5 ${className}`} aria-label="Call sheet timeline">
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
              <span className="no-print absolute -top-2 left-4 z-10 rounded-full bg-paper-ink px-2 py-0.5 text-[11px] font-bold tracking-widest text-white uppercase">
                Next up
              </span>
            )}
            <div className={status === 'next' ? 'rounded-xl ring-2 ring-paper-ink ring-offset-2 ring-offset-white' : ''}>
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
    <article className="sheet-card mx-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-paper-line bg-paper text-paper-ink shadow-[0_1px_0_rgba(0,0,0,0.04),0_12px_32px_-12px_rgba(0,0,0,0.25)]">
      <div className="clapper-bar" aria-hidden="true" />
      <div className="sheet-body space-y-6 p-5 sm:p-8">
        {/* Shoot day header */}
        <header className="space-y-5">
          <div>
            <p className="muted text-xs font-bold tracking-[0.22em] text-paper-muted uppercase">Call Sheet</p>
            <h1 className="mt-1 text-2xl leading-tight font-black tracking-tight break-words text-paper-ink sm:text-3xl">
              {displayTitle(sheet.title)}
            </h1>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
            <div>
              <p className="muted text-xs font-bold tracking-[0.22em] text-paper-muted uppercase">General Call</p>
              <div className="signal-fill inline-block rounded-xl bg-paper-signal px-4 py-2 sm:px-5">
                <p
                  className={`${mono} gc-time text-[4rem] leading-[0.95] font-black tracking-tighter text-paper-ink sm:text-8xl`}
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
                <p className="flex items-center gap-2 font-semibold text-paper-ink">
                  <CalendarDays size={16} className="muted shrink-0 text-paper-muted" aria-hidden="true" />
                  {dateLabel}
                  {live && (
                    <span className="no-print rounded-full bg-paper-soft px-2 py-0.5 text-xs font-bold text-paper-signal-text">
                      TODAY
                    </span>
                  )}
                </p>
              )}
              {location && (
                <div className="space-y-1">
                  <p className="flex items-start gap-2 font-medium text-paper-ink">
                    <MapPin size={16} className="muted mt-0.5 shrink-0 text-paper-muted" aria-hidden="true" />
                    <span className="break-words">{location}</span>
                  </p>
                  <a
                    href={mapsUrl(location)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="no-print inline-flex min-h-11 items-center gap-1.5 rounded-lg text-sm font-semibold text-paper-ink underline underline-offset-4 hover:decoration-2 lg:min-h-0"
                  >
                    Open in Maps <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Filter pills (screen only) */}
        <div className="no-print flex items-center justify-between gap-3 border-t border-paper-line pt-5">
          <div role="group" aria-label="Filter timeline" className="inline-flex rounded-full bg-paper-line/50 p-1">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={`h-11 min-w-[4.5rem] cursor-pointer rounded-full px-4 text-sm font-semibold transition-colors duration-200 lg:h-9 ${
                  filter === f.id ? 'bg-paper-ink text-white shadow-sm' : 'text-paper-muted hover:text-paper-ink'
                }`}
              >
                {f.label}
                <span className={`${mono} ml-1.5 text-xs ${filter === f.id ? 'text-white/70' : 'text-paper-muted'}`}>
                  {counts[f.id]}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Timeline (the on-screen version honours the filter) */}
        <div className={filter === 'all' ? '' : 'print:hidden'}>
          {visible.length === 0 ? (
            <p className="muted rounded-xl border border-dashed border-paper-line p-6 text-center text-sm text-paper-muted">
              No {filter} on the sheet yet.
            </p>
          ) : (
            <Timeline key={filter} items={visible} nextIndex={nextIndex} live={live} />
          )}

          {!hasContent && filter === 'all' && (
            <div className="no-print mt-3 flex flex-col items-center gap-3 rounded-xl border border-dashed border-paper-line px-4 py-7 text-center">
              <Clapperboard size={28} className="text-paper-ink" aria-hidden="true" />
              <div>
                <p className="text-sm font-bold text-paper-ink">No scenes or cast yet</p>
                <p className="mt-1 text-sm text-paper-muted">
                  Add the first scene in the editor, or paste a schedule you already have.
                </p>
              </div>
              {(onQuickPaste || onLoadSample) && (
                <div className="flex flex-wrap justify-center gap-2">
                  {onQuickPaste && (
                    <button
                      type="button"
                      onClick={onQuickPaste}
                      className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg bg-paper-ink px-4 text-sm font-semibold text-white transition-colors hover:bg-paper-jet"
                    >
                      <ClipboardPaste size={16} aria-hidden="true" />
                      Paste a schedule
                    </button>
                  )}
                  {onLoadSample && (
                    <button
                      type="button"
                      onClick={onLoadSample}
                      className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg border border-paper-line px-4 text-sm font-semibold text-paper-ink transition-colors hover:border-paper-ink"
                    >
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
          <section className="cast-summary space-y-2 border-t border-paper-line pt-5" aria-label="Cast summary">
            <h2 className="muted text-xs font-bold tracking-[0.22em] text-paper-muted uppercase">Cast Summary</h2>
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="muted border-b border-paper-line text-left text-xs tracking-wider text-paper-muted uppercase">
                  <th className="py-1.5 pr-3 font-semibold">Actor</th>
                  <th className="py-1.5 pr-3 font-semibold">Character</th>
                  <th className="py-1.5 text-right font-semibold">Call</th>
                </tr>
              </thead>
              <tbody>
                {cast.map((c) => (
                  <tr key={c.id} className="border-b border-paper-line/70 last:border-0">
                    <td className="py-2 pr-3 font-semibold text-paper-ink">{c.actor || '—'}</td>
                    <td className="muted py-2 pr-3 text-paper-muted">{c.character || '—'}</td>
                    <td className="py-2 text-right font-bold text-paper-signal-text">
                      <Time value={c.time} className="signal-ink" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        <footer className="border-t border-paper-line pt-4 text-center">
          <p className="muted text-[11px] font-bold tracking-[0.3em] text-paper-muted uppercase">GENERATED WITH ROLLCALL</p>
        </footer>
      </div>
    </article>
  )
}
