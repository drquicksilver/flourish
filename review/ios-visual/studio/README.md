# Flourish · The paper studio

[Contact sheet](Studio.jpg) · [402 × 874 pt screens at 3×](screens) · [First study](../Velvet.md)

Use the saved pieces as the cover of the book. Keep an immediate New piece button in reach. On first use, show one labeled sample above it. The cream surface, fine rules and serif headings come from Specimen Book. The first decision is still what to say. The paper holds its place while controls change below it.

## Walkthrough on iPhone

Open the individual PNGs at screen width. Advance manually at each tap. This is a static prototype.

1. [Home](screens/01-Home.png) → New piece opens [the studio with keyboard](screens/02-Words.png). The example has two lines, Thank you and Alice. Done dismisses the keyboard to [the same studio](screens/03-Studio.png). Edit returns focus. Back saves a draft with a visible Draft label. The middle dot in list titles is a display separator only.
2. Tap Write in ink immediately or open [Style](screens/04-Style.png), [Ink](screens/05-Ink.png) or [Frame](screens/06-Frame.png) in any order. Use a medium sheet with a custom detent below the proof. Each tap temporarily recomposes the same text. Cancel or swipe down restores the prior state. Done commits one undoable change. Store raw wording verbatim, including spaces and literal slashes. Store frame separately, fit without cropping and never let rotation alter it. Square is for sharing. Print ratios specify shape only, with no print resolution guarantee.
3. [Writing](screens/07-Writing.png) shows a real pen frame. Hide animation switches to the static proof while simulation continues. [Drying](screens/08-Drying.png) illustrates that choice later in the job. Only announce stages confirmed by the engine. Otherwise say “Making ink” with indeterminate progress. Cancellation keeps the draft and invalidates late callbacks.
4. [Finished](screens/09-Finished.png) appears after the dry asset and document are saved together. Share image opens the system share sheet with dry pixels only. Edit a copy preserves the original. Done returns to [My pieces](screens/10-Pieces.png). On [failure](screens/11-Retry.png), retry the frozen revision or return to editing. A storage failure should instead retain the dry result for another save attempt.
5. [Dark appearance](screens/12-Dark.png) changes the surrounding surfaces. Keep paper color constant.

## Native design notes

NavigationStack, searchable adaptive grid, multiline editor, UndoManager, sheet pickers and system activity view. Primary button 55 pt, margins 22 pt, minimum touch target 44 pt. Use system serif for 27–42 pt headings, system body 17 and secondary 15 with Dynamic Type. Drawings approximate iOS chrome and keyboard using Liberation fonts. Ivory #F6F2E9, evergreen #203832, iron red #9B3E26. Dark surface #19221F and accent #FFAC8F.

At larger sizes stack tools as labeled rows, use one column in the library, allow sheets to expand and scroll, and keep the editor visible above the keyboard. VoiceOver should read the exact message, frame, selected treatments and proof status. Announce state changes once. Reduce Motion starts with the static proof. Test at compact width and largest type, rotate during writing, force interruption and verify a canceled render never becomes shareable.

## Evidence and reproduction

The review branch includes the earlier graphic experiments. From its root run npm ci and node review/ios-visual/studio/capture.js with Chromium at /usr/bin/chromium to regenerate art. To rebuild just the screens, change to review/ios-visual/studio and run python press.py with Pillow, Liberation and DejaVu fonts installed.

The capture harness opens the repo entry point in Chromium, sets a 420 × 300 canvas at 2× and uses Folio from src/state.js. The legacy engine accepts Thank you / Alice as a line-break instruction. That syntax stays inside this capture harness. Pair and Crest come from design-review/cases.js. The three proof files deliberately invoke the flat color path. Writing uses the scrub control at 435 of 1000 and dry uses Skip followed by the settled canvas signal. Both ran with no fallback warning. SwiftShader grid budget was reduced to 6.5% for this study. These 840 × 600 captures are presentation references. Other library thumbnails come from design-review. Ink options beyond the selected pair, dates, save state and native interactions are illustrative.

| Flat preview | Writing | Dry result |
|---|---|---|
| ![Proof](folio-proof.png) | ![Pen](writing.png) | ![Dry](dry.png) |

Checked the captured art and static screens visually. No iPhone build, hardware timing, physical print, accessibility session or sharing test.
