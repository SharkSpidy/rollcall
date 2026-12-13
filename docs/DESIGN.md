# RollCall design notes

This file records the design system and why it looks the way it does. Read it before changing colors, borders or spacing.

## Direction

Neo-Brutalism for a film production tool. Everything is square, outlined in black and lifted off the page with a hard offset shadow, like a clapperboard or a printed slate. The page behind it is raw paper with a faint grid.

An earlier version used a Swiss editorial style picked with the ui-ux-pro-max skill. The Neo-Brutalist direction replaced it at the owner's request. The skill's accessibility and touch rules still apply and are listed below.

## The rules

- Borders: 2px solid, always. Border radius: 0, everywhere.
- Shadows: `4px 4px 0` on cards, modals and the call sheet. `3px 3px 0` on buttons. Never blurred.
- Color: flat fills only. No gradients between colors. The only repeating pattern is the yellow and black slate stripe at the top of the sheet.
- Press: buttons and filter controls lift 1px on hover, then move 2px down and right and lose their shadow on click. Disabled controls do not move. Reduced-motion users get no transition.
- Type: headings are `font-black uppercase tracking-tight`. Timestamps, scene numbers, shoot dates, labels and button text are monospace with tabular numerals.

## Tokens

All tokens live in `src/index.css`. Shared class strings built from them live in `src/components/ui.ts`.

| Token | Light | Dark | Use |
|---|---|---|---|
| `workspace` | `#F4F2EA` | `#121212` | page, with a 24px grid line pattern |
| `surface` | `#FFFFFF` | `#1D1D1D` | inputs, header, modal |
| `ink` / `on-ink` | `#000000` / `#FFFFFF` | `#F4F2EA` / `#000000` | text, borders, black bars |
| `muted` | `#27272A` | `#C9C9CF` | secondary ink |
| `line` | `#000000` | `#F4F2EA` | border color |
| `shadow` | `#000000` | `#F4F2EA` | hard shadow color |
| `signal` | `#FFE600` | `#FFE600` | primary buttons, active filter, general call block |
| `mint` | `#B8F2E6` | `#B8F2E6` | cast rows and cast table header |
| `coral` | `#FFD6D6` | `#FFD6D6` | warnings, destructive buttons, unreadable lines |

Yellow, mint and coral are always fills with black text, which is above 15:1 contrast. They are never used as text on a light background.

## The paper

The call sheet carries a `.paper` class that pins the semantic tokens to their light values. Inside it the same classes give black borders, black shadows and black text in both themes. The sheet's own outer shadow follows the theme, so it is cream on the dark workspace and black on the light one.

## Surfaces

- Section headers in the editor are black bars with white text. In dark mode they invert to cream with black text.
- Scene numbers (`SC 4A`) are black badges. Scenes are white cards, so they stay distinct from the mint cast rows at 5:30 AM.
- The general call milestone row is black with the time in yellow.
- Empty states use a dashed border, a yellow icon block and two buttons.
- The toast is a black bar with a yellow Undo button.

## Mobile

- Inputs use 16px text so iOS does not zoom on focus.
- Every button, link and input is at least 44px tall on mobile.
- The header is icon-only below `sm` so it fits a 375px screen with its shadows.
- `overflow-x: clip` on the body is a safety net. The shadows themselves fit inside the page padding.

## Print

Printing uses `PrintCallSheet`, a component that is `hidden print:block` and renders from the data alone. The screen workspace is `print:hidden`, so filters and tabs can never change the printout.

- Top box: three cells on a 2px grid. Title, CALL SHEET badge and logo on the left, a boxed 40px mono GENERAL CALL in the middle, date, location and counts on the right.
- Section 1, shooting schedule: black bar, columns TIME, TYPE / SC #, DESCRIPTION / NOTES. Every row is `break-inside: avoid`.
- Section 2, cast call times: black bar, columns CALL TIME, ACTOR, CHARACTER, STATUS / CHECK-IN with an empty `[   ]` box.
- Footer bar: GENERATED WITH ROLLCALL, shoot date, note. `@page` margin is 12mm. Shadows are stripped and colors are forced with `print-color-adjust: exact`.

An earlier bug dropped the whole timeline from the PDF. The `.rise` entrance animation starts at opacity 0 and never finished in print. Print now sets `animation: none` on everything.

## Checked and not checked

Checked in headless Chrome: real PDFs under the All, Scenes and Cast filters, each one page with the full sheet; light and dark desktop screenshots, the mobile editor and the mobile crew view in a true 375px frame. In that frame no element extends past the viewport and no button, link or input is shorter than 44px. The sheet's dark-mode shadow color was confirmed from pixels. The unit and app tests pass.

Checked: real headless Chrome PDFs under All, Scenes and Cast filters, each one page with the full content.

Not checked: hover and press states by eye, and screen reader behavior.
