# Flourish

A calligraphy prototype. It writes words with a simulated broad nib, then simulates the ink drying on the paper. The point is to watch it being written, not just to see the result.

**Try it:** https://drquicksilver.github.io/flourish/

It's plain JavaScript modules with no build step. Browsers won't load modules straight from disk, so run a small local server:

```
npm start        # then open http://127.0.0.1:8000
```

It needs WebGL 2. If the device can't run the ink simulation, it falls back to flat ink.

## What it does

- **Letters** are pen movements, not outlines. All 52 are built from shared parts (arch, bowl, tail, serif), so a slider reshapes whole families.
- **Seven hands.** Italic is written with a broad nib. Script is written with a pointed one: a hairline until it's pressed, and pressed on the way down.
- **Pen speed** comes from curvature: it slows on bends, nearly stops at reversals and needs distance to speed up.
- **Several inks** can share a sheet. Each cell knows how much of each ink it holds, and they travel and mix together. Four kinds behave differently. **Inks** are clear, so they take their colour from the paper and all but vanish on a dark one. **Pigments** such as vermilion and lapis hide part of the paper. **Metals** hide nearly all of it, and each has a shine of its own. **Lustres** such as pearl are clear plates that reflect one colour and let the rest through, so they are faint on white and bright on black.
- **Paper changes the shine.** A burnished sheet gives metal a clear flash, a rough one breaks it into sparks with bare pits between, ribs and reeds stripe it, and a thirsty one drinks the binder and leaves it dull.
- **Grains stay, dyes run.** On thirsty paper the water carries dye out of the stroke and leaves pigment and metal behind.
- **Drying shows.** Clear inks gain strength, iron gall goes on blackening after it is dry, and metal settles.
- **Two inks in one letter** come from things a scribe can do: carry one on each corner of the nib, take the second for each initial and let it run out into the first, or touch it into strokes that are still wet. Wet inks that meet mingle.
- **The nib** inks the exact area a flat edge sweeps. It can turn between strokes, which keeps crossbars light.
- **Ink** is a thin film on a grid. It levels, dries fastest at the edges, soaks into the paper, creeps along the fibres and runs low until the pen dips again.
- **Papers** differ in what they're made of, not just in colour. Each has a texture of its own and its own way of taking ink: it ribs on laid paper, stands on vellum, runs along the fibres of mulberry and papyrus, blooms on raw xuan, and creeps wherever foxed paper has lost its size. Indigo and black card are for metal inks. On them, the greens and reds an ornament brings with it become metals too.
- **Flourishes** are proposed as families of curves, thrown out if they come near other letters, then scored so that a few good ones survive.
- **Composition** (script): lines are centred, slide a little and close up until each sits in the gaps of the one above. All the flourishes are then chosen together, so none repeats and the piece stays balanced.
- **Ornaments** are drawn with the same pen, in up to three more inks. Each is tried at many places, angles and sizes, and goes where it fits a gap, faces outwards and keeps the sides even.
- **Spacing** is measured from the drawn shapes for each pair, so it follows slant, width and nib angle.

Settings A and B can be compared side by side. The blind test pits your speed settings against constant speed.

## Finding your way around

Everything above the line is pure: numbers in, numbers out, no browser needed.

