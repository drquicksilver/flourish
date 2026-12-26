# Flourish • A card worth keeping

Independent design review for Jules · 25 December 2026 · baseline `ad6dbe62e4118dcb807f8b5f2d0bb70dde057a50` · `review/design-20261225`

## What I'd ship first

Give the finished sheet its own margin and give the recipient a deliberate position. The engine already has convincing ink shapes and an unusually rich collection of small drawings. At greeting-card scale, another tiny creature often takes attention away from the name. The strongest change in this study is to reserve the centre for the message and spend the ornament budget at the ends.

## Five plans with one message

All are “Thank you / Alice”, arrangement 3, navy, unjoined. These baseline **Flat black** silhouettes isolate form. Blue guides are forced in this view even at zero pencil lines (`src/sheet.js:350–361`). The ink proofs below show the difference. Measurements come from [audit.txt](audit.txt). The share test reduces the desktop composition to 380 px wide, while print recomposes for landscape 7 × 5 inches at 300 ppi.

| Plan | Hand and theme | Nominal x-height at share width | Nearest ink to trim |
|---|---|---:|---:|
| Vine border | Script · Garden | 14.4 px | 1.52 mm |
| Crest | Deco · Water | 17.4 px | 2.10 mm |
| Pair | Italic · Sky | 17.2 px | 1.38 mm |
| Meadow | Book · Harvest | 17.5 px | 1.60 mm |
| From the words | Uncial · Garden | 19.2 px | 1.24 mm |

![Five plans plus the Christmas preset](plans.png)

Read across each row in table order. Christmas is the sixth, a comparison with a deliberately styled card.

### 1 · Protect the edge before adding more art

**Observed.** All five pass a geometric clipping check, yet none has even 3 mm to spare. In Sprout, a hummingbird and butterfly practically touch opposite edges, only eight desktop pixels on the tighter side. In Border, the ample space left and right disguises the tiny vertical clearance. The camera uses fixed nib-unit allowances (`src/performance.js:251–265`, `src/camera.js:8–12`, baseline lines). A long design shrinks those allowances along with the drawing.

**Try next.** Fit the entire dry piece inside a proportional inset for sharing, or a chosen physical inset for print. The studies use 90% of the current scale, including the final pullback. Orchard's 7 × 5 clearance rose from 0.95 to 9.74 mm, Marquee from 2.82 to 11.43 and Fizz from 1.11 to 9.89. This costs 10% of letter size. For dense borders, take that space back from the ornament first. The paper background can run to the edge.

### 2 · Make the recipient the anchor

**Observed.** In Pair the two large birds face a visual centre that the name misses. The first row's centre is 7 px right of page centre and Alice is 126 px left, a 44 px shift at share width. Italic lacks the centring flag used by the other hands (`src/layout.js:62–83,305–314`). Script can slide rows to nest them (`349–361`), a much smaller 22 px shift on Border. Book keeps both centres within 4 px of centre on Meadow, where the heavy, generous lower-case bowls hold up especially well. The tallest stalks on each side make a convincing enclosure.

**Try next.** Centre unjoined Italic in bilateral plans by the actual drawn row bounds before computing the ornament. Keep left alignment available for letters. Then try a second pass with the addressee 15–20% larger, recomputing pressure and ornament clearance. Today the line breaker sizes the longest line before it sees the decoration (`src/layout.js:283–302,371–373`). Compare on a short name and a double surname before making that a default.

### 3 · Choose one ornamental voice

**Observed.** Border's repeated round flower heads and central butterfly read as a continuous textile. The almost closed corners work. Inside, the equally fine sloping Script upstrokes compete with the vine. Crest's tall narrow capitals look good with the round O as relief, but the fish, two tiers of scrolls and a snail immediately over YOU overwhelm the little address. Pair adds a third bird and a dotted bee path to an already strong pair. Sprout's long fern is a beautiful underline on its own. Its repeating leaves make the small snail above YOU feel like punctuation. The visitor pass looks for free geometry after the plan is complete (`src/compose.js:484–517`). It has no semantic exclusion above short words.

