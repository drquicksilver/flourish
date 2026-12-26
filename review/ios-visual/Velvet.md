# Flourish for iPhone · Velvet

Open Directions.jpg, then Storyboard.jpg. Swipe through 01–06 in Files or Photos at full screen. From 05, jump to 07 for failure. All are static 402 × 874 pt studies at 3×. There are no active buttons.

## The decision

Velvet starts with the person. Paper catches the light against a dark cloth surface. The small gold spray opens like the fan of samples and returns above the finished piece. Keep it outside the artwork and out of exports. Specimen Book is better for browsing occasions but asks someone with a name already in mind to go hunting. Confetti makes discovery easy but competes with quieter inscriptions. Borrow its shuffle as an optional style action, always reversible. Keep the first screen calm.

## Native behavior to prototype

1. NavigationStack opens on recent work via My pieces or creates a local draft with New piece. New piece is always in thumb reach. Back saves edits. Done above the keyboard dismisses it. Use TextEditor with automatic replacements disabled. Preserve literal slashes, whitespace, case and newlines. Explain unsupported marks inline and require explicit edits. Frame opens a sheet with a ratio preview. Persist that ratio independently of rotation, keyboard or window size.
2. Recompose only the selected style. Keep sample text distinct from the named preview. While updating, show a placeholder labeled Preparing preview and disable Continue until geometry matches the latest revision. Use a horizontal ScrollView with button semantics, selected trait and a visible outline. Help explains the flat proof. The segmented Picker selects speed. Keep the flat preview unchanged since it cannot predict wet edges.
3. Freeze draft revision and frame. An optional pen trace can follow actual stroke positions during writing. Skip motion hides the trace without changing computation. Show indeterminate ProgressView and only report stages the engine confirms. Use Making ink if stages are unavailable. Show the labeled flat proof until dry pixels are ready. Cancel and back both stop work and retain the draft. Ignore stale completions and resume interrupted work only on request. Never substitute flat pixels for ink.
4. Save dry pixels and the corresponding document before claiming success. On storage failure retain the rendered image and offer Retry save. On render failure show 07. Tap the finished sheet for zoom. ShareLink or system activity sheet receives only the dry image. Dismissing sharing keeps the saved piece. Edit a copy duplicates its source. Done returns to My pieces.

## Materials and access

- Cloth #301629, raised control #45293C, text #FFF5ED, secondary #D7BFC9, primary #FFB6AF with cloth label, accent #EABD83. Remove grain and glow under Increase Contrast. Avoid using color alone to signal state.
- System serif large title 34–42, system body 17, headline 17–18, caption 12. Scale with text styles. Liberation substitutes in these drawings. Status bar, keyboard and controls are approximations. Use native equivalents. Insets 23, spacing 8/16/24, minimum target 44, primary height at least 56 with safeAreaInset. Allow labels to wrap.
- At compact heights or large Dynamic Type remove decorative space first. Scroll the editor above the keyboard, move style samples to a vertical list and replace segmented choices with named checkmark rows. Keep the entire paper fitted with a separate zoom view. Never scale down text to fit.
- VoiceOver example “Rose, Jewel, landscape, preview, flat ink.” Group the image, hide the spray and announce stage changes once. Read selected speed and style. Move focus to failure or saved heading. Reduce Motion uses a stationary stack and static proof with status text. Otherwise try a single 220 ms unfanning gesture and one completion haptic after save. These effects are proposals.

## Evidence and test

Read main c19244591d52ee912b2e31e540b278da82bde57c. Captures from drquicksilver/flourish review/design-20261225 at 103d526787d50066762b47493ddd2bca449b9cb3 under design-review. See second.py, render.js and timing.png. The *-phone files are flat previews. The *-ink files are simulated captures. Jewel slow is the 45 mm/s settled example at 380 × 220, enlarged here. These are existing specimens, not new high resolution exports. Ink lettering uses no UI type. Only the surrounding interface and decoration are new.

Rebuild from review/ios-visual on Linux with Pillow, NumPy, Liberation and DejaVu fonts using python make.py. Source PNGs are included. Visually checked rendered layouts and verified dimensions. No Xcode, hardware timing, VoiceOver session or usability trial. For a first test hand someone 01 and ask them to make Rose for a friend. Advance manually at taps. Ask which sheet is shareable at 03 and 05. Simulate failure and check whether they recover without retyping. On a native prototype test 320 pt width, largest type, rotation during drying and cancel just before completion. Compare exported bytes to the saved dry asset.
