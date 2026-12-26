# Flourish architecture review

[Second round · saved pieces, replay, ink and integration](#second-round--26-december-2026)

Baseline ad6dbe62e4118dcb807f8b5f2d0bb70dde057a50, verified against origin/main at checkout. Line numbers below refer to that revision.

**Keep the pen model and the browser-native modules.** The most important boundary is the finished piece. Today the viewport can change its composition and device speed can change its ink. Fix simulation coordinates first, preserve the chosen arrangement independently of screen size next, then give export its own repeatable clock. No joining work is needed for these gains.

**Visible result.** The baseline shows 12 complete letters, a fragment of the 13th and no 14th. Chromium logged 105 negative-width scissor errors. The patch shows all 14 and logged no INVALID messages. The last 55 columns of the 1,100 × 470 screenshots went from zero to 1,005 dark pixels (red channel below 35%).

**Before**

![Baseline with two damaged or missing letters](stress-before.png)

**After**

![All fourteen letters visible](stress-after.png)

## How a piece reaches the page

| Stage | Contract and ownership |
| --- | --- |
| Choose | src/state.js 527–580 cleans text, clamps numeric settings and merges known choices. src/app.js 407–427 samples Surprise me into concrete settings. This randomness is appropriate at the UI edge. |
| Compose | src/layout.js 61–160 and 261–368 dispatch to hand-specific word geometry, measure breaks against aspect, place and optionally nest, extend and finish strokes. Script pressure after reshaping is an important ordering constraint. src/ornament.js 671 calls src/compose.js 108–127 for whole arrangements. Theme kits select drawings, arrangement drives repeatable variation. src/layout.js 387–408 orders ink work and returns paper-space strokes. |
| Perform | src/performance.js 61–119 samples points, derives curvature-limited velocities and writes q and v onto each stroke. Lines 130–205 model pen lifts, dips and loading. Lines 220–266 tessellate nib sweeps into time-indexed GPU input. Camera and trace can read paths independently of simulation. |
| Simulate | src/sheet.js 60–143 uploads buffers and allocates paper-space targets. Lines 151–249 batch up to 1/30 second, scissor to recently wet bounds, resolve multisampled film and swap state. src/shaders.js 21–65 transports fluid and pigments. The separate coverage and metal treatment at 66 onward earn their complexity for decorative work. |
| Present | src/app.js 123–160 owns playback and catch-up. src/sheet.js 274 onward frames the paper and displays the simulation or fallback. The page offers settings JSON at src/app.js 448–460. tools/pair-sheet.js is a separate SVG inspection aid. Neither provides a finished simulated-ink print file. |

## Decisions, in delivery order

### 1. Keep the grid and wet bounds in one coordinate system

**Observed.** src/sheet.js 77–79 caps width after calculating density, leaves height uncapped, then 185–194 uses the original density for scissors. The film vertex transform at 206 uses the full extent mapped into the actual viewport. Consequently the wet region can move ahead of the nib. With defaults and 2 million cells, 60 consecutive capital Ms request about 10,408 columns and 30 slash-separated lowercase i lines about 8,923 rows. Both fit the input limit. The width discrepancy can even yield a negative scissor width.

**Prototype.** src/grid.js limits density before rounding either axis, using a conservative 4096 ceiling and the device's texture, renderbuffer and viewport dimensions. Sheet uses the actual rounded scales for scissors. Only correcting the scissors would retain rectangular cells despite scalar diffusion at src/sheet.js 221. Tiling would preserve more detail but needs wet neighbour exchange across boundaries. Uniform scaling sacrifices fine detail on extreme sheets and is the smallest viable live fix. The cell budget remains approximate due to rounding. Benchmark tall designs before adopting the 4096 height ceiling on larger GPUs.

### 2. Save the selected piece before adding more controls

**Observed.** Copy omits the active slot and built aspect. src/app.js 82–95, 504–513 recomputes the composition when proportions change by over 2%. Even identical settings can rebreak the text. Local storage saves the slot but still lacks the chosen aspect. The pure engine already has the necessary argument.

**Experiment.** Run review/architect/replay.js. It JSON-round-trips both settings through merge, selects B, then compares every byte of vertices, times, slots and tints in one Node runtime. The unjoined Script message “With love from Jules” uses Meadow, Water, arrangement 7.

At aspect 3 the 1,151-byte recipe reproduced all four buffers exactly (2 lines, 22,416 steps). JSON point lists alone occupied 708,228 bytes and the four raw buffers 5,491,920 bytes. At aspect 0.7 the same choices produced 4 lines and 21,022 steps. Sizes are uncompressed, specific to this example and exclude the path and camera from the buffer total.

**Proposal.** Add schema version, engine revision, active slot and built aspect to the existing clipboard payload. Explicitly choose one sheet when saving a comparison. Validate aspect and version on import, apply the same specimen overrides as rebuild, letterbox the saved page and make reflow an explicit edit. Retain editable settings and a final raster together. A seed alone cannot preserve future algorithm changes. Raw points omit ink and timing semantics, and packed GPU buffers commit the format to today's triangulation. Neither is a good first persistence API.

### 3. Make final rendering independent of playback

src/app.js 76–77, 141–153 can reduce quality twice, to 36% of the original area budget. src/sheet.js 165–170 takes partial steps at frame boundaries. These are sound interactive compromises but a risk for repeatability. The CPU buffer experiment makes no claim about GPU pixel identity.

First expose a render target with explicit pixel dimensions and paper aspect alongside the existing CSS and DPR sizing at src/sheet.js 279–291. Then reuse Sheet with a fixed budget and advance toward a single final time in bounded batches, yielding between batches. Draw once in whole-sheet mode after catch-up, encode immediately, and report fallback explicitly. Keep the real moving nib for playback. A screenshot of the live canvas risks capturing a coarse or still-wet preview. Add a same-device test comparing two batch limits at fixed final time using coverage and pigment tolerances. Check final stroke visibility and margins before enabling download.

### 4. Own failure and lifetime at the sheet boundary

src/sheet.js 82–134 correctly deletes old targets on dimension changes. At four samples the seven grid textures and multisampled RGBA8 target cost approximately 60 bytes per cell before driver overhead (four half-float RGBA, three RGBA8 and four RGBA8 samples), about 180 MB at three million cells. src/app.js 490–494 creates two contexts immediately. Returning from comparison hides the second sheet without releasing its last model and targets. This is retained capacity, not evidence of an unbounded leak.

Lazy-create B and release its targets when leaving comparison on constrained devices. Rebuild resources from the CPU model on context restoration. Check framebuffer status after allocation before choosing wet display. Currently src/sheet.js 107, 151–158, 288–302 can turn canSim off after draw captured its value, while the notice only checks at boot. Try a smaller grid once and then show an explicit flat result. Test an incomplete framebuffer and context loss separately from absent WebGL. These failure paths are code findings, not reproduced hardware failures.

### 5. Keep hand-specific craft local and make the shared contracts executable

Keep the existing hand table. Add a parity test between src/state.js 513–521 and src/layout.js 61–160 so the italic fallback cannot mask a missing registration. Move control visibility at src/app.js 225–227 into small hand metadata when adding the next hand. Keep the plan and theme split at src/compose.js 12–40. Validate each kit's motif references and palette roles before adding another theme. Preserve bespoke geometry rather than inventing a drawing language.

Before caching layouts, separate q and v scratch data from the shared strokes at src/performance.js 114–119. Document the optional point tuple at 68–75 and test a pointed ornament beside a broad letter. Use the existing VERTS constant and a stride constant instead of duplicating 48 and 12 at src/performance.js 233 and src/sheet.js 174–175, 214. This is a smaller and safer migration than changing every point to an object. Assert buffer lengths, finite coordinates and monotone times for each new hand. Existing test/unit/compose.test.js 31–119 already exercises plan combinations and repeatability. Extend test/browser/page.test.js 211–269 beyond global darkness and single-letter grid reads with an end-of-line coverage check.

## Verification

On Node 24.22.3 with Chromium 156 and SwiftShader, the baseline unit suite passed 153/153. After the change the two new unit tests and three selected browser tests passed (Surprise me with plan and theme changes, absent WebGL, and the new capped simulation). The last test runs the real film and checks nonzero dry pigment in the rightmost 5% of a 256-column target, with no GL error. The intentionally small grid keeps regression checks cheap. It does not certify letter quality.

Run from the repository root with the baseline commit available locally.

```sh
npm ci
npm test
export CHROME_PATH=/usr/bin/chromium
node --test --test-name-pattern='Surprise me|without WebGL 2|capped simulation' test/browser/page.test.js
node review/architect/replay.js
node review/architect/capture.js /tmp/before.png --baseline
node review/architect/capture.js /tmp/after.png
```

The capture uses the project's server and page, seeds local storage, clicks Skip, waits for aria-busy to clear and captures the actual canvas. The baseline flag substitutes only the original Sheet module, the sole changed production entry into this code path. External fonts are stubbed as in the browser suite. The first pair of default-tempo MerryChristmasToYou captures exceeded five minutes under concurrent software rendering. The stress pair uses fourteen unjoined lowercase w letters at high pen speed, with a nominal 5,544 × 431 grid before limits. The baseline allocates 4,096 × 431 and the prototype 4,096 × 318.


I did not run the entire browser suite, measure a physical phone, compare hardware drivers, verify printer output or implement export. Adaptive quality means wall-clock timing can affect live previews. Use these captures for the specific geometry failure, not as a speed benchmark.

## Second round · 26 December 2026

**Decision.** Persist one resolved design and the exact wording, keep the received image alongside it, and keep an in-memory scene for the current job. This supersedes the two-slot clipboard idea above for a finished piece. The bench still owns A/B experiments. The single-piece API selects one slot before capture. It neither depends on a template remaining in the catalogue nor silently follows the viewport.

**Try it.** Run `npm start` and visit [the saved sheet study](http://127.0.0.1:8000/review/architect/index.html). First choose a card in slot B on the [regular bench](http://127.0.0.1:8000/), then select Bench B in the study and enter your own words. Save, change the words, reopen, simulate ink, download. The default bench UI is untouched. The study reads the existing same-origin bench record, writes only its own last-save key and uses a separate editor. This avoids losing a person's name in the bench's existing normalisation before validation. The study is an integration probe with one local save and a modest 700 × 500 output.

### The executable handoff

See [piece.js](../../src/piece.js), [a complete JSON fixture](koi.json), [unit tests](../../test/unit/piece.test.js) and [the study adapter](study.js). Six top-level fields suffice.

| Field | Meaning and failure rule |
| --- | --- |
| version | JSON schema 1. Missing, old, new and extra fields fail. Validate before replacing a known good save. |
| engine | flourish-1 identifies this proof's layout, pen, palette tables and text conventions. Change the tag when outputs change. It is a manual compatibility label, not an automatic lock on a build. |
| text | Exact string up to 60 characters. Letters A–Z, spaces, apostrophes, slash and LF. Require a letter per line. Keep curly quotes and LF in the file, translate to straight apostrophes and slash only for the pen. Word layout treats repeated spaces as separators. Unsupported characters and overlength input block a fresh save. |
| settings | Complete validated scalar snapshot, including hand, join, shape, timing, ink choices, blend, paper, lighting and wetness. The resolved ornament, plan, theme, lavish and integer arrange identify the design. The existing palette function maps ink names to ordered slots. No duplicated seed, inferred card ID or mutable catalogue reference. |
| aspect | Positive finite width divided by height. The layout consumes this value once. Fit that page into available space. A new aspect is an edit and should get a new proof. |
| finish | bounded-ink-v1 requests real simulation. flat-v1 is an explicit alternative accepted by the module. The study opens only 1.4 aspect bounded ink. A failed simulation does not unlock the PNG. |

1. **Capture.** Use `fromBench(bench, slot, raw, aspect, finish)` or `makePiece(raw, settings, aspect, finish)`. The slot is required at the boundary because a legacy clipboard record omits it. Never substitute the already-cleaned bench text. For an old partial record, have the existing bench restore it first, show its defaults and require confirmation. Lost characters cannot be reconstructed.
2. **Edit.** The PM flow can keep card key and undo history outside the recipe. Use a card's settings with the current draft. `variation(base, delta)` wraps an absolute offset in 1–99 and leaves the chosen plan fixed, including an initially resolved Any. A changed template cannot alter a reopened design. Explicit example loading is the only action that should substitute sample words. Raw draft validation must happen before any cleaning or debounce. Invalidate the previous run on every edit.
3. **Replay.** Serialize with JSON.stringify, validate with readPiece, then call preparePiece. This returns the existing perform model, settings, palette, aspect and finish. Pass the model and settings to Sheet.set. Keep the whole result job-local. Typed arrays remain mutable and owned by the job. Recreate the model from the frozen recipe on edits, use fitPiece only for presentation. Slot A or B has no rendering meaning after capture.
4. **Render.** The study uses a fixed 320,000-cell target and calls Sheet.advance toward one absolute time, model duration plus three seconds, in batches of 24 steps. It draws the whole composition at 90% scale and copies the canvas immediately. Editing cancels the run by revision. The flat proof remains clearly labelled. Three seconds is deliberately a bounded still, with no dryness guarantee. Treat this profile as experimental until the engineering policy is agreed. Give new endpoints, margins or budgets a new policy identifier before exchanging files.

### Evidence and alternatives

**Replay.** All five composed presets in src/state.js 398–493, including Harvest / home and Happy / Birthday, reproduced every byte of verts, times, slots and tints after JSON serialization in Node. A separate test preserved a two-line curly-apostrophe name while changing three styles. A saved base at 99 wraps to 1, returns to 99 under inverse variation and produces matching buffers on repetition. The browser test selects Meadow in B through the actual page and types “With love from Jules”. Its explicitly chosen 3:1 page retained two lines and 27,537 steps in both 390 × 780 and 1440 × 720 viewports. The displayed boxes were 390 × 130 and 1440 × 480. Recomposition using the portrait viewport directly gave four lines. These checks establish CPU repeatability within each runtime. No cross-GPU pixel equality is implied.

**Storage.** [Measurements](storage.txt) from [storage.js](storage.js) give raw then gzip bytes per card. Each resolved V8 scene includes the recipe, camera, path, timing, all four GPU inputs, bounds and rule metrics. The experiment round-trips the path and packed arrays through V8 serialization. This is a size estimate and internal cache experiment, not a portable format.

| Five stock cards | Raw bytes | gzip bytes |
| --- | ---: | ---: |
| Editable recipe | 638–652 | 379–392 |
| Packed render arrays alone | 3,666,915–4,957,820 | 704,736–949,753 |
| Resolved playback scene | 4,911,544–6,928,497 | 1,282,293–1,851,855 |

A recipe alone is enough to edit within its engine epoch. Recipe plus frozen PNG preserves the approved appearance after changes to geometry, shaders, device limits and paper. The study downloads the raster separately. For durable storage, pair both under a single revision and publish the pair atomically only after successful encoding. Never replace the accepted image during migration. For an old engine, show the saved image and offer an explicit regeneration preview, retaining the original. A persisted scene only becomes worthwhile if exact historical pen paths must remain playable without the old layout code. It would also need a specified binary layout and renderer compatibility. It still would not freeze ink pixels. Avoid megabyte scenes in synchronous local storage.

**Grid stress.** [Study](grid-study.js) and [16 readbacks](grid-study.txt) exercise real Sheet.advance with 80,000 and 220,000 cell budgets, imposed limits 256, 1,024 and the normal 4,096 ceiling. SwiftShader exposed 8,192 for texture and renderbuffer size and both viewport axes, and four samples. The effective ceiling is the minimum of these dimensions and policy, independent of the budget. Artificially lowering the ceiling tests the sizing path on this driver, not driver behaviour on an actual low-end phone.

Each run probes the mean vertex position of every deposit for nonzero laid coverage within one cell in attachment 1, green channel. We saw no missed probes and no GL errors in these 16 runs. Coverage area in paper units compares the smallest cap to the highest-budget default below.

| Text and hand | Steps | 256 cap | 4,096 ceiling |
| --- | ---: | ---: | ---: |
| Wide alternating w and m, Italic | 5,674 | 147.40 | 149.96 |
| Fourteen i rows, Italic | 2,016 | 56.89 | 59.99 |
| O'Neil / Jules, Script | 5,336 | 91.27 | 90.93 |
| With love, Book | 2,273 | 78.33 | 78.34 |

At just seven cells across, the tall case lost 5.2% of laid area. With a 1,024 cap it was within 0.6%. Nearby coverage can conceal a missing fine stroke, especially in Script. These tests detect large blank regions and quantify area, not subjective sharpness or full pigment conservation. The earlier 14-w canvas comparison is the visible regression check. If output detail is insufficient, surface a smaller proof or require another output target. Avoid independent stretching of axes to consume leftover budget.

**Boundary checks.** [Two longer readbacks](long.txt) ran at 600,000 cells. Thirty slash-separated i lines reached 55 × 4,096. Thirty w letters reached 4,034 × 149. Both returned zero GL errors and zero missed probes across 4,320 and 11,487 deposits respectively. These are simulation reads, distinct from the camera checks below.

[The CPU sweep](sweep.js) used all seven hands unjoined, four texts including 60 Ms, 30 i rows, an apostrophe and a recipient line, three aspects, five budgets and three caps. Across [84 models and 1,260 grid choices](sweep.txt), 717 hit a cap. No packed vertex fell outside the paper grid. Minimum projected margin at 90% camera scale was 5.06% of the relevant page dimension. This is geometry before bleed. Worst rounded area exceeded budget by 1.145%, so budget is an estimate. The lowest density was only 2.02 cells per nib width. Geometry still fits at that density but fine hairlines may vanish. Do not validate print quality by containment alone.

### Accept in independent steps

1. **Correct coordinates first.** Review 070c61b alone. Verify the before/after fixture, ordinary sizing and long/tall tests before changing any art or export policy.
2. **Add the pure contract and adapter.** 245be63 and 20eba78 supply the API and tests. Keep the bench record compatible. The [PM study](https://github.com/drquicksilver/flourish/blob/a44aa305390d3d3b80d9bae35d817d5635c447cb/review/product/README.md) found “Happy 30th, Zoë!” could become “Happy th Zo”. Use its unsupported-glyph feedback and separate Apply design from Load example. Keep a failing or incomplete draft visible and unsaveable. Never auto-migrate a cleaned name.
3. **Agree a page frame independently.** The [design review](https://github.com/drquicksilver/flourish/blob/34c14e23ee8499f89b2e4d075580f6d491148754/design-review/README.md) found only 1.24–2.10 mm clearance on five compositions and a 44 px recipient offset at share width in Pair. Camera inset protects edges and costs letter size. It cannot centre a misaligned name. Test centring by drawn row bounds before placing ornaments for bilateral unjoined Italic, keeping left alignment for letters. Compare short names and double surnames, and bump the engine epoch for a changed row algorithm. Physical trim still needs a chosen printer margin and a print proof.
4. **Plug in the engineering final pass.** The [engineering review](https://github.com/drquicksilver/flourish/blob/e2121b2e3cc128315874a6a518f19b21b0963b26/review/README.md) measured 43.3% residual water at the extreme playback endpoint. Keep the animation independent. Let its final renderer accept the prepared model and policy plus output pixels, cancellation and progress. Return actual dimensions, simulation capability, grid, endpoint and completion reason with the raster. A bounded still and a verified dry result need different labels. Test extreme wetness, interruption, failed framebuffer, repeated rendering and batch independence before calling it dry.
5. **Release delivery last.** Attach PNG/share/print to the accepted revision only. Require a matching revision after asynchronous encoding. Exercise device loss and export at real print resolution. None of the other branches was merged or copied into this branch.

### Reproduce the second pass

```sh
npm ci
export CHROME_PATH=/usr/bin/chromium
node --test test/unit/piece.test.js test/unit/grid.test.js
node --test --test-name-pattern='a saved Meadow|capped simulation' test/browser/page.test.js
node review/architect/storage.js
node review/architect/grid-study.js
node review/architect/grid-study.js --long
node review/architect/sweep.js
node review/architect/check.js
```

### Same message, two ink budgets

[The bench-to-study test](check.js) selected A pair of koi in bench B, exercised personal wording and variation, invalidated an unfinished rendering with “Happy 30th, Zoë!”, reopened a saved “For Ada” in a 390 px viewport and downloaded an actual simulated PNG. The bench record was byte-for-byte unchanged. Both tests used the same 700 × 500 output and 90% camera scale.

| 80,000-cell budget | 320,000-cell budget |
| --- | --- |
| ![Faint discontinuous hairlines](ink-80k.png) | ![Continuous fine lettering and feather strokes](ink.png) |
| 355 × 225 simulation | 711 × 450 simulation |

The higher grid restores the thin entry strokes, individual feathers and fish details. [The PNG probe](detail.js) projects all 14,884 deposition centres into the actual file. A light probe has no colour channel below 210 anywhere within its 3 × 3 pixel neighbourhood. [Counts](detail.txt) fell from 1,815 to 7, longest consecutive run from 97 to 5. This metric includes intentionally pale marks and can be fooled by adjacent strokes. It is not a count of missing letters. The 320k simulated PNG is 514,279 bytes, slightly smaller than the 515,020-byte 80k file. File size is a poor proxy for detail. Prefer the higher grid for this study. Choose the shipping grid from actual stroke visibility at the intended dimensions and a memory budget. Do not turn this example into a universal 320k threshold.

See the [reopened mobile proof](reopened.png). To recreate the lower-budget image run check.js at c74621c and retain the resulting ink.png as ink-80k.png. The current study produces the higher-budget file. Re-run `node review/architect/detail.js` with ImageMagick convert available. Prior to adding the separate dry-render adapter, 159 unit tests and three Chromium cases passed (stock-card behaviour, capped simulation, Meadow viewport replay). The browser suite was sampled, not run in full.

### Public render boundary for the PM finish flow

The [updated product proof at 8c6cd03](https://github.com/drquicksilver/flourish/blob/8c6cd03f4672a7bb21a3b77e09a47dd8ac33bfcf/review/product/finish.html#L551-L615) reaches into the live simulation to verify the finished image. The proposed replacement is executable in [src/finish.js](../../src/finish.js). It adds a third finish intent, `verified-dry-v1`, alongside the experimental bounded and flat profiles above. The separate saved-sheet demo remains a bounded comparison. The new port is exercised directly by [port-check.js](port-check.js). Neither page on the product branch has been modified.

**Authoring side.** On every edit, design change, orientation change or Undo, invalidate the current job and disable the download. Keep the PM's original draft, unsupported-character selection, design-only history and pinned orientation. Produce a frozen recipe from the validated settings and the unmodified draft. Choose 7/5 or 5/7 once. A screen-to-print switch can request different pixels and cells with the same ratio. Choosing portrait is an explicit new composition. Preserve the previous accepted recipe and image until the new revision succeeds.

**Copy settings migration.** Keep the existing JSON text, A and B payload for existing consumers. Add slot and builtFor as hints in a later additive change. On paste, recognise a versioned recipe first and route it only to readPiece. An unknown version must never fall through to legacy parsing. For a legacy object show the available slots and text as a suggested proof, require explicit selection of the slot, original wording and page shape, and show any reflow. Use fromBench with those confirmed values. Local storage already supplies the selected slot but it cannot prove the text is intact. Do not invent a seed or restore the original draft from a cleaned label. The harness uses the real Copy button and reads the resulting clipboard in an isolated browser context. A shipped importer should use user-initiated paste.

**Renderer side.** Keep one mounted, hidden, unconstrained canvas per final surface, separate from the live animation. No `display:none`. Reuse the finisher across jobs. The caller chooses a trusted target profile, never arbitrary allocation sizes from the file. A render promise resolves only to an encoded Blob and plain metrics. The UI sees preparing, simulating, checking, encoding and ready. Progress during simulation is elapsed simulation time divided by the bounded target time. Cancellation or supersession rejects with AbortError, mismatched dimensions with RangeError. Failure disables delivery. Request flat ink only through a separately confirmed recipe. An ordinary cancel cannot interrupt one synchronous layout or recall work already submitted to the GPU.

```js
const renderer = createFinisher(hiddenCanvas);
let revision = 0, url;
function invalidate() {
  revision++;
  renderer.cancel();
  if (url) URL.revokeObjectURL(url);
  url = undefined;
  saveLink.removeAttribute('href');
}
async function finishConfirmed(piece, target) {
  invalidate();
  const mine = revision;
  try {
    const result = await renderer.render(piece, {
      ...target,
      onStatus: ({ phase, progress }) => showProgress(phase, progress),
    });
    if (mine !== revision) return;
    url = URL.createObjectURL(result.blob);
    previewImage.src = url;
    saveLink.download = 'Flourish.png';
    saveLink.href = url;
  } catch (error) {
    if (mine === revision && error.name !== 'AbortError') showProblem(error.message);
  }
}
```

Call invalidate on edit, Cancel and teardown. A regular save link keeps the download user initiated. For PM screen landscape use `{width:490,height:350,cells:60000,scale:62/70}`, print landscape `{width:2100,height:1500,cells:500000,scale:268/300}`. Swap dimensions for portrait. These reproduce the intended inset fractions in one camera transform. Do not add a second mat. They are starting profiles, not certified print quality. Keep the chosen target metrics with the delivered file.

**Implementation limits.** The adapter owns private grid access for now. It starts a fresh fixed-step final pass, waits for the time bound, reads both water channels and requires exact zeros and positive finite total pigment for verified-dry-v1. It rejects failed reads or simulation fallback. Its one CPU readback costs 16 bytes per cell before allocation overhead. The next renderer change should internalise that check as a Sheet operation and replace synchronous stalls with the engineering branch's scheduling strategy after profiling. A busy display, an elapsed timer and a dry simulation are distinct outcomes. Cancellation discards stale Blob results. The adapter has no fence pacing, context restoration, live-state reuse, independent PNG pixel-quality certification, automatic archive, printer profile or file sharing. Keep playback and final render separate until their grids, clocks and state equivalence have regression tests.

Run `CHROME_PATH=/usr/bin/chromium node review/architect/port-check.js` for the [recorded browser result](port-check.txt).

**Observed.** On the real bench clipboard path, a short “To” rendered at 350 × 250 with positive pigment and zero measured water. With wetness 2, soak 0 and drying 12, the portrait 250 × 350 run also passed the dry gate at 34.335 simulated seconds. Both used 30,000-cell budgets. The test saw two AbortErrors (during simulation and PNG encoding), one RangeError for an aspect mismatch, and a successful retry. All six targeted grid and piece unit cases passed again. The extreme case is one word at small resolution. The gate deliberately fails closed for unverified results. I did not test PM print-sized targets or establish a universal dry endpoint.
