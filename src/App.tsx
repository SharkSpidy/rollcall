import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertTriangle, Copy, Eye, Pencil, X } from 'lucide-react'
import type { CallSheet } from './types/callSheet'
import { createBlankSheet, createSampleSheet } from './data/sampleSheet'
import { buildShareUrl, decodeSheetHash, hasSheetHash, sanitizeSheet } from './utils/shareLink'
import { createId } from './utils/timeline'
import type { ParsedSchedule } from './utils/parseScheduleText'
import { HeaderBar, type Theme } from './components/HeaderBar'
import { EditorPanel } from './components/EditorPanel'
import { CallSheetView } from './components/CallSheetView'
import { QuickPasteModal } from './components/QuickPasteModal'

export const STORAGE_KEY = 'rollcall:sheet:v1'

function loadLocal(): CallSheet | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? sanitizeSheet(JSON.parse(raw)) : null
  } catch {
    return null
  }
}

interface Boot {
  sheet: CallSheet
  /** Opened from a share link → read-only Crew View. */
  crewView: boolean
  /** A `#sheet=` hash was present but could not be decoded. */
  linkError: boolean
}

function boot(): Boot {
  const hash = window.location.hash
  if (hasSheetHash(hash)) {
    const shared = decodeSheetHash(hash)
    if (shared) return { sheet: shared, crewView: true, linkError: false }
    return { sheet: loadLocal() ?? createSampleSheet(), crewView: false, linkError: true }
  }
  return { sheet: loadLocal() ?? createSampleSheet(), crewView: false, linkError: false }
}

const THEME_KEY = 'rollcall:theme'

function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    /* ignore */
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

interface Toast {
  id: number
  message: string
  undo?: () => void
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Fallback for non-secure contexts / older browsers.
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.setAttribute('readonly', '')
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)
      return ok
    } catch {
      return false
    }
  }
}

type Tab = 'view' | 'edit'

