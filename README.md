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
- **Pen speed** comes from curvature: it slows on bends, nearly stops at reversals and needs distance to speed up.
- **The nib** inks the exact area a flat edge sweeps. It can turn between strokes, which keeps crossbars light.
- **Ink** is a thin film on a grid. It levels, dries fastest at the edges, soaks into the paper, creeps along the fibres and runs low until the pen dips again.
- **Flourishes** are proposed as families of curves, thrown out if they come near other letters, then scored so that a few good ones survive.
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
| `src/layout.js` | Letters into words, words into lines | spacing, flourish |
| `src/flourish.js` | Where a stroke can be extended, and which extension to choose | geometry |
| `src/performance.js` | Pen speed, lifts and dips, and the ink outline | layout |
| `src/camera.js` | Which part of the sheet to show | performance |
| `src/state.js` | What's on the bench, and reading saved settings safely | settings |
| `src/trace.js` | The speed graph | |
| | | |
| `src/paper.js` | The paper texture | browser |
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

Whether a letter is beautiful still needs an eye. `tools/pair-sheet.js` draws words to an SVG for that:

```
node tools/pair-sheet.js "AV To Ty Qu/ra ro sz ff" sheet.svg
```

## Publishing

Every push to `main` runs both sets of tests. If they pass, `.github/workflows/ci.yml` publishes to GitHub Pages. Pull requests are tested but not published.

## Known weak spots

- Pressure isn't modelled.
- Speeds and ink constants are tuned by eye, not measured.
- Hand drift is smoothed randomness, not variation with a cause.
- Vermilion behaves like a transparent dye. The real pigment is opaque.
- Flourishes never cross another stroke, though real ones often do, and round letters such as C, o and s don't get any.
- Feathering on blotting paper is limited by the grid.

## Reference

The lower-case bowls and tails follow Ludovico degli Arrighi, [*La Operina*](https://archive.org/details/laoperinadiludou00arri/page/n5) (Rome, 1522). Capital proportions and stroke order come from general knowledge of italic, not from a specific model.
