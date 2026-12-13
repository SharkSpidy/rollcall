import { Check, ClipboardPaste, Link2, Moon, Printer, Sun } from 'lucide-react'
import { btn, btnPrimary, iconBtn } from './ui'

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

export function Wordmark() {
  return (
    <div className="flex items-center gap-2 select-none" aria-label="RollCall">
      <span
        aria-hidden="true"
        className="flex h-7 w-7 items-center justify-center border-2 border-line bg-signal text-[11px] leading-none text-black shadow-hard-sm"
      >
        <span className="motion-safe:animate-pulse" style={{ animationDuration: '2.4s' }}>
          ●
        </span>
      </span>
      <span className="text-lg leading-none font-black tracking-tight text-ink uppercase">ROLLCALL</span>
    </div>
  )
}

export function HeaderBar({ crewView, copied, theme, onQuickPaste, onShare, onPrint, onToggleTheme }: Props) {
  return (
    <header className="no-print sticky top-0 z-30 border-b-2 border-line bg-surface">
      <div className="mx-auto flex min-h-14 max-w-[1400px] items-center justify-between gap-2 px-3 py-1.5 sm:px-5">
        <Wordmark />
        {/* Icon-only below `sm` so the bar fits a 375px screen, with room for the 3px shadows. */}
        <div className="flex items-center gap-2">
          {!crewView && (
            <button type="button" onClick={onQuickPaste} aria-label="Quick Paste" className={`${btn} max-sm:px-0 max-sm:min-w-11`}>
              <ClipboardPaste size={18} aria-hidden="true" />
              <span className="hidden sm:inline">Quick Paste</span>
            </button>
          )}
          <button
            type="button"
            onClick={onShare}
            aria-label={copied ? 'Link copied' : 'Share Link'}
            className={`${copied ? btnPrimary : btn} max-sm:px-0 max-sm:min-w-11`}
          >
            {copied ? <Check size={18} aria-hidden="true" /> : <Link2 size={18} aria-hidden="true" />}
            <span className="hidden sm:inline">{copied ? 'Copied!' : 'Share Link'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className={`${btn} ${iconBtn}`}
          >
            {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={onPrint}
            aria-label="Print / Save PDF"
            className={`${btnPrimary} max-sm:px-0 max-sm:min-w-11`}
          >
            <Printer size={18} aria-hidden="true" />
            <span className="hidden sm:inline">Print / Save PDF</span>
          </button>
        </div>
      </div>
    </header>
  )
}
