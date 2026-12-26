# A deterministic finish for Flourish cards

Follow-up to the [algorithms review](../README.md). Source baseline ad6dbe62e4118dcb807f8b5f2d0bb70dde057a50 plus the visitor search on this branch. This is a standalone browser experiment. It leaves the application and live animation unchanged.

## Recommendation

Keep playing the animated pen. For the send/print action, capture the exact text, options, seed, target aspect and **unmodified render model** at the time of the request. Build it once with perform at the desired aspect if the preview uses a different one. Render privately at a fixed simulation budget, with the whole-sheet camera and ruling disabled. Neither ambient frame cadence nor a previous slow playback should decide the result.

[finish()](final.js) takes a prepared model, its settings, and an output specification. It returns a PNG Blob, checkpoint measurements, grid dimensions and an explicit fallback flag. This is a proof for an engineer, with no download UI or automatic change to a user's card.

1. Advance from zero in 1/30 s steps to ceil(30 × model duration), plus the rounded-up playback hold of min(9, 2.5 + 1.4 × dry) seconds. A batch controls when to yield, never simulated time. This retains the existing speed, physical deposition, pigment exchange and edge drying. See src/app.js:104–107 and src/sheet.js:151–248.
2. Read the current float state once. Require positive pigment, finite nonnegative cells and a maximum of zero for film plus absorbed water. Exact zero is attainable because src/shaders.js:63 snaps both components below .004 to zero. Testing the peak catches tiny remaining wet areas that an average hides.
3. When wet, continue at the same step to the larger of the first hold and 2.4 × dry + 1 seconds past model end. This matches the active-region lifetime in src/sheet.js:160–185. Read again. Beyond this window the simulator stops visiting old regions. More time alone cannot guarantee a fully dry sheet.
4. If water survives, clear only R and B on colour attachment zero, once, using a channel mask. Mark this output as projected. Do not resume that sheet. This is an approximation to evaporation with no further migration. It leaves the film pigment and deposited pigment in their respective channels. Coverage and ink identities remain separate. Draw once at the requested pixel dimensions, with no nib or controls. Fail explicitly on missing simulation support, driver errors or invalid output.

Bounds chosen for this experiment are 12,000 ticks including drying, 3M nominal simulation cells, 9M output pixels, 4096 per output side, and up to 28 steps per yield. Refuse over-limit requests instead of silently truncating text, lowering quality or substituting flat ink. These are work limits, not a wall-clock guarantee. Model construction is upstream. A caller should expose cancellation and progress. GL operations already submitted cannot be cancelled by AbortSignal.

## Why the extra drying matters

Unjoined navy Hi uses a broad nib. Unjoined script Jo uses Garden / From the words, a fern, snail, butterfly, hummingbird and multiple inks. Both use tempo 90, pause .02, air 3 and aspect 1.5 for tractable software experiments. Ordinary cases use default water parameters. Stress cases use wet 2, soak 0, dry 12. Fixed-grid work counts are exact for these runs. Elapsed times include command submission, yielding, readback and validation on Chromium SwiftShader on a shared two-vCPU machine. Some runs overlap. No hardware GPU or handset measurement is implied.

| Card | First hold water / model-end water | Peak there | Passes through hold → finish | Time through hold + extra drying | Pigment change from model end to finish |
|---|---:|---:|---:|---:|---:|
| Hi | 0 / 1673 | 0 | 309 → 309 | 4.80 + 0 s | +0.002% |
| Hi stress | 3653 / 10100 | 1.288 | 336 → 951 | 5.58 + 9.61 s | −0.657% |
| Jo | 0 / 21.1 | 0 | 1158 → 1158 | 33.04 + 0 s | −0.000012% |
| Jo stress | 13.58 / 490.55 | 0.348 | 1185 → 1800 | 63.09 + 31.02 s | −0.013% |

[Raw measurements](measurements.jsonl) use Hi 227 × 168 and Jo 333 × 271. Counts are scissored updates, excluding inactive ticks. Model end includes the final pen lift. Water and pigment are sums of R+B and G+A respectively, compared within each grid. Times exclude output draws. All four finished at zero peak water without fallback. A regression guard allows 1% mass drift for these fixtures. It is an empirical tolerance, not a conservation law. Existing half-float transport and the moving update region permit small losses. No artificial pigment rescaling was applied.

