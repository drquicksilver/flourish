# Flourish · graphics and algorithms review

## Second round · 26 December 2026

**Follow-up** — [Deterministic dry output and print-size experiments](finish/README.md) with a standalone WebGL2 renderer and sample cards.

Baseline ad6dbe62e4118dcb807f8b5f2d0bb70dde057a50, fresh checkout. All source references below use baseline lines. Prototype 86fe8591c9bee6deddacc3000dd80e2ed5f0eec7. Unjoined throughout.

**Decision** — Keep the physical pen and multichannel paper. Give the finished card a repeatable render independent of playback speed, especially before adding print output. The branch only changes placement search. It preserves the render inputs and saved arrangements tested, cutting median CPU time for two snail-bearing cards by 25% and 48%. This speeds up rebuilding the scene. The many thousands of subsequent simulation steps are a separate cost.

## 1 · High priority for sending or printing — define a finished still

**Observed.** On the same 121 × 198 WebGL2 sheet, the same italic i ended with 2413.97 summed pigment at 30 Hz, 2398.77 at 60 Hz (−0.63%), then 2413.97 again at 30 Hz. All three dried. These are scheduled simulation updates, independent of display refresh rate. See [cadence data](cadence.txt). The effect is measurable. I have no evidence this difference alone spoils a visible detail.

The page also changes resolution according to recent frame times. src/app.js:76–93,141–153 multiplies quality by 0.6 up to twice, resets the sheet, and uses that budget again on rebuild. At 390 px wide, 2M cells can become 720k. src/sheet.js:72–82,276–289 sizes the simulation separately from the drawing buffer (DPR capped at three). A large screenshot cannot restore lost hairlines. src/sheet.js:156–168 uses partial steps up to 1/30 s. The MAX nib overlaps three prior steps (198–216), film is topped up, and diffusion coefficients saturate (240–241). Consequently cadence can change deposition and transport. At default density 62.08, kf is capped at .22 at both 30 and 60 Hz, so two half steps do different work.

**Measured edge case.** At wetness 2, soak 0, dry 12, water fell from 4361.48 at model end to 1886.84 at the app's end time, still 43.3%. At dry 1 it went from 2165.31 to zero. src/app.js:104–107 caps the tail at nine seconds. aria-busy in 123–126 means caught up to that time. Wetness still affects colour and reflected light (src/shaders.js:97–98,115–122). This can be an attractive intentional look. [Readback](readback.txt) used a reduced grid, one fast i, two calls to advance, and the app time formula, with no negative or nonfinite values or GL errors in the sampled buffers. Model end includes the lift. This is an extreme supported setting, not a claim about ordinary cards.

**Next experiment.** Save an immutable model, target budget and fixed 1/30 s clock for a final render. Keep animation responsive while allowing a separate finish pass with visible progress. Offer a choice of preserving glints or drying fully. For dry output, sample residual water occasionally against a relative threshold with a timeout, and test the wet-region expiry at sheet.js:160–185 before promising convergence. Compare direct skip, playback, scrub and slow-device paths at identical output dimensions using one model. Measure edge position and pigment as well as whole-image error. Avoid readback in the live loop.

## 2 · High cost on complex cards — separate nib work from paper work

[Work counts](work.txt) call the real Sheet.grid and advance with no-op GL, from zero to end in one call. Areas sum scissor rectangles, not observed fragment invocations or GPU milliseconds.

| Unjoined model at aspect 1.45 | Grid | Simulation passes | No new nib | Summed cells |
| --- | ---: | ---: | ---: | ---: |
| Hi, defaults | 1058 × 570 | 433 | 313 | 195 M |
| Happy / Birthday, Script, Garden, Any 1, desktop | 2184 × 1374 | 5827 | 2558 | 3415 M |
| Same geometry, mobile budget | 1783 × 1122 | 5827 | 2558 | 2278 M |
| Same geometry, mobile after both reductions | 1070 × 673 | 5827 | 2558 | 821 M |

The default Garden model lasts 186.63 s. A skip has at least 209 calls at the 28-step cap (src/sheet.js:289). src/sheet.js:95–132 allocates two sets of 8+4+8 bytes per cell, a 4-byte resolve target and up to 16 bytes of 4× MSAA, about 180 MB decimal at 3M cells before driver overhead, canvas or geometry. The Garden typed arrays alone add 5,552,190 CPU bytes. The canvas and GL allocations are estimates.

**Next experiment.** In sheet.js:195–226, even steps without new geometry clear and resolve the multisample buffer. Bind a tiny zero texture as N on those steps and omit just that clear and resolve. The shader's clamped texelFetch (shaders.js:25,43) can read a 1×1 texture. Keep every transport and drying pass. Test alternating pen lifts, seams, consecutive colours, backward scrub and readback equality. The 44% empty-step share for Garden is an opportunity count, not a predicted speedup. Verify with disjoint timer queries on physical devices before changing the more complex ping-pong update. An aggressive tile scheme must preserve both buffers at shrinking boundaries and sample a halo for edge drying.

## 3 · Implemented — exact visitor search

