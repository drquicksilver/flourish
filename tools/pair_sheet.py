#!/usr/bin/env python3
"""Draw words in flat black to one PNG, for judging letter shapes and spacing.

    pip install playwright && playwright install chromium
    python tools/pair_sheet.py "AV To Ty Qu/ra ro sz ff" sheet.png

Slashes start a new row. Hand drift is off, so two runs are comparable.
Pass --chrome PATH to use a browser you already have.
"""
import argparse
import base64
from pathlib import Path

from playwright.sync_api import sync_playwright

PAGE = Path(__file__).resolve().parent.parent / "index.html"
ANCHOR = "const paper=()=>"  # the page keeps its code in a block, so expose what we need

DRAW = """([rows, S]) => {
  const p = {...T.defaults(), drift: 0}, H = S * 13;
  const made = rows.map(r => r.map(t => T.perform(p, t, 50)));
  const c = document.createElement('canvas');
  c.width = Math.ceil(Math.max(...made.map(r => r.reduce((a, m) => a + (m.x1 - m.x0 + .6) * S, 20))));
  c.height = Math.ceil(rows.length * H);
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#111';
  made.forEach((r, j) => {
    let ox = 10;
    for (const m of r) {
      const X = v => ox + (v - m.x0) * S, Y = v => j * H + S * (9 - v);
      for (let q = 0; q < m.verts.length; q += 12) {
        x.beginPath();
        for (let k = 0; k < 3; k++) x[k ? 'lineTo' : 'moveTo'](X(m.verts[q + k * 4]), Y(m.verts[q + k * 4 + 1]));
        x.fill();
      }
      ox += (m.x1 - m.x0 + .6) * S;
    }
  });
  return c.toDataURL();
}"""


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("words")
    ap.add_argument("out", type=Path)
    ap.add_argument("--scale", type=float, default=14, help="pixels per nib width")
    ap.add_argument("--chrome", help="path to a Chrome or Chromium binary")
    a = ap.parse_args()

    html = PAGE.read_text(encoding="utf-8")
    if html.count(ANCHOR) != 1:
        raise SystemExit("index.html has changed: update ANCHOR in this script")
    html = html.replace(ANCHOR, "window.T={perform,defaults};" + ANCHOR)
    rows = [r.split() for r in a.words.split("/") if r.strip()]

    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=a.chrome)
        page = browser.new_page()
        page.route("**/fonts.g*/**", lambda r: r.abort())
        page.set_content(html, wait_until="domcontentloaded")
        png = page.evaluate(DRAW, [rows, a.scale]).split(",")[1]
        browser.close()
    a.out.write_bytes(base64.b64decode(png))
    print(a.out)


if __name__ == "__main__":
    main()