export default function App() {
  const [initial] = useState(boot)
  const [sheet, setSheet] = useState<CallSheet>(initial.sheet)
  const [crewView, setCrewView] = useState(initial.crewView)
  const [linkError, setLinkError] = useState(initial.linkError)
  const [tab, setTab] = useState<Tab>(initial.crewView ? 'view' : 'edit')
  const [pasteOpen, setPasteOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const [theme, setTheme] = useState<Theme>(initialTheme)
  const [toast, setToast] = useState<Toast | null>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const sheetRef = useRef(sheet)
  sheetRef.current = sheet

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  const toggleTheme = useCallback(() => {
    setTheme((t) => {
      const next: Theme = t === 'dark' ? 'light' : 'dark'
      try {
        localStorage.setItem(THEME_KEY, next)
      } catch {
        /* ignore */
      }
      return next
    })
  }, [])

  const notify = useCallback((message: string, undo?: () => void) => {
    clearTimeout(toastTimer.current)
    setToast({ id: Date.now(), message, undo })
    toastTimer.current = setTimeout(() => setToast(null), undo ? 7000 : 2500)
  }, [])

  /** Replace the sheet, with an Undo toast so a mis-tap never costs the user their work. */
  const replaceSheet = useCallback(
    (next: CallSheet, message: string) => {
      const previous = sheetRef.current
      setSheet(next)
      notify(message, () => {
        setSheet(previous)
        setToast(null)
      })
    },
    [notify],
  )

  // Auto-save local edits. Never persist a shared sheet over the viewer's own.
  useEffect(() => {
    if (crewView) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sheet))
    } catch {
      /* storage full or blocked — editing still works in memory */
    }
  }, [sheet, crewView])

  // Handle a share link pasted into an already-open tab.
  useEffect(() => {
    const onHashChange = () => {
      const b = boot()
      setSheet(b.sheet)
      setCrewView(b.crewView)
      setLinkError(b.linkError)
      if (b.crewView) setTab('view')
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(
    () => () => {
      clearTimeout(copiedTimer.current)
      clearTimeout(toastTimer.current)
    },
    [],
  )

  const share = useCallback(async () => {
    const url = buildShareUrl(sheet, window.location.href)
    const ok = await copyText(url)
    if (!ok) window.prompt('Copy this link to share your call sheet:', url)
    setCopied(true)
    clearTimeout(copiedTimer.current)
    copiedTimer.current = setTimeout(() => setCopied(false), 2000)
    if (ok) notify('Link copied. Anyone with it can open this sheet.')
  }, [sheet, notify])

  const duplicate = useCallback(() => {
    if (
      loadLocal() &&
      !window.confirm('This replaces the call sheet saved in this browser with the shared one. Continue?')
    ) {
      return
    }
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
    setCrewView(false)
    setTab('edit')
  }, [])

  const importParsed = useCallback(
    (p: ParsedSchedule) => {
      const previous = sheetRef.current
      setSheet({
        ...previous,
        scenes: [...previous.scenes, ...p.scenes.map((x) => ({ id: createId(), ...x }))],
        cast: [...previous.cast, ...p.cast.map((x) => ({ id: createId(), ...x }))],
      })
      setPasteOpen(false)
      setTab('view')
      const bits = [
        p.scenes.length && `${p.scenes.length} scene${p.scenes.length === 1 ? '' : 's'}`,
        p.cast.length && `${p.cast.length} cast`,
      ].filter(Boolean)
      notify(`Added ${bits.join(' and ')}`, () => {
        setSheet(previous)
        setToast(null)
      })
    },
    [notify],
  )

  const closePaste = useCallback(() => setPasteOpen(false), [])

  const tabBtn = (id: Tab, label: string, Icon: typeof Eye) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === id}
      onClick={() => setTab(id)}
      className={`flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-colors ${
        tab === id ? 'bg-ink text-on-ink shadow-sm' : 'text-muted hover:text-ink'
      }`}
    >
      <Icon size={16} aria-hidden="true" />
      {label}
    </button>
  )

  return (
    <div className="min-h-screen bg-workspace font-sans text-ink">
      <HeaderBar
        crewView={crewView}
        copied={copied}
        theme={theme}
        onQuickPaste={() => setPasteOpen(true)}
        onShare={share}
        onPrint={() => window.print()}
        onToggleTheme={toggleTheme}
      />

      {linkError && (
        <div role="alert" className="no-print border-b border-signal/30 bg-signal-soft">
          <div className="mx-auto flex max-w-[1400px] items-center gap-2 px-3 py-2 text-sm text-ink sm:px-5">
            <AlertTriangle size={16} className="shrink-0 text-signal-text" aria-hidden="true" />
            <p className="flex-1">That share link is broken, so your own sheet is showing instead.</p>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => setLinkError(false)}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg hover:bg-surface/60"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {crewView && (
        <div className="no-print border-b border-line bg-signal-soft">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3 py-2 sm:px-5">
            <p className="text-sm text-ink">You’re viewing a shared call sheet. It’s read-only.</p>
            <button
              type="button"
              onClick={duplicate}
              className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm font-semibold text-signal-text underline-offset-4 hover:underline"
            >
              <Copy size={16} aria-hidden="true" />
              Duplicate &amp; Edit
            </button>
          </div>
        </div>
      )}

      {!crewView && (
        <div className="no-print sticky top-14 z-20 border-b border-line bg-workspace/95 px-3 py-2 backdrop-blur lg:hidden">
          <div role="tablist" aria-label="Sheet mode" className="flex gap-1 rounded-xl bg-surface p-1 shadow-sm">
            {tabBtn('view', 'View Sheet', Eye)}
            {tabBtn('edit', 'Edit Sheet', Pencil)}
          </div>
        </div>
      )}

      <main
        className={
          crewView
            ? 'mx-auto max-w-3xl px-3 py-4 sm:px-5 sm:py-8 print-reset'
            : 'mx-auto max-w-[1400px] lg:grid lg:grid-cols-[42fr_58fr] print-reset'
        }
      >
        {!crewView && (
          <section
            aria-label="Editor"
            className={`no-print ${tab === 'edit' ? 'block' : 'hidden'} lg:block lg:h-[calc(100vh-3.5rem)] lg:sticky lg:top-14 lg:overflow-y-auto lg:border-r lg:border-line`}
          >
            <EditorPanel
              sheet={sheet}
              onChange={setSheet}
              onClear={() => replaceSheet(createBlankSheet(), 'Sheet cleared')}
              onLoadSample={() => replaceSheet(createSampleSheet(), 'Sample shoot loaded')}
            />
          </section>
        )}

        <section
          aria-label="Call sheet preview"
          className={`${crewView || tab === 'view' ? 'block' : 'hidden'} px-3 py-4 print:block sm:px-5 lg:block lg:px-8 lg:py-8 print-reset`}
        >
          <CallSheetView
            sheet={sheet}
            onQuickPaste={crewView ? undefined : () => setPasteOpen(true)}
            onLoadSample={crewView ? undefined : () => replaceSheet(createSampleSheet(), 'Sample shoot loaded')}
          />
        </section>
      </main>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print rise fixed inset-x-3 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl bg-ink py-1.5 pr-1.5 pl-4 text-sm text-on-ink shadow-lg"
        >
          <span>{toast.message}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={toast.undo}
              className="inline-flex h-11 cursor-pointer items-center rounded-lg px-4 font-semibold underline underline-offset-4 hover:bg-on-ink/10"
            >
              Undo
            </button>
          )}
        </div>
      )}

      <QuickPasteModal open={pasteOpen} onClose={closePaste} onImport={importParsed} />
    </div>
  )
}
