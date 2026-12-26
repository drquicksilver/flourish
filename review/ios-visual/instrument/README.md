# Flourish · How much control fits on a card?

**Keep one editable composition. Let people ask for a difference, then protect what they like.** Begin with the words. Offer three visibly different arrangements of those words. Tapping a line should offer “Make this stand out”, “Change hand” and “Change ink”. Put the less frequent controls in a sheet. Keep **Vary** and **Undo** within reach. A person can finish without ever learning about constraints.

[12 compositions](Range.jpg) · [First six](Range-1.jpg) · [Next six](Range-2.jpg) · [Four control views](Instrument.jpg) · [Size and alignment pairs](Pairs-1.jpg) · [Ink and ornament pairs](Pairs-2.jpg) · [Limits](Limits.jpg)

![12 proofs](Range.jpg)

These are 7 × 5 flat proofs. Every letter uses current Flourish pen geometry. No text in a card is set with a font. The compositor uses the same two semantic roles and the same drawing procedure in every example. Numbers are reproducible inputs in [recipes.json](recipes.json), never identifiers for special drawing code.

## What the comparison changed

- **Keep 02, 04 and 12 as the first three kinds of suggestion to test.** A large signature below a compact heading, a left edge anchored by a vine, and a single-line inscription have different silhouettes before you even notice the colors. Use them as examples of how far apart suggestions should be. Generate from the actual words.
- **01 is the safest start.** The recipient is prominent with two quiet counterweights. 05 is more ceremonial but the full frame and capitals reduce intimacy. In 06 the long diagonal feels playful, though the two lines can read as disconnected. Keep it discoverable. In 07 the tall Deco strokes and flower rails compete. Try lighter rails before adding more ink. The roses in 09 lose definition at phone size. Prefer stronger flowers there.
- **Do not spend a suggestion on a tiny change.** In 01 → 25 right alignment moves the name only 63 units on a 1,000-unit page. In 15 → 14 it moves about 205. Score alternatives by differences in line count, occupied area, relative widths, and role centres before considering pigment. Keep deliberate small changes in the sheet. This ranking is proposed, not implemented.
- **Pin the decision explicitly.** The test locks hierarchy, alignment, flow and fill under Layout. A border may still shrink the type. Say “Keep layout choices” and show that refit. A future “Keep this placement” command should instead reject ornaments that cannot fit. Never silently loosen a pin. If all axes are pinned, Vary is disabled.

## Controls and their cost

| Gesture or control | What it changes | Compare |
|---|---|---|
| Line breaks | Stack greeting and name, split greeting, stagger edges, or fit inline. Preserve word order. | 02, 06, 12 |
| Name size | Ratio of visible letter heights, independent of font metrics. Both roles refit together. | 01 → 15 |
| Fill the page | Fraction of the available rectangle used, with constant role ratio. | 01 → 13 |
| Alignment | Shared edge or opposing edges in Stair. Inline ignores this setting. | 15 → 14 |
| Hand | Replace only one role’s swept nib paths. Optical widths and therefore fit change. | 01 → 24 |
| Accent | Reassign one pigment to greeting, name or neither. Ornament color remains. | 01 → 16, 01 → 23 |
| Pigment family | Four coordinated samples map body, accent, foliage and metallic detail. Gold is never the text color. | Ink sheet |
| Position and density | Anchor flowers to paper regions. Set repeat count independently. Corners and border share a safe rectangle. | 01 → 17, 01 → 18 |

![Four comparisons](Pairs-1.jpg)
![Four more comparisons](Pairs-2.jpg)

The four families are starting points. For native iOS, long press a swatch or choose Edit pigment to expose Flourish inks by role. Keep the name-to-accent assignment when changing pigment family. Offer “Use for flowers too” so users can break that link. Preview a weak contrast combination and offer a darker body ink. The prototype uses flat display colors, without calibrated pigment or metallic simulation.

## Two pressure tests

![Edge cases](Limits.jpg)

**Jo.** 19 → 21 increases name height from 208 to 285 units without stretching the letters. The greeting loses about five units. Both choices work. Keep the original if a quiet treatment is pinned.

**Alexandria.** 20 → 22 takes the greeting from 66 to 163 units. The first option is below the prototype's 70-unit visual warning threshold, an aesthetic heuristic that needs device testing. Offer to reclaim margins, then reduce ornament, then relax emphasis. Preview the differences before applying. If flowers and emphasis are pinned, offer a different frame or an explicit line break. Never truncate or abbreviate the name. The illustrated repair changes several choices together and requires acceptance.

## Touch study

![Control views](Instrument.jpg)

[Layout](Layout.png) · [Ink](Ink.png) · [Ornament](Ornament.png) · [Vary](Vary.png)

These are 1206 × 2622 captures from the working interaction study. A native implementation should present one detented sheet with live paper above it. Keep an adjustable numeric VoiceOver value for each slider, a spoken pinned state and a non-gesture route to every change. At large type move the tabs to a menu and stack controls. Restore the whole pre-sheet state on Cancel. In this study controls apply immediately and Undo backs out an edit.

**Try it locally.** Check out review/ios-visual-20261226. From the repo root, create a separate detached checkout of the engine snapshot if needed.

```sh
git fetch origin b16210a4e4163384429965d30627aace8b9040ba
git worktree add --detach ../flourish-engine b16210a4e4163384429965d30627aace8b9040ba
npm ci
ENGINE="$(cd ../flourish-engine && pwd)"
cd review/ios-visual/instrument
node serve.js "$ENGINE"
```

Open http://127.0.0.1:8042/ locally. Pin Layout and Hand. Under Ink choose Thank you, then under Ornament choose Border. Tap Vary → Vary free choices. Observe that the name and hand survive while ink and the decorated margin change. Undo. Switch recipient to Alexandria after Reset. Open Study examples below the sheet to load any numbered proof. The local server reads only the prototype and engine JS modules. Nothing is published.

In another terminal in this folder, use the same absolute ENGINE path. Rebuild with Chromium at /usr/bin/chromium, Node, Playwright, Python, Pillow and Liberation fonts.

```sh
node run.js "$ENGINE"
node test.js
python plates.py
```

**Evidence.** The browser test taps the actual controls at 402 × 874 with 3× rendering, checks pinning, variation, undo and the long-name warning, checks all tabs for horizontal overflow at 320 × 568, and opens all 25 study examples via their buttons. All 25 canvas PNGs matched the reference captures in the test environment. The plate script checks wording, frame containment and separation of text rectangles, and checks the eight single-input pairs. See [measurements](bounds.json). These tests do not prove every ornament clears every possible shape.

**Scope.** Read main at b16210a. The prototype imports perform from src/performance.js plus grow, HEADS and blade from src/sprigs.js. It applies custom fit, flat stroke fills, decorative placement and pigment roles. The independent role fitting, live controls and deterministic variation cycle are review code. The engine’s full automatic composition, simulated drying, saving and sharing are outside this test. The message picker is limited to three recipients. The case of the source string is preserved even where a hand uses capital shapes. No hardware iPhone, Dynamic Type, VoiceOver or usability trial was available. The test harness exposes all axes for comparison. In the product, keep the sheet optional and put the proof first.
