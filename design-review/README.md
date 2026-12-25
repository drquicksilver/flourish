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
