# RollCall

A tiny, zero-login film call sheet app built to be readable on a phone at 5:30 AM.

**[Live Demo](https://rollcall-brown.vercel.app/)** · **[Screenshots](#screenshots)**

---

## Screenshots

| | |
| :---: | :---: |
| ![RollCall Screenshot 1](public/screenshots/s1.png) | ![RollCall Screenshot 2](public/screenshots/s2.png) |
| ![RollCall Screenshot 3](public/screenshots/s3.png) | ![RollCall Screenshot 4](public/screenshots/s4.png) |

### Print / PDF Call Sheet Output

![RollCall Printed Call Sheet Output](public/screenshots/output.png)

---

## For Crew & Filmmakers — How to Use RollCall

No sign-up. Open the page and start.

### 1. Set your shoot day

Type the production title, the date, the location and the general call time.

The location turns into a Google Maps link, so anyone can tap it and drive there.

### 2. Add scenes and cast

Use the add rows to enter a scene number, time and description. Add cast with their name, character and call time.

Have a schedule already? Open **Quick Paste** and paste plain text:

```
07:30 Sc 12 - EXT. ROOFTOP - Chase begins
6:45am Sarah Chen as Dr. Park
2pm Scene 14: INT. STAIRWELL
```

Quick Paste reads 12-hour and 24-hour times, sorts everything by time, and shows a preview before it adds anything.

### 3. Share to crew phones

Tap **Share Link**. The whole sheet is inside the link, so you can send it over WhatsApp, SMS or email.

Crew open it and get a clean, read-only phone view. They do not sign in, and they cannot break your sheet. Their own sheet stays untouched.

### 4. Print or save a PDF

Tap **Print / Save PDF** to get a paper call sheet with the general call, the full schedule and cast call times with tick boxes.

The printout always shows the whole day, even if a filter is on screen. Choose "Save as PDF" in the print window to keep a copy.

### Your data

Everything stays in your browser. There are no accounts and no servers. Your sheet saves on your own device, and a shared link carries a copy of the sheet, nothing else.

---

## Key Features

- **Phone-first Crew View:** big type, hard black edges and high contrast. Readable in sunlight, at 5:30 AM.
- **Chronological auto-sort:** general call, cast and scenes line up by time. Ties keep a fixed order, so the sheet never jumps around.
- **No-login sharing:** the full sheet travels inside the URL hash. Nothing is uploaded.
- **Quick Paste parser:** turn a messy text schedule into scenes and cast in one step. Lines it cannot read are listed, not guessed.
- **IRL print template:** a black-and-white call sheet made for paper and pens. Tick boxes included.

---

## For Developers & Reviewers

### Tech stack

| Layer    | Choice                               |
| -------- | ------------------------------------ |
| UI       | React 19                             |
| Language | TypeScript                           |
| Build    | Vite 8                               |
| Styles   | Tailwind CSS 4                       |
| Icons    | lucide-react                         |
| Sharing  | lz-string (LZ-based URL compression) |
| Tests    | Vitest + Testing Library             |

### Run it locally

```bash
npm install
npm run dev     # http://localhost:5173
npm run test    # Vitest
npm run build   # type-check, then build to dist/
```

Node 20 or newer.

### Project map

```
src/
  components/     HeaderBar, EditorPanel, CallSheetView, QuickPasteModal,
                  HowToUseModal, PrintCallSheet, shared ui.ts class strings
  utils/          timeline (sort, times, maps URL), shareLink (encode/decode,
                  sanitize), parseScheduleText (Quick Paste)
  utils/__tests__ pure-function tests
  data/           sample and blank sheets
  types/          CallSheet, Scene, CastMember, TimelineItem
  App.tsx         state, localStorage, share boot, theme, undo toast
  App.test.tsx    app-level tests
docs/DESIGN.md    design decisions
```

Everything on screen comes from one `CallSheet` object through pure functions. That keeps the logic small and testable.

### Architecture & scope notes

**Why URL-hash compression, not a backend.**
A call sheet is small, and a link needs to open in one tap on any phone, with no account. Compressing the sheet into `#sheet=…` gives that for free: no database, no server cost, no privacy policy, no downtime. The trade-off is a long URL and no live editing between people. For a one-day shoot, that trade is right.

**What was cut on purpose.**
No accounts, no cloud sync, no team roles, no notifications, no version history. Each one adds a backend and a reason for a user to stop.

**Logical next steps.**
Short share codes with an optional tiny KV store. Printable sides per scene. Import from a CSV or a scheduling app. Read-only links that expire.

**Safety.** Every outside input goes through `sanitizeSheet()`: share payloads and `localStorage`. Bad types become empty strings, bad times become blank, arrays are capped, and a broken link shows a warning instead of crashing.

### Deploy to Vercel

1. Push the repo to GitHub.
2. In Vercel, choose **Add New → Project** and import the repo. Vercel detects Vite and sets `npm run build` with `dist` as the output.
3. Click **Deploy**. Share links work as they are, because they live in the URL hash and need no server routes.

CLI option: `npx vercel --prod`.