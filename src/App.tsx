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
import { HowToUseModal } from './components/HowToUseModal'
import { PrintCallSheet } from './components/PrintCallSheet'
import { btn, btnPrimary, iconBtn } from './components/ui'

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
  const [howToOpen, setHowToOpen] = useState(false)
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
  const closeHowTo = useCallback(() => setHowToOpen(false), [])

  const tabBtn = (id: Tab, label: string, Icon: typeof Eye) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === id}
      onClick={() => setTab(id)}
      className={`${tab === id ? btnPrimary : btn} flex-1`}
    >
      <Icon size={16} aria-hidden="true" />
      {label}
    </button>
  )

  return (
    <>
    {/* Everything interactive is hidden in print. The printout comes from PrintCallSheet below,
        which ignores the filter and the mobile tab. */}
    <div className="min-h-screen font-sans text-ink print:hidden">
      <HeaderBar
        crewView={crewView}
        copied={copied}
        theme={theme}
        onQuickPaste={() => setPasteOpen(true)}
        onHowToUse={() => setHowToOpen(true)}
        onShare={share}
        onPrint={() => window.print()}
        onToggleTheme={toggleTheme}
      />

      {linkError && (
        <div role="alert" className="no-print border-b border-line bg-coral text-ink">
          <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-3 py-2 sm:px-5">
            <AlertTriangle size={18} className="shrink-0" aria-hidden="true" />
            <p className="flex-1 font-mono text-sm font-bold">That share link is broken, so your own sheet is showing instead.</p>
            <button type="button" aria-label="Dismiss" onClick={() => setLinkError(false)} className={`${btn} ${iconBtn}`}>
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {crewView && (
        <div className="no-print border-b border-amber-300 bg-amber-100 text-ink">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-2.5 sm:px-5">
            <p className="font-mono text-sm font-bold">You’re viewing a shared call sheet. It’s read-only.</p>
            <button type="button" onClick={duplicate} className={btn}>
              <Copy size={16} aria-hidden="true" />
              Duplicate &amp; Edit
            </button>
          </div>
        </div>
      )}

      {!crewView && (
        <div className="no-print sticky top-14 z-20 border-b border-line bg-workspace px-3 py-2.5 lg:hidden">
          <div role="tablist" aria-label="Sheet mode" className="flex gap-2">
            {tabBtn('view', 'View Sheet', Eye)}
            {tabBtn('edit', 'Edit Sheet', Pencil)}
          </div>
        </div>
      )}

      <main
        className={
          crewView
            ? 'mx-auto max-w-3xl px-3 py-4 sm:px-5 sm:py-8'
            : 'mx-auto max-w-[1400px] lg:grid lg:grid-cols-[42fr_58fr]'
        }
      >
        {!crewView && (
          <section
            aria-label="Editor"
            className={`no-print ${tab === 'edit' ? 'block' : 'hidden'} lg:block lg:h-[calc(100vh-3.5rem)] lg:sticky lg:top-14 lg:overflow-y-auto lg:border-r-2 lg:border-line`}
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
          className={`${crewView || tab === 'view' ? 'block' : 'hidden'} px-3 py-4 sm:px-5 lg:block lg:px-8 lg:py-8`}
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
          className="no-print rise fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md items-center justify-between gap-3 border border-line rounded-md bg-ink py-2 pr-2 pl-4 font-mono text-sm font-bold text-on-ink shadow-hard"
        >
          <span>{toast.message}</span>
          {toast.undo && (
            <button type="button" onClick={toast.undo} className={btnPrimary}>
              Undo
            </button>
          )}
        </div>
      )}

      <QuickPasteModal open={pasteOpen} onClose={closePaste} onImport={importParsed} />
      <HowToUseModal open={howToOpen} onClose={closeHowTo} />
    </div>
    <PrintCallSheet sheet={sheet} />
    </>
  )
}
