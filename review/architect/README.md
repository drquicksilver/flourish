# Flourish architecture review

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
