/**
 * Shared Neo-Brutalist class strings. Every component builds from these so the
 * whole app stays consistent: 2px borders, square corners, hard offset shadows.
 * Colours come from the tokens in index.css, so the dark theme needs no changes here.
 */

export const mono = 'font-mono tabular-nums'

/** Heavy uppercase heading style. */
export const heading = 'font-black uppercase tracking-tight [word-spacing:0.14em]'

/**
 * Tactile press: lifts slightly on hover, then physically compresses on click.
 * Disabled controls get no pointer events, so they never move.
 */
export const press =
  'transition-[transform,box-shadow] duration-100 motion-reduce:transition-none ' +
  'hover:-translate-x-px hover:-translate-y-px hover:shadow-hard ' +
  'active:translate-x-[2px] active:translate-y-[2px] active:shadow-none ' +
  'disabled:pointer-events-none disabled:opacity-50'

const buttonBase =
  'inline-flex min-h-11 items-center justify-center gap-2 border-2 border-line px-3 ' +
  'font-mono text-sm font-bold tracking-wide uppercase shadow-hard-sm cursor-pointer select-none lg:min-h-10'

export const btn = `${buttonBase} ${press} bg-surface text-ink`
/** Primary actions: signal yellow with black text. */
export const btnPrimary = `${buttonBase} ${press} bg-signal text-black`
export const btnDark = `${buttonBase} ${press} bg-ink text-on-ink`
/** Destructive actions: soft coral with black text. */
export const btnDanger = `${buttonBase} ${press} bg-coral text-black`
/** Square icon-only variants. */
export const iconBtn = 'min-w-11 lg:min-w-10 px-0!'

/** Text inputs: 16px on mobile so iOS never zooms, 44px tall touch target. */
export const input =
  'min-h-11 w-full min-w-0 border-2 border-line bg-surface px-3 text-base text-ink lg:min-h-10 lg:text-sm ' +
  'placeholder:text-muted/60 outline-none transition-[box-shadow,transform] duration-100 motion-reduce:transition-none ' +
  'focus:-translate-x-px focus:-translate-y-px focus:shadow-hard-sm'

/** Primary surfaces: cards, modals, the sheet. */
export const card = 'border-2 border-line bg-surface shadow-hard'

/** Black section header bar with white (or inverted, in dark) text. */
export const sectionBar =
  'flex items-center justify-between gap-2 border-2 border-line bg-ink px-3 py-1.5 font-mono text-xs ' +
  'font-bold tracking-widest text-on-ink uppercase'
