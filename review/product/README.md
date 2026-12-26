# Flourish | From a name to a keepsake

Independent product review · 25 December 2026 · baseline `ad6dbe62e4118dcb807f8b5f2d0bb70dde057a50` (origin/main at checkout)

**Give the finished card first billing.** A two-line “For Alice” surrounded by the existing Vine border already feels like a personal gift. The biggest risks are getting a name wrong, losing the words while looking for a design, and having no clean file to send. Fix those before adding more hands. Keep the bench intact for people who want to study a nib or shape a letter.

| Today, fresh phone viewport | First-round proposal | Watch by choice |
|---|---|---|
| ![Opening pangram and bench](start390.png) | ![Card with words, three designs and save](gift390.png) | ![Nib writing with simulation enabled](watch.png) |

## Round two | Save the ink · 26 December 2026

**Recommendation for the gift flow.** Keep the flat frame exclusively for composing. Spend the time to simulate once when the sender chooses **Finish in simulated ink**. Let them cancel or edit, then review the actual dried sheet before **Save dry PNG** or **Print**. Never silently substitute the layout preview. This costs a second action, a real wait and a narrower supported-device set. Those are better trade-offs than sending somebody a different piece from the one the maker approved.

Run `npm start` and open [the dry export experiment](http://127.0.0.1:8000/review/product/finish.html). The [first prototype](index.html) remains available for comparison only. Its instant PNG and its 180 ppi output are superseded here. The bench, production entry page, settings, shaders, letters and simulation are unchanged.

| Layout only | Saved simulated ink |
|---|---|
| ![Before, flat layout for June](layout.png) | ![After, finished card for June](June.png) |

### Two working openings

| [A · Start with the live proof](http://127.0.0.1:8000/review/product/finish.html) | [B · Start with examples](http://127.0.0.1:8000/review/product/finish.html?gallery) |
|---|---|
| ![Direct editor on phone](editor390.png) | ![Three thumbnails in gallery](gallery390.png) |

**Choose A with B one tap away.** At 390 × 844 the message field and Finish button ended at y=505 and y=758 in A. At 1366 × 768 the corresponding measurements were 264 and 537. The original reduced-motion phone fallback placed the *start* of the message field at 1662. The browser settings and warning copy differ between runs, so these figures establish reachability, not time saved. [Wide editor](editor1366.png) and [wide gallery](gallery1366.png).

A lets someone start typing immediately. It takes two design changes to see the two alternatives with the default artwork. B displays all three at once, useful when the sender wants to find the fish without knowing the design name. It imposes one modal action before editing, even for someone who already likes the current design. Those thumbnails show the sample June in landscape. They cannot predict how a long surname will wrap in portrait. The optional gallery downloads a 34,712-byte sample module on demand. The gallery-first experiment still initializes the editor behind it and offers no startup speed advantage. These are observed interaction counts, not a user preference study.

The first phone proof lost much of the vine because Chromium reduced the large canvas roughly sixfold. Compare the [initial CSS scaling](aliased.png) to the [filtered screen copy](editor390.png). The latter uses a separate screen-size surface. It never feeds back into the PNG. The print-size layout still matched the original flat comparison byte for byte in the same browser.

### Small and large, both simulated

| Run | Viewport and file | Grid | Water and pigment | Elapsed on this computer |
|---|---|---|---|---|
| [Landscape print](June.png) | 390 × 844 at 2× → 2100 × 1500 | 842 × 594 | 0 and 39338.80 | 362.21 s |
| [Portrait screen](portrait.png) | 320 × 740 at 1× → 350 × 490 | 292 × 206 | 0 and 6072.29 | 53.16 s |

Both used “For” above “June”, Harvest 5, with joining off and the same 74.025215 s simulated endpoint. These are individual SwiftShader observations. The two runs differ in viewport, aspect, output, grid and machine load. Pigment totals are grid-dependent, not a quality score. The [first small run](https://github.com/drquicksilver/flourish/blob/17cc0eef4fd59dd08ca71228697dd48308ab4895/review/product/portrait.png) took 60.33 seconds. A repeat took 45.97 seconds and returned the same PNG bytes (SHA-256 `90425f9a2f95529a9b6f1f5bcab0ca0c77ebaef3028834b8f89db7f0db2127ac`). The final controls run reported in the table differed from the first by 14 of 171,500 pixels with a maximum channel difference of 2/255 (ImageMagick AE and PAE). Wording and frame stayed fixed. Do not promise byte-exact simulation across runs. The small file is useful evidence, but I would keep it experimental. Its lower detail breaks up the tiny birds, and the horizontal meadow leaves conspicuous empty bands in portrait. All three small runs exceeded the proposed 15-second finishing target. **Keep the visibly richer print recipe as the reference. Drop the promise of instant export.** Never infer low quality from phone width or auto-select Small for a slow device.

[Portrait layout](portrait-layout.png) · [In progress](progress.png) · [Ready](portrait-ready.png) · [Actual downloaded portrait](portrait.png). On a 320 × 740 viewport, [the first version](below-fold.png) left Save below the fold. The revised controls move directly under the proof during finishing and when ready. The test checks the bottom of Cancel and Save against the actual viewport. Small is screen-only and suppresses printing. Frame selection recomposes with the selected aspect. It does not rotate a bitmap. The contour and row positions still come from the baseline engine. No new hand, joining behavior or custom renderer is involved.

### Editing checks and integration order

- [Correction state](correct.png). Pasting “For” followed by “Zoë” left the exact draft in the field, cleared the old preview and disabled finalization. Select first unsupported character highlighted just ë. The test sender explicitly entered e. The product never substitutes anyone's name. Four synchronous edits while preparing ink cancelled the pending frame immediately. Vary, Surprise, two undos and orientation changes preserved the final “For June” wording and restored the original seed.
- Text stays in the current editor through template changes. Reloading or opening the separate bench does not transfer it. Adopt the [architecture review’s versioned piece](https://github.com/drquicksilver/flourish/blob/97d677170a38fe1797c35bed9d0bbc629e432f4c/src/piece.js) for reload, invalid draft handling alongside a last valid piece, pinned settings, aspect, resolved plan and engine identity. Do not turn the temporary design history into another persistence format. Require one shared text validation policy before connecting them, including explicit slash handling.
- Ask the [design review’s margin and recipient work](https://github.com/drquicksilver/flourish/blob/34c14e23ee8499f89b2e4d075580f6d491148754/design-review/README.md) to own optical centering, clearance and portrait-specific ornament placement. The demonstration’s fixed proportional inset alone cannot correct asymmetric lettering. Gate each recipe on proof sheets for two names, a double surname and three lines at both aspect ratios. Neither review branch was merged or copied here.
- Start with five senders per form factor. Give half the gallery first and counterbalance a second task. Ask for a named card, then a design containing fish. Record time to first valid proof, wrong-name exports, changes before selection and time waiting for ink separately. Keep gallery-first only if it improves discovery without reducing successful personalized downloads. Require zero wrong names.

### Repeat the checks

From the repository root run `npm start`. In another terminal change to `review/product` and use the following Python Playwright scripts with system Chromium. They write local artifacts.

| Script | What it verifies |
|---|---|
| `python compare.py` | Both openings at both widths, three thumbnails, selection, undo, Escape, portrait and landscape print dimensions |
| `python edit.py` | Real clipboard paste, targeted selection, empty invalid preview, rapid edits, cancellation, variation, undo, clearing stale saves |
| `python fallback.py` | Missing float-buffer support, over-limit input, blank lines, slash, apostrophes and print suppression |
| `python small.py` | Small portrait through simulation, readback and browser download, print disabled, orientation invalidation |
| `python finish.py` | High-resolution landscape through download, resize and PDF. The first complete run is preserved in commit e51ba70. |
| `python gallery.py` | Regenerates the sample module from three flat previews. Only needed after a recipe change. |

The phone and desktop ready screenshots of the landscape print run show the earlier controls. The high-resolution run preceded the gallery, orientation controls and screen filtering. I verified the same full-resolution layout after these changes and reran the smaller end-to-end download. I did not repeat the six-minute high-resolution simulation on the final UI. Phone screenshots use viewport emulation. Physical stock, real mobile GPU performance, the OS keyboard, native sharing, screen-reader navigation and full playback-to-download remain unverified.

### What the sender does

1. Enter For and June on separate lines. Choose Harvest. The editor keeps the wording when applying a recipe. Surprise changes design and seed, and undo restores the previous design. [Unsupported example](unsupported.png) preserves “Happy 30th, Zoë!” and lists the missing characters. There are no new glyphs. Curly apostrophes map to straight ones and repeated spaces collapse under the existing cleaner.
2. Select **Finish in simulated ink** to skip the performance. Progress measures simulated time, so it does not predict wall time. Cancel returns to the layout. Edits immediately invalidate the previous result. **Watch it written** is a separate path that reuses the simulation grid when it reaches the last stroke.
3. Inspect the [phone proof](ready.png) or [desktop proof](desktop.png). The save action downloads only the framed sheet. The 2100 × 1500 file has enough pixels for 7 × 5 inches at 300 pixels per inch. Set the physical size explicitly. The browser PNG does not promise 300 dpi metadata. Physical print quality remains unverified.

### How the experiment earns the word dry

- `finish.html:336–404,448–461` uses the original unjoined recipes and perform, then calls Sheet.draw in busy mode for layout. The landscape print frame reserves 112 pixels at each side and 80 top and bottom. The inner area is 1876 × 1340 at the tested 2× device scale. The warm inset is intentional. It is not bleed.
- `finish.html:540–586` advances the original Sheet at its 1/30 s step limit to performance duration plus the active wet window plus 0.1 s. The window comes from `src/sheet.js:159–170`. Batches of 12 steps yield to the browser and wait for a WebGL fence before submitting more work. The usual benchmark endpoint in `src/app.js:104–108` is shorter. Simply taking a screenshot at the requested time could capture a flat stand-in while lag is high (`src/sheet.js:288–305,360–364`).
- `finish.html:587–624` reads the active floating-point simulation texture, following `test/browser/page.test.js:263–270,285–299`. It requires zero summed film and paper water, finite positive pigment and no GL error. It then uses the existing whole-sheet ink display shader, immediately copies the frame into a 2D canvas and enables export after catch-up. That readback is a deliberate diagnostic cost, about 8 MB for half a million cells. A production implementation should put the gate behind a public Sheet method and avoid coupling the editor to framebuffer internals.
- A 2 million-cell unsynchronized trial made no observable progress in my automation after the initial status for over a minute on software WebGL. I stopped it. I reduced the budget to 500,000 cells and limited queued work. Both variables changed, so this does not isolate their individual effects. The simulation grid sets ink detail separately from the output pixel count. A larger PNG cannot restore fine lines lost on that grid.

### Verification and decision

**Passed on Chromium with software WebGL.** The 390 × 844 CSS viewport at 2× produced a clean 2100 × 1500 Harvest card for June. A grid of 842 × 594 cells reached exactly 74.025215 s of simulated time. Measured water was zero, total pigment 39338.80. Wall time was **362.21 s** including final draw. That rules out instant finishing on this machine. The PDF raster showed the card alone. I inspected the varied blue density across June at native size and the fine stems along the lower edge. A real phone GPU and a physical print are still untested. The layout/export path passed, including cancellation and edit invalidation. The full Watch-to-save path remains untested. SHA-256 of June.png is `20c2808590716678e0abace9455c3a92161cedfcc887b24f4ae299812740f7ba`.

The print test extracts the flat comparison directly for diagnostics and captures a PDF at /tmp/june.pdf. The new controls only offer the dry file.

Before release, benchmark three real phones and two desktop GPUs, compare fine stems and small visitors at 500k and 2M cells on actual stock, and set a quality floor for each recipe. Keep the sender free to cancel. If the initial trial cannot deliver a dry card in 15 seconds on the target phone, offer a simpler tested recipe or move finishing to a faster device. Do not ship a hidden quality downgrade. The 60-second first-use target below must include time to receive the file.

---

## First round | Try the isolated experiment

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
