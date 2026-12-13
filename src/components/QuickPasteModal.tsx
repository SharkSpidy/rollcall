import { useEffect, useMemo, useRef, useState } from 'react'
import { ClipboardPaste, X } from 'lucide-react'
import { parseScheduleText, type ParsedSchedule } from '../utils/parseScheduleText'
import { formatTime12 } from '../utils/timeline'

interface Props {
  open: boolean
  onClose: () => void
  onImport: (parsed: ParsedSchedule) => void
}

const EXAMPLE = `SCENES
07:30 Sc 12 - EXT. ROOFTOP - Chase begins
- 9:15am Scene 14: INT. STAIRWELL - Fight
#15 INT. BASEMENT 2pm

CAST
6:45am Sarah Chen as Dr. Park
Cast: Marcus Bell / Officer Dunn 14:00`

const mono = 'font-mono tabular-nums'

export function QuickPasteModal({ open, onClose, onImport }: Props) {
  const [text, setText] = useState('')
  const areaRef = useRef<HTMLTextAreaElement>(null)
  const parsed = useMemo(() => parseScheduleText(text), [text])
  const total = parsed.scenes.length + parsed.cast.length

  useEffect(() => {
    if (!open) return
    areaRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const submit = () => {
    if (total === 0) return
    onImport(parsed)
    setText('')
  }

  return (
    <div className="no-print fixed inset-0 z-40 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quickpaste-title"
        className="relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl bg-surface shadow-2xl sm:max-w-2xl sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 id="quickpaste-title" className="flex items-center gap-2 text-base font-bold">
            <ClipboardPaste size={18} className="text-signal-text" aria-hidden="true" />
            Quick Paste
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Quick Paste"
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-workspace hover:text-ink"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="grid flex-1 gap-4 overflow-y-auto p-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor="quickpaste-text" className="flex items-center justify-between text-xs font-medium text-muted">
              <span>Paste your scene or cast list</span>
              <button
                type="button"
                onClick={() => setText(EXAMPLE)}
                className="cursor-pointer font-semibold text-signal-text underline-offset-4 hover:underline"
              >
                Insert example
              </button>
            </label>
            <textarea
              id="quickpaste-text"
              ref={areaRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              spellCheck={false}
              placeholder={'07:30 Sc 12 - EXT. ROOFTOP - Chase begins\n6:45am Sarah Chen as Dr. Park'}
              className={`${mono} h-48 w-full resize-none rounded-lg border border-line bg-surface p-3 sm:text-[13px] text-base leading-relaxed outline-none placeholder:text-muted/50 focus:border-ink focus:ring-2 focus:ring-signal/30 sm:h-72`}
            />
            <p className="text-xs text-muted">
              Reads 7:30am, 2pm, 07:30 and 14:00. Scenes start with Sc, Scene or #. Cast lines use “as”, “/” or “Cast:”.
            </p>
          </div>

          <div className="space-y-2" aria-live="polite">
            <p className="text-xs font-medium text-muted">
              Preview ·{' '}
              <span className="font-semibold text-ink">
                {parsed.scenes.length} scene{parsed.scenes.length === 1 ? '' : 's'}, {parsed.cast.length} cast
              </span>
            </p>
            <div className="h-48 space-y-3 overflow-y-auto rounded-lg border border-line bg-workspace/60 p-3 text-sm sm:h-72">
              {total === 0 && parsed.skipped.length === 0 && (
                <p className="text-muted">Detected scenes and cast will appear here as you type.</p>
              )}

              {parsed.scenes.length > 0 && (
                <ul className="space-y-1.5" aria-label="Detected scenes">
                  {parsed.scenes.map((s, i) => (
                    <li key={`s${i}`} className="flex items-start gap-2">
                      <span className={`${mono} shrink-0 rounded bg-ink px-1.5 py-0.5 text-xs font-bold text-on-ink`}>
                        SC {s.number || '—'}
                      </span>
                      <span className="min-w-0 flex-1 break-words">{s.description || <em className="text-muted">No description</em>}</span>
                      <span className={`${mono} shrink-0 rounded bg-signal-soft px-1.5 py-0.5 text-xs font-bold text-signal-text`}>
                        {formatTime12(s.time)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {parsed.cast.length > 0 && (
                <ul className="space-y-1.5" aria-label="Detected cast">
                  {parsed.cast.map((c, i) => (
                    <li key={`c${i}`} className="flex items-start gap-2">
                      <span className="min-w-0 flex-1 break-words">
                        <strong>{c.actor}</strong> <span className="text-muted">as {c.character}</span>
                      </span>
                      <span className={`${mono} shrink-0 rounded bg-signal-soft px-1.5 py-0.5 text-xs font-bold text-signal-text`}>
                        {formatTime12(c.time)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {parsed.skipped.length > 0 && (
                <div className="border-t border-line pt-2">
                  <p className="text-xs font-semibold text-muted">
                    Couldn’t read {parsed.skipped.length} line{parsed.skipped.length === 1 ? '' : 's'}
                  </p>
                  <ul className="mt-1 space-y-0.5 text-xs text-muted/80">
                    {parsed.skipped.map((l, i) => (
                      <li key={`k${i}`} className={`${mono} truncate`}>
                        {l}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-line px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-11 cursor-pointer rounded-lg px-4 text-sm font-medium text-muted hover:bg-workspace hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={total === 0}
            className="h-11 cursor-pointer rounded-lg bg-ink px-5 text-sm font-semibold text-on-ink transition-colors hover:bg-ink/85 disabled:cursor-not-allowed disabled:bg-line disabled:text-muted"
          >
            Add to Sheet{total > 0 ? ` (${total})` : ''}
          </button>
        </div>
      </div>
    </div>
  )
}
