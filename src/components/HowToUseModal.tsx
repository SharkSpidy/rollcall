import { useEffect, useRef } from 'react'
import { CalendarDays, ClipboardPaste, HelpCircle, Printer, Share2, X } from 'lucide-react'

interface Props {
  open: boolean
  onClose: () => void
}

const STEPS = [
  {
    icon: CalendarDays,
    title: 'Set Your Shoot Day',
    body: (
      <>
        Enter the production title, date, location (the location name links to Google Maps), and the general call
        time.
      </>
    ),
  },
  {
    icon: ClipboardPaste,
    title: 'Add Scenes & Cast — or Quick Paste',
    body: (
      <>
        Add scenes and cast one by one, or paste a messy plain-text schedule into <strong>Quick Paste</strong>. It
        fills the timeline for you in time order.
      </>
    ),
  },
  {
    icon: Share2,
    title: 'Share to Crew Phones (No Login)',
    body: (
      <>
        Hit <strong>Share Link</strong> to copy a link. The link holds the whole sheet, so it opens straight into a
        clean, read-only Crew View on any phone. No account needed.
      </>
    ),
  },
  {
    icon: Printer,
    title: 'Print or Save PDF',
    body: (
      <>
        Hit <strong>Print</strong> at any time for a full, pen-ready call sheet. It always prints the whole day, even
        if a filter is on screen.
      </>
    ),
  },
]

/** Sharp Neo-Brutalist guide: 2px black rules, hard 6px shadow, black header bar. */
export function HowToUseModal({ open, onClose }: Props) {
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    closeRef.current?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key !== 'Tab') return
      const panel = panelRef.current
      if (!panel) return
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'),
      ).filter((el) => !el.hasAttribute('disabled'))
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      previous?.focus?.()
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="no-print fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} aria-hidden="true" />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="howto-title"
        className="relative m-3 flex max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] flex-col border-2 border-black bg-white text-black shadow-[6px_6px_0px_#000] sm:m-0 sm:max-w-lg"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b-2 border-black bg-black px-3 py-2.5 text-white">
          <h2 id="howto-title" className="flex min-w-0 items-center gap-2 font-mono text-sm font-black tracking-widest uppercase">
            <HelpCircle size={18} aria-hidden="true" className="shrink-0" />
            <span className="truncate">How to Use RollCall</span>
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close How to Use"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center border-2 border-white bg-black text-white transition-colors duration-100 hover:bg-white hover:text-black motion-reduce:transition-none"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-3 sm:px-4 sm:py-4">
          <ol className="space-y-3">
            {STEPS.map((step, i) => {
              const Icon = step.icon
              return (
                <li key={step.title} className="flex gap-3 border-2 border-black bg-white p-3 shadow-[3px_3px_0px_#000]">
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-black bg-[#ffe600] font-mono text-base font-black"
                  >
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <h3 className="flex items-start gap-1.5 text-sm leading-tight font-black tracking-wide uppercase">
                      <Icon size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                      <span>{step.title}</span>
                    </h3>
                    <p className="mt-1.5 text-sm leading-snug font-medium text-black">{step.body}</p>
                  </div>
                </li>
              )
            })}
          </ol>
        </div>

        <div className="shrink-0 border-t-2 border-black bg-white px-3 pt-2.5 pb-3 sm:px-4">
          <p className="text-xs leading-snug font-semibold text-black">
            Tip: everything saves automatically in this browser. No account is needed.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="mt-2.5 w-full cursor-pointer border-2 border-black bg-[#ffe600] py-2.5 font-mono text-sm font-black tracking-widest text-black uppercase shadow-[3px_3px_0px_#000] transition-transform duration-100 active:translate-x-px active:translate-y-px motion-reduce:transition-none"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  )
}