**Rejected shortcut.** I forced the masked water clear at the first hold and compared the output against continued simulation. Readback found every G/A component and every ink-slot value unchanged by the clear, with both water channels exactly zero. The two ordinary images remained identical. Yet early projection on the saturated Hi leaves a heavy dark core where continued flow produces a paler centre and a sharp dark rim. The RGB RMSE between the projected and physically aged images is 12.32 on a 0–255 scale. 68,011 of 540,000 pixels change by more than eight levels in some channel. Stress Jo gives RMSE 0.162 and only 47 such pixels. A global average can hide local detail.

| First hold | Water clear at hold | Extended physical finish |
|---|---|---|
| [Wet Hi](wet-hi-play.png) | [Projected Hi](wet-hi-dry.png) | [Finished Hi](wet-hi-aged.png) |
| [Wet Jo](wet-jo-play.png) | [Projected Jo](wet-jo-dry.png) | [Finished Jo](wet-jo-aged.png) |

The comparison harness restores and checks the exact saved state before continuing. The standalone renderer never needs this restoration. The file suffix dry in the harness denotes the shortcut, aged denotes continued transport, and print denotes a separate output draw at 1800 × 1200.

## Print output

At the same 1800 × 1200 output size (6 × 4 inches at 300 ppi when placed at that size), compare [90k cells](jo-print.png) with [360k cells](fine-jo-print.png). In the rising stroke between the o and the bird, the darkest channel per column had a median of 69 vs 68, but its faintest column went from 172 to 71. The broken-looking spiral on the snail also improved. Use the finer version as a starting visual reference for Jo. The larger PNG alone cannot recover lost detail. This experiment controls pixel dimensions, not printer metadata.

The 360k proof reached zero peak water at tick 1169 on a 665 × 541 grid. It took 165 s including PNG encoding and concurrent work. The 90k run took 33 s for simulation plus 1.39 s for the print draw and data URL. These were separate harnesses and different load conditions. At 3M cells even one full state readback costs 48 MB. Production should cache a finished grid by model, paper, solver version and budget, then redraw different output sizes from it. Reduce peak water on the GPU before reading one value. For larger output, tile the final shading with identical world coordinates and overlapping edges for derivatives. Avoid independent simulation tiles without synchronized flow across boundaries.

[Proof log](proof.jsonl) and [image metrics](images.txt) confirm the ordinary Hi image repeated at batches 24 and 7. The separate 17-step proof at browser DPR 2 exactly matched the 24-step stress Hi aged reference at DPR 1, including every RGB pixel.

## Reproduce

Run from the branch root with Node 24, Chromium 156, Playwright from the lockfile, Python 3 with NumPy and Pillow. The browser tests serve the repository, load its home page with flat mode to avoid a second live simulation, and import the same perform and Sheet modules on that page. They exercise the new renderer directly. There is no export button on this branch.

```sh
npm ci
export CHROME_PATH=/usr/bin/chromium
node --test review/finish/policy.test.mjs
node review/finish/run.mjs hi wet-hi jo wet-jo repeat-hi > review/finish/measurements.jsonl
node review/finish/proof.mjs fine-jo-print proof-hi > review/finish/proof.jsonl
python review/finish/compare.py
```

The harness checks finite nonnegative state, ink-slot preservation and identical pigment components across forced projection. It also checks pixel repeatability on the same software renderer, requested PNG dimensions, drying and mass tolerance. The masked metrics in [compare.py](compare.py) count a pixel as ink when either image has a channel under 175. Treat pixel equality as a local regression test. Cross-driver MSAA, float precision and Canvas paper generation may differ.

**Limits.** The private canvas adapter compensates for Sheet.draw's DOM sizing. It assumes a stable DPR during the job and no ruling. For integration, give Sheet.draw explicit pixel dimensions and a fixed camera. The experiment assumes valid settings and an immutable model that fits the existing grid limits. Recheck texture dimensions and stroke coverage on very wide or tall cards. The moving wet rectangle can leave older regions frozen. Extended drying cannot fix those cells, which is why the fallback is reported. No actual printer, mobile device, hardware GPU, device colour profile or full 3M-cell print run was tested.