**Try next.** Let a quiet setting suppress visitors and the lower echo first. Cap the crest relative to text width instead of relying on the current 260-unit wing allowance (`src/compose.js:269–301`). Use a single accent ink for a single purpose. Keep dense options for large printing. Surprise me already supplies variation (`src/app.js:411–416`). Include a quiet variation in the audition and judge at the final size.

### Lettering notes

[Winter’s Tale](winter-flat.png) makes excellent use of broad Uncial strokes. The knotted corners form four dark squares at small size, almost joining the ends of Winter’s. Thin the inner braid or open the corners. [Styles](styles-flat.png) has a much better correspondence between the stepped corner construction and the Deco stems. The drop-line shadows make the narrow counters of the first row shimmer at thumbnail size. I switched them off for Marquee. [Christmas](christmas-flat.png) lets the generous capital C and terminal loops do much of the framing. That loose rhythm is worth keeping. None of these observations requires joined writing.

## Three native alternatives

![Three 380 pixel cards side by side](editions.png)

Each specimen is a **Cards** button in the app. Select it, then use **Skip to the end** to see the dry result. The same designs are available under Ornaments. All marks are Flourish strokes including the leaves and rays. No font or overlaid illustration was used inside the cards. The sheet above uses the built-in colour fallback so the three silhouettes can be compared under identical conditions.

* **Orchard** uses two open branches to hold a thank-you between them. [First ink study](orchard-first-ink.png) split the phrase by word, gave the red half too much weight and brought the outer berries too close to the edge. [Second proof](orchard-second-fallback.png) opened up the margin. [Final geometry](orchard-fallback.png) carries a single teal stroke colour through both words, reserving claret for the berries. The leaves now start on the stem by distance along its curve. The stroke from the T and the returning y give movement without requiring joins.
* **Marquee** repeats the Deco M's upright rhythm as a stepped gate at each end. A small gold dot interrupts each long rule. The open sides and the taper at the corners keep it from looking like a box. This is the one I'd use for a title or invitation. [Full width](marquee-fallback.png)
* **Fizz** sets two radial bursts on a rising diagonal. A vermilion C opens onto smaller, rounded claret forms, with the two e counters carrying a horizontal beat through the middle. At small sizes the heavier Uncial sustains the word even if the little gold centres disappear. [Full width](fizz-fallback.png)

At 380 px the nominal x-heights are 21.0, 39.7 and 28.6 px respectively. The darkest 1st percentile in the centre 150 px against median top paper gives 4.61, 13.64 and 13.07 to 1 in the fallback. These are dark core measurements in linear sRGB. They say little about the faintest hairlines or metallic reflections. Compare the actual downsampled pictures before choosing a palette. There is no physical press proof or colour profile here.

### Reproduce from the review branch

Use Node 22+ and Chromium. Run from the checkout root. Set CHROME_PATH if Chromium is elsewhere. The server and browser launch locally. No external fonts are needed.

```sh
npm ci
npm start
# Separately, each check opens its own ephemeral server if needed
node design-review/buttons.js
node design-review/audit.js
node design-review/render.js flat border crest pair meadow sprout christmas winter styles
python design-review/proofs.py
```

The contact sheets require Pillow, NumPy and DejaVu Sans for the labels. The audit projects every swept nib triangle from perform() through frame(), using the app’s short and long sheet heights (`style.css:96–105`) and separately a 2100 × 1500 page. This tests geometry before diffusion, with no physical trimming or printer error. Times are nominal pen time and exclude drying. The five baseline samples change hand and theme together, so the differences are examples, not isolated estimates of a plan effect.

Prototype scope is deliberately limited to wide cards. `src/editions.js` is a separate pointed-pen drawing module. `src/state.js` and `src/ornament.js` register the three specimens. The fit factor in `src/performance.js` and `src/camera.js` applies only to those ornaments. Unlike the five stochastic plans these are fixed compositions with no theme or seed variations. Test very short words, multiline greetings, extreme settings and other inks before offering them as general plans. In particular, berry positions were tuned to one row. An export control and a row hierarchy editor are proposals only.