The leading sampled leaf in a six-build Node CPU profile of Garden was src/compose.js:512 (534 samples). When the visitor is a snail, up to 60 placements each scan all letter points five times for support, then repeat full distance scans for clearance (486–517). This cost depends strongly on visitor and text. The existing coarse occupancy key (139–152) cannot replace the 11-unit Euclidean decision.

| Full perform median process CPU ms | Original | Axis rejection | Sorted x strip |
| --- | ---: | ---: | ---: |
| Hi, default control | 17 | 20 | 15 |
| Happy / Birthday, Garden Any 1 | 420 | 339 | 313 |
| Happy / Birthday, Water Pair 4 | 378 | 321 | 195 |

Nine rotating-order runs each after equality checks. Node 24.22.3, two shared vCPUs, concurrent testing. [Raw distributions](cpu.txt) overlap, especially for the control which never runs the change. Process CPU includes GC and helper threads. These are local estimates, not browser latency. First tried [cheap axis checks](box.patch). The selected version sorts converted lettering points once only for snails, binary searches the left edge, then stops at the right. It retains the original subtraction order, open support interval and closed exclusion circle. Cost per query becomes O(log n + points in strip) after O(n log n) setup. Dense vertical stacks can still approach the full scan. Original candidate order and tie handling remain intact.

Exact comparisons passed for path, camera samples, times, slots, vertices, tint, bounds, duration, stroke points and ornaments on all three benchmark inputs. A second sweep checked ornament records and stroke points/slots on With love across all 24 plan/theme combinations including Any (18 snails, one hand and seed per combination). The added regression pins the original Garden perch. No shader, timing, ink quality or playback changes.

## 4 · Geometry, crossings and stability

- src/geometry.js:2–4 and src/performance.js:61–119 resample every .05 nib width, estimate curvature across three samples either side and constrain acceleration in both directions. Speed, load and tine width feed film at 186–205. Broad edges reuse one angle per rounded quarter-degree bucket and per swept step at 214–241. The convex hull is exact for translating a fixed nib. Continuous rotation and a residual segment shorter than STEP are approximations. [Measurements](geometry.txt) found no zero-segment strokes in 201 strokes, a maximum endpoint shortfall of .05 nib widths (about .1 mm at nominal scale), finite vertices/tints and increasing times. Before appending endpoints, propagate the true short distance through speed, time, dip and film logic to avoid terminal blobs.
- src/swash.js:194–221 rejects shallow approaches, dots and tip near-misses, samples alternate points and counts crossings by touched stroke. Composed layouts suppress ordinary flourishes (layout.js:362–365), then use their own occupancy and stage order (compose.js:139–152,519–524). The Garden image shows a legible open centre, a spiral above the a and a fern running close beneath the descenders. Check those clearances with rendered coverage masks at print scale before tightening the grid. Point proximity alone gives no guarantee of separated wet edges.
- src/sheet.js:233 assigns one slot per update. Garden's three changes were separated from prior deposits by at least 2.066 s, well beyond a step. Preserve this invariant if accelerating pen lifts. src/shaders.js:27–36 limits each of four outgoing transfers to 24% per quantity. That protects against a four-way overdraw in this stage. Separate colour exchange, clamping and half-float writes (43–56) still merit mass checks. In the long dry probe, pigment decreased 0.79% after writing despite no new deposits. The slot sum tracked pigment, so equality alone cannot detect this drift. Isolate half precision versus boundary updates with a small full-grid float32 reference before changing the look.

## Browser evidence and reproduction

[Large baseline](baseline/large.png) and [prototype](prototype/large.png) are byte-identical 3200 × 940 flat-mode geometry captures. Flat mode draws guides regardless of pencil strength (sheet.js:350–362). [Mobile baseline](baseline/mobile.png) and [prototype](prototype/mobile.png) are 390 × 220 simulated ink from a 390 × 780 viewport. The H shows darkening at the bar and slight texture along the edges. The unrelated Hi control differed across immediate-skip runs (183 vs 184 scissors, normalized RGB RMSE .00531). This was a live clock, not a deterministic pixel test. Both ran through the page's saved state, Skip button and busy indicator, with zero GL errors. Chromium 156.0.8078.79 via Playwright and SwiftShader software WebGL2. No hardware GPU timing, physical phone, paper print or full-size complex simulated-ink capture verified.

Run in the branch root with Node 22+ and Chromium. Temporary baseline trees contain only the original sources. The browser scripts write captures to the current directory.

```sh
npm ci
base=$(mktemp -d)
box=$(mktemp -d)
git archive ad6dbe62e4118dcb807f8b5f2d0bb70dde057a50 src | tar -x -C "$base"
cp -r "$base/src" "$box/"
patch -d "$box" -p1 < review/box.patch
node review/bench.mjs "$base" "$box"
node review/sweep.mjs "$base"
node review/geometry.mjs
node review/work.mjs
export CHROME_PATH=/usr/bin/chromium
node review/render.mjs
node review/cadence.mjs
npm test
npm run test:browser
```

**Test scope.** The full unit run started at baseline (153 passed), as did the 17-test browser run (17 passed). Both were in progress while the branch changed, so individual later modules may have loaded the prototype. Separately ran the eight existing composition tests against the changed code and the new Garden regression in isolation, all passing. The archive comparisons and second browser captures used the prototype explicitly.
