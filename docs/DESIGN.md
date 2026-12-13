# RollCall design notes

Read this before changing colors, borders or spacing.

## Direction

A clean, professional look for a production tool. It is quiet so the call times stand out. An earlier Neo-Brutalist version (thick black borders, hard shadows) was dropped because it read as playful.

## The rules

- Borders: 1px hairline, `--line`. Radius: 6px on controls, 8px on cards and the sheet.
- Shadows: soft and small. Never offset or hard.
- Color: ink-black primary buttons, white surfaces, one amber accent. Mint tints cast rows, a pale red tints warnings.
- Type: Inter for text, JetBrains Mono only for times, scene numbers, dates and small labels. Headings are bold, not uppercase.
- Press: a 1px nudge on click. Reduced-motion users get no transitions.

## Tokens

All tokens live in `src/index.css`; shared class strings in `src/components/ui.ts`.

| Token | Light | Dark |
|---|---|---|
| `workspace` | `#F6F7F9` | `#0F1115` |
| `surface` | `#FFFFFF` | `#181B21` |
| `ink` | `#111827` | `#F3F4F6` |
| `muted` | `#4B5563` | `#A1A7B3` |
| `line` | `#D5D9E0` | `#2E333C` |
| `signal` (amber) | `#FBBF24` | `#FBBF24` |

The call sheet carries `.paper`, which pins the tokens to light values so it stays white in dark mode.

## Mobile

Inputs use 16px text, controls are at least 44px tall, the header is icon-only below `sm`.

## Print

Printing uses `PrintCallSheet`, a component that is `hidden print:block` and renders from the data alone. The screen workspace is `print:hidden`, so filters and tabs never change the printout. It has a 3-cell header with a boxed General Call, a chronological schedule table, a cast call table with `[   ]` check-in boxes and a footer bar. Rows never split across pages and a 4 to 6 scene day fits on one page.

An earlier bug dropped the timeline from the PDF because the `.rise` entrance animation never finished in print. Print now sets `animation: none`.

## Checked

Light and dark desktop screenshots, real Chrome PDFs under each filter, unit and app tests. Not checked: screen reader behavior.