## First-round dry proofs

![Four established compositions and four design studies](settled.png)

Each is a settled Chromium WebGL capture, including actual deposition, diffusion and drying. Compare the metallic flecks in Marquee with the flat colour sample above. I would send **Orchard** at full width for a personal thank-you and **Fizz** for a chat thumbnail. The two generous e counters hold up even when the ray tips become tiny. The revised Orchard brings the phrase together but its delicate teal measures 4.42 to 1 in the dark core versus 13.79 for Fizz. Pair’s swift outline breaks up in this proof, which warrants checking at normal resolution before changing the drawing.

The browser harness set the local simulation budget to 5.5% of desktop for Pair, Grace, Crest and Meadow, 5% for the final Orchard and 9% for Marquee, Fizz and the original Orchard. The original Orchard preceded the camera inset. The four established cards used the fast pen and short drying controls below. Quality reductions are diagnostic only and affect fine details. They are absent from app code.

```sh
FAST=1 GRID=.055 node design-review/render.js ink pair graceful crest meadow
GRID=.05 node design-review/render.js ink orchard
GRID=.09 node design-review/render.js ink marquee fizz
```

## Second round • 26 December 2026 UTC

**I'd send Folio for a personal note.** At phone size, Alice reads first. The narrow rust line then explains the occasion, and a tiny terminal mark finishes the piece. This feels like somebody wrote to one person. **Quiet Pair** is the change I would take into the existing arrangements first. It makes the name easier to see without requiring anyone to choose a new hand.

### The most reusable experiment

Open an arrangement, try **A pair** or **Crest and scrolls**, then move **Quiet composition** to yes. It defaults to off. In the following colour fallback board every row keeps the same hand, text, seed and sheet shape. Look at where the eye goes after reading the first line.

![Original, first pass and revised Quiet](quiet.png)

| Recipe, 380 px wide | Original nominal x-height | First pass | Final | Pen time before → after |
|---|---:|---:|---:|---:|
| Thank you / Jo · Pair, Sky, Italic | 17.9 px | 17.0 px | 20.9 px | 185 → 67 s |
| Thank you / Alexandria · same | 18.3 px | 16.4 px | 20.2 px | 206 → 87 s |
| Happy / Birthday / Leo · Crest, Water, Deco | 30.0 px | 27.0 px | 57.3 px | 185 → 82 s |

The first pass removed incidental visitors and subordinate motifs, centred the actual row paths and allowed a 10% scale reduction for safety. Jo moved from 66 px left of centre onto the axis. But the birds and scrolls still determined the width. All three examples **lost letter size**.

The revision reduces each bird to 63% and removes the lateral crest scrolls. The fish becomes a single emblem. Leo's portrait changed the most because the scrolls had previously forced a wide composition onto an upright page. In the two Pair examples the nearest edge went from 4.1 and 2.9 px to 22.3 and 22.2 px. The small birds lose feather detail. At this size the silhouette and beak are what matter. For print I would keep both choices.

