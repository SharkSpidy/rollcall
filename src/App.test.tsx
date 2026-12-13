import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App, { STORAGE_KEY } from './App'
import { createSampleSheet } from './data/sampleSheet'
import { encodeSheetHash } from './utils/shareLink'

beforeEach(() => {
  localStorage.clear()
  window.history.replaceState(null, '', '/')
})
afterEach(() => cleanup())

const preview = () => screen.getByRole('region', { name: /call sheet preview/i })

describe('App', () => {
  it('opens a first-time visitor on the sample shoot and saves it locally', () => {
    render(<App />)
    expect(within(preview()).getByRole('heading', { level: 1 })).toHaveTextContent('NIGHT SHIFT — Day 1')
    expect(within(preview()).getAllByText('GENERAL CALL').length).toBeGreaterThan(0)
    expect(localStorage.getItem(STORAGE_KEY)).toContain('NIGHT SHIFT')
  })

  it('links the location to Google Maps', () => {
    render(<App />)
    const link = within(preview()).getByRole('link', { name: /open in maps/i })
    expect(link).toHaveAttribute('href', expect.stringContaining('https://www.google.com/maps/search/?api=1&query='))
  })

  it('filters the timeline with the segmented pills', async () => {
    const user = userEvent.setup()
    render(<App />)
    const p = within(preview())
    await user.click(p.getByRole('button', { name: /^Scenes/ }))
    const [list] = p.getAllByRole('list', { name: /timeline/i })
    expect(within(list).queryByText('GENERAL CALL')).toBeNull()
    expect(within(list).getAllByText(/^SC /)).toHaveLength(4)
    expect(within(list).queryByText('Priya Nair')).toBeNull()
  })

  it('adds a scene with Enter and shows it chronologically', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByLabelText('New scene number'), '9z')
    await user.type(screen.getByLabelText('New scene description'), 'INT. VAULT - Heist{Enter}')
    expect(within(preview()).getByText('SC 9Z')).toBeInTheDocument()
    expect(screen.getByLabelText('New scene number')).toHaveValue('')
  })

  it('requires confirmation before clearing the sheet', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /clear sheet/i }))
    expect(within(preview()).getByRole('heading', { level: 1 })).toHaveTextContent('NIGHT SHIFT')
    await user.click(screen.getByRole('button', { name: /yes, clear everything/i }))
    expect(within(preview()).getByRole('heading', { level: 1 })).toHaveTextContent('Untitled Shoot')
  })

  it('imports parsed text through Quick Paste after previewing it', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /quick paste/i }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: /insert example/i }))
    expect(within(dialog).getByLabelText('Detected scenes').children.length).toBe(3)
    await user.click(within(dialog).getByRole('button', { name: /add to sheet/i }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(within(preview()).getByText('SC 12')).toBeInTheDocument()
    expect(within(preview()).getAllByText('Sarah Chen').length).toBeGreaterThan(0)
  })

  it('opens the How to Use guide and closes it with Escape', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /how to use/i }))
    const dialog = screen.getByRole('dialog', { name: /how to use rollcall/i })
    expect(within(dialog).getByText('Set Your Shoot Day')).toBeInTheDocument()
    expect(within(dialog).getByText(/everything saves automatically/i)).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('button', { name: /how to use/i })).toHaveFocus()
  })

  it('closes the How to Use guide on a backdrop click', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    await user.click(screen.getByRole('button', { name: /how to use/i }))
    const backdrop = container.querySelector('div.absolute.inset-0') as HTMLElement
    await user.click(backdrop)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('shows a shared link as a read-only crew view without overwriting local data', () => {
    const own = createSampleSheet()
    own.title = 'MY OWN SHOOT'
    localStorage.setItem(STORAGE_KEY, JSON.stringify(own))

    const shared = createSampleSheet()
    shared.title = 'SHARED SHOOT'
    window.history.replaceState(null, '', `/${encodeSheetHash(shared)}`)

    render(<App />)
    expect(within(preview()).getByRole('heading', { level: 1 })).toHaveTextContent('SHARED SHOOT')
    expect(screen.queryByRole('region', { name: /editor/i })).toBeNull()
    expect(screen.getByRole('button', { name: /duplicate & edit/i })).toBeInTheDocument()
    expect(localStorage.getItem(STORAGE_KEY)).toContain('MY OWN SHOOT')
  })

  it('falls back to the local sheet and warns when the share link is broken', () => {
    window.history.replaceState(null, '', '/#sheet=%%garbage%%')
    render(<App />)
    expect(screen.getByRole('alert')).toHaveTextContent(/share link is broken/i)
    expect(within(preview()).getByRole('heading', { level: 1 })).toHaveTextContent('NIGHT SHIFT')
  })

  it('copies a share link and shows "Copied!"', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    render(<App />)
    await user.click(screen.getByRole('button', { name: /share link/i }))
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('#sheet='))
    expect(screen.getByText('Copied!')).toBeInTheDocument()
  })

  it('offers Undo after clearing, and restores the sheet', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /clear sheet/i }))
    await user.click(screen.getByRole('button', { name: /yes, clear everything/i }))
    expect(screen.getByRole('status')).toHaveTextContent('Sheet cleared')
    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(within(preview()).getByRole('heading', { level: 1 })).toHaveTextContent('NIGHT SHIFT')
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('shows a helpful empty state with actions on a blank sheet', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /clear sheet/i }))
    await user.click(screen.getByRole('button', { name: /yes, clear everything/i }))
    const p = within(preview())
    expect(p.getByText('No scenes or cast yet')).toBeInTheDocument()
    await user.click(p.getByRole('button', { name: /load the sample shoot/i }))
    expect(p.getByRole('heading', { level: 1 })).toHaveTextContent('NIGHT SHIFT')
  })

  it('toggles and remembers the theme', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /switch to light theme/i }))
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(localStorage.getItem('rollcall:theme')).toBe('light')
    await user.click(screen.getByRole('button', { name: /switch to dark theme/i }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('rollcall:theme')).toBe('dark')
  })

  it('defaults to dark and preserves a saved light theme', () => {
    const { unmount } = render(<App />)
    expect(document.documentElement.dataset.theme).toBe('dark')

    unmount()
    localStorage.setItem('rollcall:theme', 'light')
    render(<App />)
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('marks what is next on the shoot day itself', () => {
    const today = createSampleSheet()
    const d = new Date()
    const pad = (n: number) => String(n).padStart(2, '0')
    today.date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
    // Everything is later than any time of day except 23:59, so the first item is "next".
    today.generalCall = '23:58'
    today.scenes = []
    today.cast = []
    localStorage.setItem(STORAGE_KEY, JSON.stringify(today))
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0))
    try {
      render(<App />)
      expect(within(preview()).getByText('Next up')).toBeInTheDocument()
      expect(within(preview()).getByText('TODAY')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  describe('print sheet', () => {
    const expectFullSheet = () => {
      const ps = within(screen.getByTestId('print-sheet'))
      expect(ps.getByText('SHOOTING SCHEDULE — CHRONOLOGICAL')).toBeInTheDocument()
      expect(ps.getByText('CAST CALL TIMES')).toBeInTheDocument()
      expect(ps.getAllByText('GENERAL CALL').length).toBeGreaterThan(0)
      for (const tag of ['SC 1A', 'SC 2', 'SC 4A', 'SC 7']) expect(ps.getByText(tag)).toBeInTheDocument()
      for (const actor of ['Priya Nair']) expect(ps.getAllByText(actor).length).toBeGreaterThan(0)
      expect(ps.getAllByText(/^\[\s+\]$/)).toHaveLength(3)
      expect(ps.getByText(/generated with rollcall/i)).toBeInTheDocument()
    }

    it('is always mounted for print and hidden on screen', () => {
      render(<App />)
      const root = screen.getByTestId('print-sheet')
      expect(root).toHaveClass('hidden', 'print:block')
      expect(screen.getByRole('region', { name: /call sheet preview/i }).closest('.print\\:hidden')).not.toBeNull()
      expectFullSheet()
    })

    it.each([/^Scenes/, /^Cast/])('still holds the full day when the %s filter is active', async (name) => {
      const user = userEvent.setup()
      render(<App />)
      await user.click(within(preview()).getByRole('button', { name }))
      expectFullSheet()
    })

    it('still holds the full day on the mobile Edit tab', async () => {
      const user = userEvent.setup()
      render(<App />)
      await user.click(screen.getByRole('tab', { name: /edit/i }))
      expectFullSheet()
    })
  })
})
