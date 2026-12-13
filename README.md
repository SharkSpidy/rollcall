# RollCall

RollCall builds film call sheets in the browser. Fill in the shoot day, add scenes and cast, then share the sheet as a link or print it to PDF. There is no sign-in, no server and no API key.

## Run it

```bash
npm install
npm run dev       # http://localhost:5173
npm run test      # Vitest: utils plus app-level tests
npm run build     # type-check, then production build into dist/
npm run preview   # serve the production build locally
```

You need Node 20 or newer.

## What it does

The editor takes a production title (blank shows "Untitled Shoot"), a date, a location and a general call time. The sheet shows the general call in large numerals, the formatted date, and an Open in Maps link for the location.

Scenes and cast are added, edited and deleted inline. Press Enter in the add row to add the entry.

The timeline sorts General Call, cast calls and scenes by time. When two items share a time, the general call comes first, then cast, then scenes. Filter pills switch between All, Scenes and Cast, and a cast summary sits at the bottom. On the shoot day itself, the sheet shows a TODAY tag, dims what has already passed and marks the next item "Next up".

Edits save to `localStorage` under `rollcall:sheet:v1`. First-time visitors get a sample shoot, "NIGHT SHIFT — Day 1", with four scenes and three cast members. Clear Sheet asks for a second click, and every clear, sample load and Quick Paste import shows an Undo button for a few seconds.

Share Link copies a URL with the sheet compressed into the hash (`#sheet=…`). Anyone who opens it sees a read-only crew view and their own saved sheet is left alone. Duplicate & Edit copies the shared sheet into their editor, and asks first if they already have one saved.

Print / Save PDF calls `window.print()`. The printout is a separate `PrintCallSheet` component built straight from the saved data, so it ignores the All / Scenes / Cast filter and the mobile View / Edit tab. It always has the header with General Call, the full chronological schedule and the cast call table with a check-in box. The screen workspace is `print:hidden`. A 4 to 6 scene day fits on one page, and the footer reads GENERATED WITH ROLLCALL.

The look is Neo-Brutalist: square corners, 2px black borders, hard offset shadows and a faint 24px grid behind everything. Buttons lift on hover and press down on click. Signal yellow marks primary actions and the general call, mint marks cast, and black marks scene numbers and section headers.

There is a light and a dark theme. The toggle remembers your choice, and the first visit follows your system setting. The call sheet stays white with black borders in both themes because it is meant to look like paper.

## Quick Paste

Paste a messy list, check the preview, then click Add to Sheet. The parser runs locally and never calls an API.

```
07:30 Sc 12 - EXT. ROOFTOP - Chase begins
2pm Scene 14: INT. STAIRWELL
#15 INT. BASEMENT 16:00
6:45am Sarah Chen as Dr. Park
Cast: Marcus Bell / Officer Dunn 14:00
- 7pm Lina Ortiz (Mother)
```

It reads `7:30am`, `2pm`, `6:45 a.m.`, `07:30` and `14:00`. Scenes start with `Sc`, `Scene` or `#`, or are a bare `INT.` or `EXT.` slugline. Cast lines use `as`, `/`, `Cast:` or `Actor (Character)`. A `SCENES` or `CAST` header line sets the context for ambiguous lines below it. Lines it can't read are listed in the preview instead of being guessed at.

## Code layout

```
src/
  types/callSheet.ts          CallSheet, Scene, CastMember, TimelineItem
  utils/timeline.ts           time formatting, buildTimeline() sort, next-up helpers, maps URL
  utils/shareLink.ts          lz-string hash encode/decode and sanitizeSheet()
  utils/parseScheduleText.ts  plain text to scenes and cast
  data/sampleSheet.ts         sample and blank sheets
  components/
    ui.ts                     shared Neo-Brutalist class strings (buttons, inputs, cards, press state)
    HeaderBar.tsx             wordmark, Quick Paste, Share, theme, Print
    PrintCallSheet.tsx        the print-only call sheet (always the full day)
    EditorPanel.tsx           shoot day, scenes, cast, clear and sample
    CallSheetView.tsx         the paper sheet
    QuickPasteModal.tsx       paste, preview, import
  App.tsx                     state, persistence, share boot, theme, undo toast, layout
  index.css                   design tokens, grid background and the print stylesheet
docs/DESIGN.md                design decisions and what they came from
```

The whole sheet is one `CallSheet` object, and everything on screen is derived from it by pure functions. That keeps the utilities easy to test.

Anything that comes from outside goes through `sanitizeSheet()`: share-link payloads and `localStorage`. Wrong types become empty strings, invalid times become blank, arrays are capped, and a payload that can't be decoded returns `null` instead of throwing. A broken link shows a dismissible warning and falls back to your own sheet. Items without a valid time sort last and show TBD.

On desktop (`lg` and up) the editor takes 42% of the width and the preview 58%. Below that, a View Sheet and Edit Sheet tab bar switches between them, and shared links open on View Sheet. Controls are at least 44px tall on mobile, and inputs use 16px text there so iOS doesn't zoom on focus.

## Tests

`src/utils/__tests__/` covers sorting and tie-breaking (including `00:30` against `23:45`), share-link round trips and malformed hashes, the shoot-day helpers, and the parser on mixed 12-hour and 24-hour lines. `src/App.test.tsx` covers the sample load, filters, Enter to add, confirm and undo on clear, Quick Paste, crew view, the share button, the theme toggle and the "Next up" marker.

## Skills in this project

Four agent skills are installed in `.claude/skills/` and recorded in `skills-lock.json`:

- humanizer, used to edit this README and the interface copy
- ui-ux-pro-max, used to choose the style and review accessibility and touch rules
- ui-styling and design-system, used for the Tailwind token structure and dark mode

They were added with `npx skills add`. Run `npx skills install` to restore them from the lock file. `docs/DESIGN.md` lists which decisions each one drove.

## Deploy to Vercel

RollCall is a static Vite app, so Vercel needs no configuration.

From the dashboard, push the repo to GitHub, choose Add New → Project, and import it. Vercel detects Vite and runs `npm run build`, with `dist` as the output folder.

From the CLI:

```bash
npm i -g vercel
vercel          # preview deployment
vercel --prod   # production
```

Share links live entirely in the URL hash, so no rewrites or server routes are needed.