See [original pass](v1/metrics.txt), [revised pass](metrics.txt), [row alignment and scale](../src/dedications.js#L33-L58), [Crest](../src/compose.js#L269-L275), [Pair](../src/compose.js#L306-L321) and [visitor gate](../src/compose.js#L488). The other three plans get centring, the final inset and visitor suppression. They have no hand-tuned Quiet variations yet. An ornament emerging from a word can still carry the whole piece off-centre.

### Four different uses of the pen

![Four new settled ink cards](dedications.png)

* **Folio** sizes the greeting to 55% of the final row, including the nib. Place a slash before the recipient. [Alexandra in a portrait](name0-compare.png) shows the conditional side rules that appear only when the greeting is sufficiently short. The portrait has more air than the phone card needs. I would choose a landscape crop for this long name.
* **Jewel** sets an enlarged claret initial in an open gold bracket. The earlier closed A made Alice read as a badge followed by “lice”. Opening the edge and tightening the gap helps, as shown in [the same Alice test](rose0-compare.png). Rose has the most satisfying sweep because the R's leg nearly carries into the o. Best for one name. The scale jump can still divide a word.
* **Briar** leaves the top and right open. A five-petal flower begins the stroke and a smaller one ends it. Keeping the two words teal lets the fruit-coloured accents belong to the branch. The curved, uneven base prevents the leaves reading as a mechanical underline. The automatic wrap makes the phone version a compact two-line dedication.
* **Fiesta** hangs colour from one sagging line. One strong curve gathers the pennants and leaves the two broad o counters as the centre of attention. Raising the string gives the H space. The navy, vermilion and gold help separate the pennants from the lettering. I'd use this one for a group message.

![First and revised desktop proofs](revisions.png)

[Card recipes](../src/state.js#L22-L89) · [Letter transformations](../src/dedications.js#L33-L58) · [Native pointed-pen ornament paths](../src/dedications.js#L59-L142) · [Scaling the broad nib before convex hull construction](../src/performance.js#L220-L236). Each study is a Cards button and a selectable ornament. No font or raster artwork enters the ink path.

### Finish and verification

![Matching colour fallback and dry proofs with centre contrast ratios](ink-check.png)

The diagonal shifts across the A in Folio emphasize its crossed strokes. Jewel shows regular transverse bands on the R. On Fiesta the gold brightens almost to paper in the top left pennant. I would keep navy under the headline and use metal only on nonessential decoration. Briar's teal hairlines over the i and between the lower-case forms are fragile. Its high centre contrast is partly due to small dark patches. The [Quiet Leo dry portrait](leo-ink.png) also shows bands across the straight Deco stems that were absent in the [flat proof](tall1-compare.png).

The ratio under each sample compares the darkest first percentile of the centre 150 px with the median of the top four rows, using linear sRGB luminance. These describe the captured colour range. They cannot establish legibility thresholds.

**Reproduction.** Run from the repository root after npm ci. The 380 px ink canvases use the real app with saved controls, Whole sheet camera, Skip and a wait for aria-busy=false. The harness changes simulation budget in memory only. Folio gets 4.8% of the narrow 2M-cell cap, the other three 5.5%. Leo uses 6.5% with a 532 px CSS height, faster settings and a long pen load. Only the [colour fallback test](buttons.js) and [comparison harness](compare.js) mask the floating-point buffer extensions. They select the new buttons or adjust the actual Quiet slider. Baseline tests in the first section used desktop controls and a different frame.

```sh
node design-review/buttons.js jewel folio briar fiesta
WIDTH=380 node design-review/buttons.js folio jewel fiesta briar
node design-review/compare.js
node design-review/check.js
WIDTH=380 GRID=.048 node design-review/render.js ink folio
WIDTH=380 GRID=.055 node design-review/render.js ink jewel fiesta briar
WIDTH=380 HEIGHT=532 FAST=1 GRID=.065 node design-review/render.js ink leo
python design-review/second.py
node --test test/unit/{state,camera,deco,book,performance}.test.js
```

35 targeted unit tests passed in round two. The earlier full run during round one passed 153. All 18 new geometry cases passed finite vertex, monotone time, palette and pre-diffusion clipping checks, including three frame shapes per card. The composition checks cover a landscape 380 × 165 and a 380 × 532 portrait. On a 5 × 7 inch print, 380 × 532 corresponds to 76 points of measurement per inch. The tightest geometric margin on the four portrait studies was 22.5 px, about 7.5 mm. The portrait Fiesta leaves about 201 px above and below. It belongs in a wide frame. Full-resolution production ink, physical printing and all free-text combinations remain unverified.

**Limits.** The hero is the last laid-out row, so use explicit slashes. Auto-wrap can change the intended grouping. The geometry scales each stroke and the deposited nib area, while the animated pen illustration, pencil rules and follow-camera logic retain the original nominal metrics. The cards use Whole sheet for the proofs and no pencil rules. There is no general collision solver for these new studies. Joining was off throughout. These settings are review prototypes for the named card and frame combinations.

### A finish defect worth isolating before adding more gold

![Jewel at two speeds and with the stroke overlap suppressed](timing.png)

The bands on Jewel's R prompted a controlled test. These proofs hold the card, paper, view and 110,000-cell budget constant. In the straight stem at x = 106, y = 81…114, the red channel has dark local minima below 140 at y = 92 and 104 at 90 mm/s. At 45 mm/s these fall at 86, 92, 99, 105 and 111. Halving speed roughly halves the pitch. That is a strong reason to investigate the deposition cadence. The software proof does not establish how pronounced it is on hardware at normal resolution.

The simulation steps by at most 1/30 second and normally repaints up to three previous steps to avoid a seam ([sheet.js](../src/sheet.js#L165-L206)). Suppressing just this overlap in the test browser reduced the stem sample's red-channel standard deviation from 6.13 to 4.78, but bands remain. I would keep the current overlap until a normal-grid comparison has checked both dark bands and light seams. Next, compare 30 and 60 deposition steps per second at fixed pen speed, with the same paper and camera. The 45 mm/s version still stripes, so changing the card's tempo alone is a poor fix.

```sh
WIDTH=380 GRID=.055 TEMPO=45 node design-review/render.js ink jewel
WIDTH=380 GRID=.055 NO_OVERLAP=1 node design-review/render.js ink jewel
python design-review/second.py
```

Only the diagnostic harness alters the overlap, via a local browser route. The application uses its original simulation code.

### New on main during round two

[Main advanced to a05726b](https://github.com/drquicksilver/flourish/commit/a05726b86d4429ab73b8f6a6975c5f1a1e757e51). I tested its four additional Arrangements buttons on a separate unmodified archive. The review branch still descends from ad6dbe6. These four are native colour fallback screenshots, with no dry ink or integration test on that newer revision.

![Additional plans from the later main snapshot](late-main.png)

* **Ruled frame** is my pick from the new set. The stepped corners echo Olivia's Deco stems. The bird and flower interrupt the rule in two places, leaving a clear centre. At 380 × 220 the nominal letter height is 38.9 px, the largest here. Keep both interruptions.
* **Knotwork and vine** has a beautiful asymmetric initial panel. The little snail immediately above J reads as an accent, and the bird on the right competes with the short name. Try the panel with a single climbing vine. The new panel and Jewel offer two ways of allocating weight on the left. I'd first try fitting the real initial into the native panel.
* **Gold filigree** suits the dark angular hand. The two lower branches carry nearly the weight of the upper pair, squeezing Noel into a narrow waist. Reduce the lower branches to two terminals in a quiet setting.
* **Looped wreath** is the clearest alternative to Briar. Its ring is coherent at this size because the flowers interrupt the repeat. The high heart and low flower allow only about 6 px of pre-diffusion clearance at the closest edge. I'd increase the outer margin for trimming.

The new [hand-aware plan suggestions](https://github.com/drquicksilver/flourish/blob/a05726b86d4429ab73b8f6a6975c5f1a1e757e51/src/compose.js#L114-L129) already tackle hand matching. For the next trial, apply the quiet visitor gate after [both formal and other plans are drawn](https://github.com/drquicksilver/flourish/blob/a05726b86d4429ab73b8f6a6975c5f1a1e757e51/src/compose.js#L556-L565). Preserve the new hand suggestions. Recheck Meadow because its clumping changed. The earlier Meadow captures describe the common baseline only.

```sh
snapshot=$(mktemp -d)
git archive a05726b86d4429ab73b8f6a6975c5f1a1e757e51 | tar -x -C "$snapshot"
SNAPSHOT="$snapshot" WIDTH=380 node design-review/buttons.js panel filigree ruled looped
python design-review/second.py
```
