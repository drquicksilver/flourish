# Flourish

A calligraphy prototype. It writes words with a simulated broad nib, then simulates the ink drying on the paper. The point is to watch it being written, not just to see the result.

**Try it:** https://drquicksilver.github.io/flourish/

It's one self-contained page with no build step. Open `index.html` in a browser with WebGL 2. If it can't run the ink simulation, it falls back to flat ink.

## What it does

- **Letters** are pen movements, not outlines. All 52 are built from shared parts (arch, bowl, tail, serif), so a slider reshapes whole families.
- **Pen speed** comes from curvature: it slows on bends, nearly stops at reversals and needs distance to speed up.
- **The nib** inks the exact area a flat edge sweeps. It can turn between strokes, which keeps crossbars light.
- **Ink** is a thin film on a grid. It levels, dries fastest at the edges, soaks into the paper, creeps along the fibres and runs low until the pen dips again.
- **Spacing** is measured from the drawn shapes for each pair, so it follows slant, width and nib angle.

Settings A and B can be compared side by side. The blind test pits your speed settings against constant speed.

## Finding your way around `index.html`

| Section | What to look for |
|---|---|
| Sliders and defaults | `SPEED`, `FORM`, `INK`, `LOOK` |
| Pair spacing | `shape`, `pairGap` |
| Letter shapes | `word`, with one entry per letter in `G` |
| Line breaks | `letters` |
| Timing, dips and nib outline | `perform` |
| Ink physics | the `STEP` shader |
| Ink and paper rendering | the `SHOW` shader |
| Simulation loop, camera, drawn pen | `class Sheet` |

Lengths are in nib widths, with the baseline at 0. The nib is taken to be 2 mm wide.

## Publishing

Every push to `main` publishes `index.html` to GitHub Pages, through `.github/workflows/pages.yml`.

## Checking letters and spacing

`tools/pair_sheet.py` draws words to a PNG:

```
pip install playwright && playwright install chromium
python tools/pair_sheet.py "AV To Ty Qu/ra ro sz ff" sheet.png
```

## Known weak spots

- Pressure isn't modelled.
- Speeds and ink constants are tuned by eye, not measured.
- Hand drift is smoothed randomness, not variation with a cause.
- Spaces between words are a fixed width.
- N and s look heavy, and the middle of k is clumsy.
- Vermilion behaves like a transparent dye. The real pigment is opaque.
- Feathering on blotting paper is limited by the grid.

## Reference

The lower-case bowls and tails follow Ludovico degli Arrighi, [*La Operina*](https://archive.org/details/laoperinadiludou00arri/page/n5) (Rome, 1522). Capital proportions and stroke order come from general knowledge of italic, not from a specific model.
