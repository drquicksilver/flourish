# For Zoë · Independent ornament

[Contact sheet](Mixed.jpg) • [A](A.png) • [B](B.png) • [C](C.png) • [D](D.png) • [E](E.png)

**Give each ornament a job.** The visitor belongs to the name, the sprig to the paper, and the rule to the greeting. Let a tap on a motif open its own choices. For small marks, expose a named action such as “Change upper right sprig”. Keep the stem, pigment and other roles when replacing the motif. To add another, choose a relationship from an empty space, for example “Beside Zoë” or “Above the greeting”. Preserve an explicit empty region through reflow. Avoid asking for a stacking order.

![Five studies and a touch example](Mixed.jpg)

A to B proves a local edit. C raises the name on a diagonal and omits the rule. An earlier sprig touched the diaeresis, so I lifted it. D separates Z from oë and anchors the divider beneath Z. That gives a striking initial at the cost of natural letter spacing. A is the strongest default. E retains all five assignments on portrait paper. The swan becomes small, so test its fine feathers on device before committing. If a pinned visitor cannot fit, offer a smaller visitor or a different anchor with a preview. Keep the original until accepted.

## Try the swap

From this folder run `python3 -m http.server 8125 --bind 127.0.0.1` and open http://127.0.0.1:8125/ locally. Tap the highlighted sprig or use the named action. Try Fern, Cancel, Fern again, Keep change and Undo. The prototype switches between A and B. C–E are authored examples of other fits. The browser control is an interaction study for a native context sheet.

## Evidence

Checked against main b16210a4e4163384429965d30627aace8b9040ba. The custom flat compositor uses perform for Chancery including the diaeresis, creatures.swan with an adapted standalone entry stroke, sprigs.grow for the plant and blade and swell for the custom divider. Role transforms, ink colors and flat contour rendering are study code. There is no general automatic collision solver or dry simulation here.

[Measurements](measurements.json) and [clearances](clearance.json) use 1001 × 715 units or the reverse, rendered at 2×. Each role was painted separately on transparency. The smallest distance between occupied pixel centres of distinct roles was 18.12 units. All five sheets kept the rightmost 30% of the bottom quarter blank. All four unchanged role PNGs in A and B matched byte for byte. The 14,562 altered pixels were inside the union of the two sprig masks. E retained A's role properties except bounds. These checks cover the depicted examples only.

## Reproduce

Use the detached engine checkout in [the previous study](../instrument/README.md) and npm ci at the review repo root. With Node, Playwright, Chromium at /usr/bin/chromium, Python, Pillow, NumPy, SciPy and Liberation fonts, run from this folder with ENGINE set to the absolute engine checkout path.

```sh
mkdir -p masks
node build.js "$ENGINE"
python check.py
sh test.sh
python sheet.py
```

The touch test uses the actual local browser entry at 402 × 874 with a 3× display. It writes the control capture to /tmp/control.png for the sheet. No physical iPhone or VoiceOver check.
