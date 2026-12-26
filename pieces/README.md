# Pieces

A piece is a small JSON document that says what was chosen: the words, the hand, the ink, the paper, the ornament and the pen. It doesn't say how to draw it. The set pieces are here, one to a file, and the bench saves and opens the same kind of document.

`secret.json` is a good one to look at first.

| Part               | What it holds                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `format`, `version` | `flourish-piece`, and the version of this layout. It changes only when the layout does                              |
| `drawing`          | The version of the drawing it was written with (see below)                                                          |
| `name`             | What to call it                                                                                                    |
| `words`            | The lines as they are broken. With `mayBreak`, a single line may be broken again to suit the page                    |
| `letters`          | The hand and its proportions                                                                                       |
| `ink`              | Up to three inks, how they are used together, and how the ink behaves                                               |
| `paper`            | The paper, how it takes the ink, and the light                                                                      |
| `ornament`         | What kind, and for an arrangement its plan, theme, lavishness and seed. A geometric one has a shape and a rule, which is the kind of line it is drawn with. The same seed always gives the same result    |
| `pen`              | How fast it moves, and where it slows down                                                                          |

Lengths are in widths of the nib, angles in degrees and speeds in millimetres a second. `null` means none.

## Music

If the hand is `music`, `words` holds one line with a tune in it, written much as in ABC notation. The clef, the key and the time come first, then a colon. An `&` begins a second stave:

    treble G 3/4: d2 GA Bc | d2 G2 G2 & bass: B,6 | G,6

The start of `src/tune.js` lists everything it understands. If there is a second ink, the staves are ruled in it.

## The rules

- Every choice is written out, so a piece doesn't depend on what the defaults are.
- A new setting must have a default that leaves older pieces as they were. A piece without it gets that default.
- Anything a reader doesn't know is ignored, and a value it can't use becomes the default. The bench says when that happens.
- When the layout itself has to change, `version` goes up, and `UPGRADES` in `src/piece.js` says how to bring an older one up to date.

## When the drawing changes

`drawn.json` has measurements of every set piece: its strokes, their total length, how long it takes to write and how far it reaches, on a sheet one and a half times as wide as it is high. The tests compare them with what the code draws now.

If a change to the drawing was meant, run `npm run pieces`. That updates the measurements and puts the number in `src/drawing.js` up by one, if any set piece is drawn differently from the same choices. A piece saved under an older number still opens, and the bench says that it may look a little different. The small picture kept with it shows how it was.

Another program that draws these pieces can use the same measurements to check itself.
