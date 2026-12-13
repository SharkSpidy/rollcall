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
    <div className="flex min-w-0 items-center gap-2.5 select-none" aria-label="RollCall">
      {/* The same file the browser tab uses (public/favicon.png), framed like the rest of the UI.
          The image is 64px, shown at 28px inside the frame so it stays sharp on 2x screens. */}
      <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden border-2 border-line bg-signal shadow-hard-sm">
        <img
          src={`${import.meta.env.BASE_URL}favicon.png`}
          alt=""
          width={28}
          height={28}
          draggable={false}
          className="block h-7 w-7 object-cover"
        />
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
