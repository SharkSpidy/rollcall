/**
 * Shared class strings. Every component builds from these so the app stays
 * consistent: hairline borders, 6px radius, soft shadows, one amber accent.
 * Colours come from the tokens in index.css, so the dark theme needs no changes here.
 */

export const mono = 'font-mono tabular-nums'

/** Heading style. */
export const heading = 'font-bold tracking-tight'

/** Subtle press feedback. Disabled controls never react. */
export const press =
  'transition-[background-color,border-color,transform] duration-100 motion-reduce:transition-none ' +
  'active:translate-y-px disabled:pointer-events-none disabled:opacity-50'

const buttonBase =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-line px-3 ' +
  'text-sm font-medium shadow-hard-sm cursor-pointer select-none lg:min-h-10'

export const btn = `${buttonBase} ${press} bg-surface text-ink hover:bg-workspace`
/** Primary actions: solid ink. */
export const btnPrimary = `${buttonBase} ${press} border-ink bg-ink text-on-ink hover:opacity-90`
export const btnDark = `${buttonBase} ${press} border-ink bg-ink text-on-ink hover:opacity-90`
/** Destructive actions: soft red tint. */
export const btnDanger = `${buttonBase} ${press} border-red-300 bg-coral text-red-900 hover:bg-red-100`
/** Square icon-only variants. */
export const iconBtn = 'min-w-11 lg:min-w-10 px-0!'

/** Text inputs: 16px on mobile so iOS never zooms, 44px tall touch target. */
export const input =
  'min-h-11 w-full min-w-0 rounded-md border border-line bg-surface px-3 text-base text-ink lg:min-h-10 lg:text-sm ' +
  'placeholder:text-muted/60 outline-none transition-[box-shadow,border-color] duration-100 motion-reduce:transition-none ' +
  'focus:border-ink focus:ring-2 focus:ring-ink/15'

/** Primary surfaces: cards, modals, the sheet. */
export const card = 'rounded-lg border border-line bg-surface shadow-hard'

/** Quiet section header. */
export const sectionBar =
  'flex items-center justify-between gap-2 rounded-t-lg border border-line bg-workspace px-3 py-2 text-xs ' +
  'font-semibold tracking-wider text-muted uppercase'
