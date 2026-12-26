# Skipping empty MSAA resolves

**Experimental only.** Keep the current application path. The [candidate patch](variant.patch) skips the deposit framebuffer clear and resolve whenever no step is deposited. It still runs every paper update, uses the identical wet rectangle, and replays the same three previous samples on deposit. src/shaders.js:25 clamps texture coordinates, so a single transparent texel can stand in for the empty nib. First allocation is lazy. No shader edits. The script applies the patch to stdout with GNU patch and serves it only to a local test page.

The previous Garden skip had 2,558 empty steps in 5,827. Two smaller actual WebGL workloads with a high fraction of lifts were used to isolate this opportunity. All comparisons below use Chromium 156, SwiftShader, Node 24.22.3, Playwright and the project page. No hardware GPU extrapolation.

| Fixture | Matched update rectangles | Baseline → candidate blits | Distinct bounds | Coverage above half at final checkpoint |
|---|---:|---:|---:|---:|
| Hi | 372 | 372 → 80 | 63 | 2,215 |
| i i, green and gold, bleed .9 | 401 | 401 → 43 | 22 | 1,450 |
| Jo, loaded navy and claret | 378 | 378 → 110 | 67 | 963 |

These counts include a backward scrub and replay. Fifteen thousand nominal cells per case. Observation times straddle selected lifts, seams, a slot transition and the finish. The entire front state, coverage and four pigment-slot channels are read at each checkpoint. The canvas PNG is also compared. Every scissor rectangle in sequence matched, including shrinking and re-expanding bounds. This is parity against the baseline, not proof that its wet bounds are correct.

**Mixed result.** [Original paired run](check.jsonl) had 31 of 33 checkpoints exactly equal. At 4.07977 s on i i, 34 state components and 21 slot components differed, peak absolute delta .02246. Coverage matched. The PNG differed again at 7.87977 s. The backward scrub and replay matched. [Original against itself](control.jsonl), [second paired run](repeat.jsonl) and [tick-aligned first finish](fixed.jsonl) all matched at their sampled times. The first run used the candidate locally and routed the reference from git. The repeat served the same candidate via Playwright interception. A lazy zero texture, an explicit shader uniform and skipping only after the final stroke all showed the same i i discrepancy during exploration. Resolving via a single-sample clear showed a mismatch on Hi. More frequent intermediate reads sometimes removed the discrepancy. This does not establish a driver bug or a unique cause. The patch stays outside the live renderer pending isolated GPU traces.

**Cost.** [Raw timing](bench.jsonl) compares original then candidate arrays. Warm each once, alternate ordering for five samples, grid already allocated. Time a full advance to end plus 3.9 s, synchronized by one RGBA float pixel read. No intervening display draws. For i at 85 × 140, median 528 → 493 ms (−6.6%). For Hi at 255 × 188, 2656 → 2534 ms (−4.6%). Individual samples overlap. The saved resolves are a small part of total measured work. A stronger near-term target is to reuse the verified finished simulation when only output dimensions change. That removes all repeated transport and avoids a new source of numerical disagreement.

From the repository root after npm ci, run the following. The test uses the original commit 6fcd3ee from local history. A strict run fails on any PNG or component mismatch. A check run logs discrepancies and keeps comparing. Fixed mode aligns the first two checkpoints to 30 Hz then scrubs and replays.

```sh
export CHROME_PATH=/usr/bin/chromium
node review/lifts/test.mjs control
node review/lifts/test.mjs check
node review/lifts/test.mjs fixed
node review/lifts/test.mjs strict
node review/lifts/test.mjs bench
```
