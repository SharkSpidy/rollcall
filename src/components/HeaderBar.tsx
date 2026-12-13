import { Check, ClipboardPaste, Link2, Moon, Printer, Sun } from 'lucide-react'

export type Theme = 'light' | 'dark'

interface Props {
  crewView: boolean
  copied: boolean
  theme: Theme
  onQuickPaste: () => void
  onShare: () => void
  onPrint: () => void
  onToggleTheme: () => void
}

// 44px touch targets on mobile; icon-only below `sm` so the bar never wraps at 375px.
const btn =
  'inline-flex h-11 min-w-11 lg:h-10 lg:min-w-10 items-center justify-center gap-2 rounded-lg px-2.5 sm:px-3 text-sm font-medium transition-colors duration-200 cursor-pointer'
const quiet = 'text-muted hover:bg-workspace hover:text-ink'

export function Wordmark() {
  return (
    <div className="flex items-center gap-2 select-none" aria-label="RollCall">
      <span
        aria-hidden="true"
        className="flex h-6 w-6 items-center justify-center rounded-md bg-signal text-[11px] leading-none text-black"
      >
        <span className="motion-safe:animate-pulse" style={{ animationDuration: '2.4s' }}>
          ●
        </span>
      </span>
      <span className="text-[17px] font-black tracking-[0.18em] text-ink">ROLLCALL</span>
    </div>
  )
}

export function HeaderBar({ crewView, copied, theme, onQuickPaste, onShare, onPrint, onToggleTheme }: Props) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
      <div className="mx-auto flex min-h-14 max-w-[1400px] items-center justify-between gap-2 px-3 sm:px-5">
        <Wordmark />
        <div className="flex items-center gap-1">
          {!crewView && (
            <button type="button" onClick={onQuickPaste} aria-label="Quick Paste" className={`${btn} ${quiet}`}>
              <ClipboardPaste size={18} aria-hidden="true" />
              <span className="hidden sm:inline">Quick Paste</span>
            </button>
          )}
          <button
            type="button"
            onClick={onShare}
            aria-label={copied ? 'Link copied' : 'Share Link'}
            className={`${btn} ${copied ? 'bg-signal-soft text-signal-text' : quiet}`}
          >
            {copied ? <Check size={18} aria-hidden="true" /> : <Link2 size={18} aria-hidden="true" />}
            <span className="hidden sm:inline">{copied ? 'Copied!' : 'Share Link'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className={`${btn} ${quiet}`}
          >
            {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={onPrint}
            aria-label="Print / Save PDF"
            className={`${btn} ml-1 bg-signal font-semibold text-black hover:brightness-95`}
          >
            <Printer size={18} aria-hidden="true" />
            <span className="hidden sm:inline">Print / Save PDF</span>
          </button>
        </div>
      </div>
    </header>
  )
}
