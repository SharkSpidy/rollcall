# RollCall design notes

This file records the design decisions and where each one came from. Read it before changing colors, type or layout.

## Direction

Swiss editorial print on a film-slate base, in the Pauly Jr. Pictures colors. The editor is a quiet workspace, and the call sheet is a white paper card with a yellow and black clapperboard bar along the top. Yellow marks calls and times, always as a fill with black text. Black marks scene numbers and the general call milestone. The logo is saved in `public/brand/`, and the favicon files are cut from it.

ui-ux-pro-max returned "Minimalism & Swiss Style" for this brief, and its Productivity Tool entry lists it as a secondary style. Both fit, so the project uses it. The skill's whole-product design-system search returned a landing-page pattern and a teal palette, which don't suit a working tool, so none of that output was used or saved. Its typography search returned only all-monospace pairings, so Inter plus JetBrains Mono for numerals stays as the brief specified.

## Tokens

The structure follows the design-system skill: raw values, then semantic names that components use. All of it lives in `src/index.css`.

| Token | Light | Dark | Use |
|---|---|---|---|
| `workspace` | `#F5F4F0` | `#0C0C0E` | page background |
| `surface` | `#FFFFFF` | `#17171A` | inputs, header, modal |
| `ink` / `on-ink` | `#111111` / `#FFFFFF` | `#F4F4F5` / `#111111` | text and filled buttons |
| `muted` | `#52525B` | `#A1A1AA` | secondary text |
| `line` | `#E4E4E7` | `#2B2B31` | borders |
| `signal` | `#FFD50D` | `#FFD50D` | logo yellow: fills such as the general call block and Print button |
| `signal-text` | `#111111` | `#FFD50D` | small accent text and icons |
| `signal-soft` | `#FFF4B3` | `#3A3300` | pale yellow backgrounds |
| `focus` | `#111111` | `#FFD50D` | focus ring |

The call sheet uses a separate `paper-*` set that never changes with the theme, so it prints and screenshots the same in light and dark.

## Decisions from the UX rules

- Contrast. Yellow `#FFD50D` on white is about 1.3:1, so it is never used as text or a thin line on a light background. It appears as a fill with black text, which is above 14:1. On the dark theme, yellow text on `#17171A` is also high contrast. The focus ring is black on light and yellow on dark.
- Touch. Every control is at least 44px tall on mobile, with 8px or more between neighbors. The header is icon-only below `sm` so it fits a 375px screen.
- Forms. Inputs use 16px text on mobile so iOS Safari doesn't zoom on focus. Every input has a label or an `aria-label`. Add rows submit on Enter through a real `<form>`.
- Feedback. Clear Sheet, Load Sample and Quick Paste imports show an Undo toast. Two-step confirmation guards Clear Sheet and Load Sample.
- Motion. Timeline items rise in over 220ms with a short stagger. Under `prefers-reduced-motion` the animation is not applied at all. Theme and hover changes use 200ms transitions.
- Text size. Labels are 12px or larger, except the 11px uppercase micro-labels.
- Focus. A global `:focus-visible` ring (black on light, yellow on dark). Nothing removes outlines.

## Print

`@media print` hides all editor chrome, switches the sheet to black and white through the `ink-fill`, `signal-fill` and `signal-ink` helper classes, sets `break-inside: avoid` on timeline cards and the cast table, and prints the full day even when a filter is active on screen.

## Checked and not checked

Checked: light and dark desktop layouts and the mobile editor, by screenshot in headless Chrome. The favicon files exist in the build, but I did not look at them in a browser tab. The unit and app tests pass.

Not checked: print preview in a real browser, the mobile View Sheet tab by eye, and screen reader behavior.
