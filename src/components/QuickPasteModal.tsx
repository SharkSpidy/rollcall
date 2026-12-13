import { useEffect, useMemo, useRef, useState } from 'react'
import { ClipboardPaste, X } from 'lucide-react'
import { parseScheduleText, type ParsedSchedule } from '../utils/parseScheduleText'
import { formatTime12 } from '../utils/timeline'
import { btn, btnPrimary, heading, iconBtn, input, mono } from './ui'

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
      <div className="absolute inset-0 bg-black/60" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quickpaste-title"
        className="relative m-3 flex max-h-[92vh] w-[calc(100%-1.5rem)] flex-col rounded-lg border border-line bg-surface shadow-hard sm:m-0 sm:max-w-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line bg-workspace px-3 py-2 text-ink">
          <h2 id="quickpaste-title" className={`${heading} flex items-center gap-2 text-base`}>
            <ClipboardPaste size={18} aria-hidden="true" />
            Quick Paste
          </h2>
          <button type="button" onClick={onClose} aria-label="Close Quick Paste" className={`${btn} ${iconBtn} text-ink`}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="grid flex-1 gap-5 overflow-y-auto p-4 sm:grid-cols-2">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="quickpaste-text" className="font-mono text-xs font-bold tracking-wider text-ink uppercase">
                Paste your list
              </label>
              <button type="button" onClick={() => setText(EXAMPLE)} className={`${btn} text-xs`}>
                Insert example
              </button>
            </div>
            <textarea
              id="quickpaste-text"
              ref={areaRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              spellCheck={false}
              placeholder={'07:30 Sc 12 - EXT. ROOFTOP - Chase begins\n6:45am Sarah Chen as Dr. Park'}
              className={`${input} ${mono} h-48 resize-none py-3 leading-relaxed sm:h-72`}
            />
            <p className="text-xs font-medium text-muted">
              Reads 7:30am, 2pm, 07:30 and 14:00. Scenes start with Sc, Scene or #. Cast lines use “as”, “/” or “Cast:”.
            </p>
          </div>

          <div className="space-y-2" aria-live="polite">
            <p className="font-mono text-xs font-bold tracking-wider text-ink uppercase">
              Preview · {parsed.scenes.length} scene{parsed.scenes.length === 1 ? '' : 's'}, {parsed.cast.length} cast
            </p>
            <div className="h-48 space-y-3 overflow-y-auto border border-line rounded-md bg-workspace p-3 text-sm sm:h-72">
              {total === 0 && parsed.skipped.length === 0 && (
                <p className="font-medium text-muted">Detected scenes and cast will appear here as you type.</p>
              )}

              {parsed.scenes.length > 0 && (
                <ul className="space-y-2" aria-label="Detected scenes">
                  {parsed.scenes.map((s, i) => (
                    <li key={`s${i}`} className="flex items-start gap-2 border border-line rounded-md bg-surface p-2">
                      <span className={`${mono} shrink-0 border border-line rounded-md bg-ink px-1.5 py-0.5 text-xs font-bold text-on-ink`}>
                        SC {s.number || '—'}
                      </span>
                      <span className="min-w-0 flex-1 font-bold break-words">
                        {s.description || <em className="font-medium text-muted">No description</em>}
                      </span>
                      <span className={`${mono} shrink-0 text-xs font-bold`}>{formatTime12(s.time)}</span>
                    </li>
                  ))}
                </ul>
              )}

              {parsed.cast.length > 0 && (
                <ul className="space-y-2" aria-label="Detected cast">
                  {parsed.cast.map((c, i) => (
                    <li key={`c${i}`} className="flex items-start gap-2 border border-line rounded-md bg-mint p-2 text-black">
                      <span className="min-w-0 flex-1 break-words">
                        <strong className="font-semibold">{c.actor}</strong>{' '}
                        <span className={`${mono} text-xs`}>as {c.character}</span>
                      </span>
                      <span className={`${mono} shrink-0 text-xs font-bold`}>{formatTime12(c.time)}</span>
                    </li>
                  ))}
                </ul>
              )}

              {parsed.skipped.length > 0 && (
                <div className="border border-line rounded-md bg-coral p-2 text-black">
                  <p className="font-mono text-xs font-bold uppercase">
                    Couldn’t read {parsed.skipped.length} line{parsed.skipped.length === 1 ? '' : 's'}
                  </p>
                  <ul className="mt-1 space-y-0.5 text-xs">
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

        <div className="flex items-center justify-end gap-3 border-t border-line px-4 py-3">
          <button type="button" onClick={onClose} className={btn}>
            Cancel
          </button>
          <button type="button" onClick={submit} disabled={total === 0} className={btnPrimary}>
            Add to Sheet{total > 0 ? ` (${total})` : ''}
          </button>
        </div>
      </div>
    </div>
  )
}
