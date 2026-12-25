# Flourish | From a name to a keepsake

Independent product review · 25 December 2026 · baseline `ad6dbe62e4118dcb807f8b5f2d0bb70dde057a50` (origin/main at checkout)

**Give the finished card first billing.** A two-line “For Alice” surrounded by the existing Vine border already feels like a personal gift. The biggest risks are getting a name wrong, losing the words while looking for a design, and having no clean file to send. Fix those before adding more hands. Keep the bench intact for people who want to study a nib or shape a letter.

| Today, fresh phone viewport | Proposed first view | Watch by choice |
|---|---|---|
| ![Opening pangram and bench](start390.png) | ![Card with words, three designs and save](gift390.png) | ![Nib writing with simulation enabled](watch.png) |

## Try the isolated experiment

Run `npm start` from the checkout root. Visit [the bench](http://127.0.0.1:8000/) and [the prototype](http://127.0.0.1:8000/review/product/index.html). Include index.html because tools/serve.js only resolves the root automatically. The branch adds files in this folder only.

1. Replace Alice with June. Try **A pair of koi**. The fish bracket the name and the script changes with the design. [Desktop example](koi1366.png).
2. Try **Surprise me**, then **Undo design**. Vary placement to explore one family. Only the design travels back in time. Try “Happy 30th, Zoë!” and compare [today](name390.png) with [the guard](guard390.png).
3. Enter “With love”, choose Harvest and vary once. [Open the actual PNG](card1366.png). Print uses the same canvas. Watch starts real pen movements with ink simulation where available. Return to a flat proof to skip the wait. The separate bench link opens its own state.

## Observations ranked by consequence

**P0 · The proof can change a person's name.** In both viewports I typed “Happy 30th, Zoë!” and got “Happy th Zo” on paper and in local storage. The field still showed the original alongside a general hint. The clue disappears from the field on a later unfocused sync. `src/state.js:527–534` strips characters, `src/app.js:277–287` saves the cleaned string after 500 ms and ignores empty results, and `src/app.js:230` writes state back. Empty input can therefore leave old work on paper. The slash convention is invisible during ordinary valid typing. Apostrophes work despite the hint.

*Ship first.* Separate raw input and committed proof. Support Enter, explain the repertoire, flag the actual missing characters inline, and block stale saves including during debounce. Preserve the raw text for correction. Prioritize accented names and digits by collecting opt-in requests, never the messages themselves. The demo intentionally rejects unavailable glyphs. Its blank invalid preview prevents accidental use but can be jarring. Test retaining a dimmed last proof clearly marked “Previous wording” with saving disabled.

**P0 · No delivery action.** The only copy action serializes settings (`index.html:45`, `src/app.js:448–458`). The sheet takes its aspect from the browser, rebuilds when it changes and sizes pixels for the display (`src/app.js:82–96,504–511`, `src/sheet.js:274–290`). A screenshot depends on the phone, scroll and camera. The [desktop vine](vine1366.png) is almost square in a wide strip of unused paper. The [phone version](vine390.png) uses that space better.

*Ship with proofing.* Pick a physical frame before composition, show the entire sheet, and save the same settled frame. Keep camera, speed chart, pen, experiment labels and controls outside the file. Lead with PNG and browser print. Offer native file sharing only after capability detection and keep download available after cancellation. For a simulated still, advance to the dry endpoint and wait for the renderer to catch up (`src/app.js:104–130`, `src/sheet.js:404`). Show preparation progress and cancel. Do not silently replace simulated ink with flat ink.

**P1 · Choosing a look can erase the message.** After typing custom words I selected From the words and got “Happy / Birthday”. Every deal resets active settings and replaces shared text (`src/app.js:258–267`). A/B copies settings only (`src/app.js:440–443`). A card ceases to be selected after personalization because recognition requires exact text (`src/state.js:508–509`). The bench test deliberately expects preset resets (`test/browser/page.test.js:162–182`). Preserve that useful specimen behavior under **Load example**. Introduce **Apply design** separately and store the starting design ID plus overrides. Distinguish a personalized design from a stock sample.

**P1 · Discovery favors the experiment.** Default text is the fox, with Follow on narrow screens (`src/state.js:536–545`). [Desktop opening](start1366.png) leaves 186 px below a sticky stage. [Phone at normal motion](christmas.png) shows the start of a stroke, without a whole-card reference. Cards lead with Christmas and book titles. Five arranged examples follow, then drawings, words and hands before the text field (`index.html:18–28`, `src/state.js:495–504`). In the reduced-motion fallback run I measured the following in CSS pixels. Fonts were blocked, so offsets are illustrative.

| Viewport | Sticky stage height | Message field top | Document height |
|---|---:|---:|---:|
| 1366 × 768 | 582 | 1176 | 2724 |
| 390 × 844 | 362 | 1662 | 4884 |

The initial DOM contained 139 main buttons and 32 main range inputs including hidden ones. The phone width test (`test/browser/page.test.js:197–200`) checks overflow only. Add a reachability test for the message and save action with a short landscape viewport, software keyboard and 200% zoom. The sticky stage has width-based minimum heights (`style.css:89–108`). Collapse the trace in gift mode. Preserve reduced-motion handling (`src/app.js:41,177–182`), named buttons and the scrubber in craft mode. Give the canvas the actual message as its accessible name instead of a generic broad-nib description (`index.html:11–12`). Announce a changed design and a ready file once.

**P1 · Two useful kinds of chance need different promises.** Surprise chooses another plan/theme combination plus density and seed. Try another increments the seed and shows a finished result (`src/app.js:409–427`). Four themes and five concrete plans already yield 20 combinations (`src/compose.js:12–25`). In my desktop run Vine border/Garden 4 became Sprout/Water 58 then 59. On mobile it became Crest/Garden 6 then 7. Text survived both operations. A specimen is a special case that becomes Grace. Plans and themes are hidden until composed mode (`src/app.js:220`).

Keep **Vary placement** local and make **Surprise me** reversible. Show the current family and seed beside the proof. For gift mode begin with editorially chosen combinations, a short no-repeat history and one pinned favorite. Preserve the full matrix in craft. The prototype samples three complete recipes, so it can also change the hand. Test whether people want a hand lock before adding one.

## Product choices and release gates

I compared three paths. Moving the field above Cards is cheap and leaves the reset and delivery problems intact. A gallery-first picker would explain names visually but postpones personalization and risks many simultaneous WebGL contexts. The working experiment uses one live proof and three recipes. It costs an additional view and hides the breadth of the library. Next test small cached thumbnails rendered from the same short phrase, then load only the chosen design live.

The first 630 × 450 render doubled to 1260 × 900 looked soft and the outer koi nearly touched the edge. I changed the source to 1120 × 800 at device scale 1, added a warm inset of 70 × 50 pixels per side, and kept the same outer file dimensions. This gives a consistent 7 × 5 frame at 180 pixels/inch. The inset is a visual choice, not a printer bleed specification.

| Order | Deliverable | Proposed acceptance test |
|---|---|---|
| 1 | Trustworthy message + clean output | Empty, pasted, over-limit, curly apostrophe, accented name, emoji and rapid edit/save cases never export stale or silently shortened text. Same recipe and message keep the same layout on phone and desktop. Inspect 2100 × 1500 at 300 ppi on real 7 × 5 stock before advertising print quality. |
| 2 | Quick gift path | At least 4 of 5 first-time users on each form factor independently make and download a correctly named card in 60 seconds. Start on a finished example. No mandatory playback. Test keyboard-only and screen reader completion too. |
| 3 | Reversible exploration + craft handoff | Ten variations, undo and return from craft preserve message, seed, hand, ink, paper and frame. Confirm an edited A/B pair survives entering gift mode. Test the 20 pairs against short, long and multiline words for clipping and readable scale. |
| 4 | Sharing and motion | Confirm file attachment on iOS and Android, cancellation recovery and offline download. Consider a replay file only after static completion succeeds. Verify it depicts the simulated nib and drying. |

For a craft user, start from the same saved piece, open ink and paper, compare A/B, follow the nib, then return to Whole for output. Keep the blind speed test and letter sliders in the bench. Defer accounts, public galleries, cloud links carrying private messages, arbitrary drag-and-drop layout, font substitutes, joining and historical reconstruction. None solves the observed failure to get the intended wording safely onto paper.

## Evidence and limits

Fresh checkout, Node 24, system Chromium with SwiftShader. `npm test` passed 153/153. All four targeted browser tests below passed. Run the following in a second terminal with the root server on port 8000. Python scripts use Python Playwright and /usr/bin/chromium. They overwrite local screenshots.

```sh
CHROME_PATH=/usr/bin/chromium node --test --test-name-pattern='one tap on a card|nothing on the page|another arrangement changes|without WebGL' test/browser/page.test.js
cd review/product
python live.py
python check.py
python demo.py
python watch.py
sha256sum card*.png
```

- live.py starts a clean mobile viewport with simulation enabled, pauses playback, selects Merry Christmas and pauses again. watch.py exercises simulated playback and return to proof. I inspected the moving nib mid-stroke. I did not wait for a fully dried simulated download.
- check.py and demo.py deliberately disable float color buffers for repeatable flat fallback checks under reduced motion. The former triggers some buttons through DOM click, so these measurements do not establish touch usability. A full-simulation reduced-motion opening attempt exceeded the initial 30-second visibility wait in software rendering. This is not a device benchmark.
- demo.py exercises message changes, koi, surprise, undo, invalid save prevention, Harvest, placement variation, download and print CSS. Both PNGs matched byte for byte in this browser. I inspected the PDF raster from Chromium. The browser print dialog, actual paper, native share, mobile hardware, assistive technology and user success targets remain unverified.
- The demo uses the real perform and Sheet modules with unjoined settings and a reduced simulation budget. Its fast default PNG is a flat proof. It has no persistence, transfer to the bench, automatic text-size rejection or support for additional glyphs. The 60-character limit alone cannot guarantee good typography. Treat this as a design experiment.