| Module | What it does | Uses |
|---|---|---|
| `src/geometry.js` | Nib corners, convex hull, repeatable drift | |
| `src/settings.js` | Every slider, its limits and default; inks and papers | |
| `src/letters.js` | The letter forms, as pen strokes | geometry |
| `src/spacing.js` | The gap between any two letters, measured from their shapes | letters |
| `src/layout.js` | Letters into words, words into lines | spacing, script, deco, uncial, black, marks, both flourish modules, ornament |
| `src/flourish.js` | Where a stroke can be extended, and which extension to choose | geometry |
| `src/script.js` | The script hand: joined letters, pressure, and the spline behind its ovals | |
| `src/capitals.js` | Script's capitals, as the paths the pen follows | |
| `src/swash.js` | Script's flourishes, which may cross other strokes | script |
| `src/deco.js` | The deco hand: capitals in two sizes, their spacing, and drop lines | script |
| `src/uncial.js` | The uncial hand: round letters for a nib held nearly flat | geometry, script |
| `src/black.js` | Blackletter: textura small letters and ornate capitals | geometry, script, uncial |
| `src/plait.js` | Knotwork panels of any shape: a plait on a grid, with some crossings broken and rejoined | knot, geometry |
| `src/knot.js` | Knotwork: finds crossings and weaves loops over and under | |
| `src/roman.js` | Roman capitals with serifs | geometry, script, uncial |
| `src/book.js` | The book hand, and chancery, its slanted cousin | geometry, script, uncial |
| `src/ornament.js` | Sprigs, holly, deco corners, a knotted frame and filigree, and finding room for them | script, geometry |
| `src/shapes.js` | Geometric ornament: a shape round the words, such as a frame, a sunburst or a ring, and small solid things where lines meet | bands, plait |
| `src/bands.js` | The lines those shapes are drawn with, any of which can follow any path: three inks, a ribbon, a braid, beads, a key pattern | knot |
| `src/engraving.js` | The engraver's vocabulary: engine turning and rosettes, scallops, shells, swelled rules and hatched shadows | |
| `src/girih.js` | Star patterns, constructed from polygons by Hankin's method, ready for weaving | |
| `src/whiplash.js` | Art Nouveau: stems that travel together, part and whip back, and the flowers they lead to | script, engraving |
| `src/carry.js` | Carrying a letter's own stroke on into a flourish: where to leave it, steering, and easing the breadth of the line | geometry |
| `src/grown.js` | Letters that go on growing: a tail that becomes the border and a capital that flowers | whiplash |
| `src/another.js` | The next arrangement that can be told from this one | layout |
| `src/emblem.js` | Shields, coronets, laurels and scrolls, and cyphers of two or three letters laced together | script, engraving |
| `src/compose.js` | Whole arrangements: a plan, a theme, and chance decided by the arrangement number | everything that draws |
| `src/frames.js` | The more formal arrangements: a knotwork panel, a ruled frame, a looped wreath, filigree | sprigs, knotwork, plait |
| `src/figures.js` | Figures, punctuation and the ampersand, for every hand, and how they stand beside its letters | geometry, script |
| `src/tune.js` | Reads a typed tune | – |
| `src/music.js` | Music: ruling staves, spacing, and writing the notes in a copyist's order | tune, figures, script |
| `src/marks.js` | Accents and the other letters of European languages, made with each hand's own pen | script |
| `src/swashes.js` | Strokes of the letters that carry on: the bar of Th, long ascenders, tails | script |
| `src/nooks.js` | Arrangements that follow the outline of the words: tucked leaves, arrow rules, a briar, plumes | strokes |
| `src/knotwork.js` | Woven loops as pen strokes | knot |
| `src/sprigs.js` | What arrangements are made of: flowers, a vine for any path, meadow plants, visitors | plants, strokes |
| `src/pointed.js` | The pointed pen: how a line swells, and a sketch to collect strokes in | |
| `src/offhand.js` | Offhand flourishing: pressure, and fitting a drawing round the words so it grows from the last letter | geometry, the four below |
| `src/creatures.js` | Swan, swift, peacock, butterfly, koi and hummingbird | strokes |
| `src/plants.js` | Fern, blossom, olive branches, barley, roses and grapevine | strokes |
| `src/curios.js` | Heart, nautilus and wind rose | strokes |
| `src/borders.js` | Running loops, twists and lace, measured from the words | strokes |
| `src/rules.js` | Ruled ornaments that use the space beside short lines | script |
| `src/strokes.js` | Curves, places along them, and ways to swell | |
| `src/performance.js` | Pen speed, lifts and dips, and the ink outline | layout |
| `src/camera.js` | Which part of the sheet to show. Following is planned ahead, so it never has to chase the nib | nothing (it is given a performance) |
| `src/cards.js` | The set pieces | |
| `src/piece.js` | A piece as a document, and reading one back. The format is described in `pieces/README.md` | compose, state |
| `src/shelf.js` | The pieces kept in this browser | |
| `src/picture.js` | A small flat picture of a piece | settings |
| `src/state.js` | What's on the bench, and reading saved settings safely | settings |
| `src/trace.js` | The speed graph | |
| | | |
| `src/paper.js` | A texture for each kind of paper | browser |
| `src/tint.js` | The colour an ink comes to on a paper, for thumbnails and for advice | settings |
| `src/advice.js` | What to say about an ink on a paper | tint |
| `src/shaders.js` | Ink physics (`STEP`) and how it looks (`SHOW`) | |
| `src/sheet.js` | Runs the simulation and draws it | WebGL 2 |
| `src/controls.js` | Builds the buttons and sliders | browser |
| `src/app.js` | Joins it all together and plays it | browser |

Lengths are in nib widths, with the baseline at 0. The nib is taken to be 2 mm wide.

## Tests

```
npm install
npm test                                  # unit tests, a few seconds, no browser
npx playwright install chromium           # once
npm run test:browser                      # a minute or two
```

- **Unit tests** check properties rather than exact shapes, so you can redraw a letter without breaking them. For example, no two letters may collide at either end of the sliders, time never runs backwards, and the nib stays in view.
- **Browser tests** run the page and the real ink simulation in Chromium, then read the grid back. They check that the ink stays finite, stays near the strokes and dries.

Italic is also locked: a test compares it with a saved copy. If you change it on purpose, run `UPDATE_LOCK=1 npm test`.

Whether a letter is beautiful still needs an eye. `tools/pair-sheet.js` draws words to an SVG for that:

```
node tools/pair-sheet.js "AV To Ty Qu/ra ro sz ff" sheet.svg
```

`tools/paper-sheet.js` does the same for papers, with the real ink. Without a graphics card it takes about a minute for each:

```
node tools/paper-sheet.js out/ '{"text":"ink","close":7,"x":6,"y":3}' kozo xuan
node tools/paper-sheet.js out/ '{"inks":["gold","silver","peacock"]}' card
```

## Publishing

Every push to `main` runs both sets of tests. If they pass, `.github/workflows/ci.yml` publishes to GitHub Pages. Pull requests are tested but not published.

## Known weak spots

- Italic ignores pressure.
- Speeds and ink constants are tuned by eye, not measured.
- Hand drift is smoothed randomness, not variation with a cause.
- Gold's glint moves with the camera, not with a tilt of the device.
- Music has one voice to a stave and at most two staves. It has no words under the notes, grace notes or dynamics, and it can't be arranged with ornaments yet.
- ð, þ, @, # and letters with two marks, as in Vietnamese, can't be written yet. In script, a word all in capitals runs together, with or without accents.
- Italic flourishes never cross another stroke, though real ones often do, and round letters such as C, o and s don't get any.
- Feathering on blotting paper is limited by the grid.

## Reference

The lower-case bowls and tails follow Ludovico degli Arrighi, [*La Operina*](https://archive.org/details/laoperinadiludou00arri/page/n5) (Rome, 1522). Capital proportions and stroke order come from general knowledge of italic, not from a specific model.
