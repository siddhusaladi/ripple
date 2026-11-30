# Bug Log

Real problems only, newest last. No simulation-logic bug has occurred: the
engine passed the pre-written scenario tests on its first run (`f95b807`).
B3 is the most substantial real bug so far and could serve as the slide 5
debugging story. If a better one comes up, record it in full.

---

## B1 Baseline failures reported as "skipped" instead of "failed" (test harness) — fixed

- **Symptom:** at the baseline, `npm test` printed `Tests 14 skipped (14)`
  and the file failed, which reads as if nothing had been tested.
- **Reproduction:** run `runSimulation` inside `beforeAll` while it throws.
- **Investigation:** the error was thrown once, in the hook; Vitest marks the
  tests in a describe block whose `beforeAll` throws as skipped.
- **Cause:** test structure, not the simulation.
- **Fix:** a `memo()` helper runs the simulation lazily inside each test, so
  each test fails on its own (`tests/simulation/helpers.ts`). This was fixed
  before the `start` commit `9dcdf7d`, which is why the baseline evidence
  shows `14 failed`.
- **Verification:** `docs/evidence/start-baseline-npm-test.txt`.
- **Agent role:** the agent noticed the output and made the change; Siddharth
  has not yet reviewed it.

## B2 Exit code missing from the first baseline evidence capture (tooling) — fixed

- **Symptom:** the captured baseline output ended with `exit code: ` (empty).
- **Cause:** the capture used bash's `PIPESTATUS`, but the shell was zsh.
- **Fix:** capture `$?` from an unpiped `npm test` run. The committed
  evidence shows `1`.

## B3 Control panel lagged behind clicks; browser smoke test failed (UI) — fixed

- **Symptom:** the first full run of `scripts/browser_smoke.py` (session 2)
  reported `FAILED: 2 mismatches` without saying what they were. After the
  script was changed to print them: `canvas click did not select the trash
  can: []` and `reset did not clear the selection`. Yet the trash-can replay
  in that same run succeeded, so the selection *had* reached the simulation.
- **Reproduction:** the buggy version was never committed; the bug was found
  and fixed before `8f91747`. To reproduce, delete the `this.render();` line in
  `Controls.command()`, run `npm run dev`, then run the smoke script. It
  reports the same 2 mismatches. Manually: click Reset and read
  `.object.selected` in the DOM synchronously; the old selection is still
  marked.
- **Investigation:**
  1. The script hid the failure details (a bug in the script itself); fixed
     it to print every mismatch.
  2. Both failing checks read the DOM immediately after an input. The
     simulation state was correct, so the stale part was the view.
  3. `Controls.render()` was only called from `GameScene.update()` through
     the `onFrame` hook, so the panel refreshed on Phaser's next animation
     frame, not when the player acted.
  4. Hypothesis test: render immediately after each panel command, with the
     smoke script unchanged. Predicted: Reset passes, but the canvas click
     still fails, because Phaser input is handled on its frame. **Actual:
     both passed.** The prediction was wrong for the canvas: Phaser 3.90
     dispatches pointer events synchronously from the DOM event, so
     `selectFromScene` had already run inside the click.
- **Cause:** the panel only refreshed from the render loop. This was harmless
  at 60 fps, but stale for one frame and indefinitely in a background tab,
  where `requestAnimationFrame` is paused.
- **Fix:** `Controls.command()` runs each player command and then calls
  `render()` immediately (`src/ui/controls.ts`), in commit `8f91747`.
- **Verification:** `scripts/browser_smoke.py` passed 3 consecutive runs on the
  dev server and once on the production build
  (`docs/evidence/browser-smoke-output.txt`).
- **Agent role:** the agent wrote the smoke script, found and fixed the
  script's silent-failure bug, formed and tested the hypothesis, and
  implemented the fix. **Student review pending.**

## B4 Space after choosing an object removed the edit instead of replaying (UI) — fixed

- **Found:** session 4 (2026-11-27, Akshay), while playing the game in Chrome
  (Claude-in-Chrome extension, real 1400 × 683 viewport) during the
  browser-verification pass. Not caught before: `scripts/browser_smoke.py`
  never pressed a key.
- **Symptom:** the README says "Space plays and pauses". Click the
  **Trash can** button, then press Space: nothing plays, the button loses its
  green "selected" border, and the story text goes back to "Pick one object to
  change". The edit was silently removed. First seen in a related form: after
  clicking the **1×** speed button, Space toggled the speed back instead of
  resuming playback.
- **Reproduction:** `npm run dev`, open the page, click the Trash can
  button (not the sprite), press Space. Observed in Chrome:
  `selected=[] tick=t = 0 s play-btn=▶ Replay`.
- **Failing check first:** added a keyboard section to
  `scripts/browser_smoke.py` (choose the trash can with its button → Space →
  expect "⏸ Pause" with the trash can still selected; click the speed button →
  Space → expect a pause and an unchanged speed). Before any fix it failed:
  `FAILED: 4 mismatches`, exit code 1
  (`docs/evidence/b4-smoke-before-fix.txt`). On the first attempt the script
  crashed with a 30 s timeout on the disabled Reset button instead of listing
  the mismatches, the same "hidden failure" problem as in B3. Fixed it to
  report a disabled Reset as a mismatch.
- **Investigation:**
  1. The model was right: the simulation result and the trash-can choice were
     both correct until Space was pressed. So the extra input came from the
     browser.
  2. `Controls` registered a window `keydown` handler that **returned early
     for Space when the target was a `BUTTON`** and let the browser's default
     happen. The browser's default for Space on a focused button is to click
     it. Clicking the panel button focused it, so Space "clicked" the Trash
     can button a second time, and `TimelineController.select` treats choosing
     the same edit twice as "clear it".
  3. Why the guard existed: without it, Space on a focused **Play** button
     would run the shortcut handler (play) *and* the button's click (pause),
     so nothing would happen. The guard fixed that one button and broke all the
     others (object buttons, speed, Rewind, Reset).
  4. Hypothesis: calling `preventDefault()` on Space's `keydown` stops the
     browser from clicking the focused button, so the handler can always own
     Space. Tested in the live page in Chrome (Claude-in-Chrome) with a
     capture-phase listener and a click counter on the Trash can button:
     after Space, `clicks` stayed at 1 (the mouse click only) and the trash can
     stayed selected. Confirmed.
- **Cause:** a keyboard shortcut that deferred to the browser's default
  button activation, which re-clicked whichever panel button had focus.
- **Fix:** the `keydown` handler now always handles Space: `preventDefault()`
  and then play/pause, ignoring auto-repeat (`src/ui/controls.ts`). Enter
  still activates a focused button for keyboard users.
- **Verification:** `scripts/browser_smoke.py` passed twice in a row after the
  fix (`docs/evidence/b4-smoke-after-fix.txt`, exit code 0). Also checked by
  hand in Chrome: Trash can button → Space → playing at t=2 with the trash can
  selected → Space → paused. `npm test` 52/52. Only Chrome was tested.
- **Agent role:** the agent found the bug while driving Chrome during the
  verification pass Akshay asked for, wrote the failing check, ran the
  experiment, and implemented the fix. The design choice, Space means
  play/pause everywhere as the README promised, was the agent's. The
  alternative was to blur panel buttons after mouse clicks, which keeps
  browser-standard Space activation for keyboard users. **Akshay's review is
  pending.**

## B5 Hint button did nothing: duplicate `data-el` key in the control panel (UI) — fixed

- **Found:** session 5 (2026-11-29, Akshay's session), checking the new
  campaign panel in Chrome. Clicking "💡 Hint" showed no hint, and the button
  kept its template text "💡 Hint" instead of "💡 Hint (0/3)".
- **Investigation:** read the DOM in the page: the hint list stayed hidden, and
  the timeline's small "drag or ←/→ to step" label was the element receiving
  hint updates. `Controls` builds a `data-el` → element map with a plain loop.
  The new button used `data-el="hint"`, a key already taken by that label
  (added in session 4), so the later element replaced the button in the map.
  The click listener and text updates went to the label.
- **Fix:** renamed the button to `data-el="hintButton"`, and `Controls` now
  throws on a duplicate `data-el` key, so this class of bug fails at load time
  (commit `b9edbe5`).
- **Verification:** in Chrome, two clicks gave "💡 Hint (2/3)" with two hints
  shown; the timeline label was unchanged. `npm test` 110/110.

## B6 Bike symbols painted on grass in new maps (rendering) — fixed

- **Found:** session 5, first screenshot of Tuesday's map: two bike icons on
  plain grass.
- **Cause:** `BIKE_SYMBOL_TILES` listed Puzzle 001's tile coordinates and
  `GameScene` drew them on every map regardless of the tile.
- **Fix:** draw a symbol only where the map character is bike path (`b`)
  (`b9edbe5`). Checked in Chrome on Tuesday and Thursday.

## B7 Panel jumped around when hovering option chips ("it spazzes") (UI) — fixed

- **Reported:** by Akshay while playing (session 7): "when I hover my mouse on
  something, it spazzes."
- **Measured:** wrote `scripts/hover_check.py`. It rests the mouse on every
  button, chip, link and clue sign, on all five days, at 1440×900, 1280×720 and
  1024×768, and records enter/leave events, element movement, and Chrome
  layout-shift entries. **62 problems, all option chips:** each hover caused a
  layout shift (0.002–0.005).
- **Cause:** hovering a chip previewed its description in the note line under
  the chips, which was hidden when empty (`display: none`). Showing it pushed
  everything below down a line; leaving pulled it back. Sweeping the mouse
  across chips made the panel jump up and down. With always-visible
  scrollbars (macOS with a mouse attached, Windows) the shift can also toggle
  the panel's scrollbar, which reflows the chips under the cursor and repeats
  (a flicker loop). Not reproduced here: this headless Chrome uses overlay
  scrollbars.
- **Fix (code, not tests):** the note is always present and exactly one line
  (ellipsis; full text in its tooltip); the panel reserves its scrollbar gutter
  (`scrollbar-gutter: stable`). Related: hover previews are mouse-only
  (`pointerType === "mouse"`; a touch "hover" used to leave a stale "Try:"
  preview after a tap); Phaser object hover ignores touch; leaving the canvas
  clears the map highlight (`gameout`); light strips rebuild only when their
  inputs change (they were rebuilt every tick during playback, making their
  tooltips blink).
- **Verification:** `scripts/hover_check.py`: **0 problems** (was 62). A
  map-hover check of all 28 objects and target spots on the five days: no
  highlight flicker, no layout shift, no highlight left stuck after leaving.

## B8 Console warning on every page load: "The AudioContext was not allowed to start" (audio) — fixed

- **Found:** session 7, by the new `scripts/campaign_sweep.py`, which plays all
  163 options and combinations through the UI and fails on any console
  warning. Outcomes: 0 mismatches. Browser problems: 5, the same warning once
  per day loaded.
- **First hypothesis (partly wrong):** my sound code created its AudioContext
  from the animation loop (first clock tick), outside a click. Changed `Sfx`
  to create the context inside the first click or key press (not Escape,
  which Chrome does not count as a gesture) and stay silent until then. Sweep
  again: **still 5 warnings**, so that was not the source.
- **Cause:** Phaser's own sound manager creates an AudioContext when the game
  boots, before any input, on every page load. RIPPLE never uses Phaser audio.
- **Fix:** `audio: { noAudio: true }` in the Phaser config (`src/main.ts`). The
  gesture unlock in `Sfx` stays (it is the correct pattern for our own sounds).
- **Verification:** sweep: 163 runs, 0 mismatches, **0 browser problems**. An
  instrumented page shows no AudioContext before input, none after Escape, one
  created by the first click, state `running` during playback, no warnings.

## B9 Map and Play button jittered on phones after tapping an option (layout loop) — fixed

- **Found:** session 7, by the playback check at 390×844: Playwright could not
  click Play ("element is not stable"). Introduced by the B7 fix (one-line
  notes), about an hour earlier; the phone screenshots before B7 were steady.
- **Measured:** sampled every animation frame after tapping a chip. The map
  area alternated between 374 and 486 px wide (wider than the 390 px screen)
  and 203/263 px tall every ~16 ms, in step with the panel's height; Play
  jumped 61 px. The canvas style changed only once, so the loop was CSS
  layout, not Phaser.
- **Cause:** on portrait screens the page is one grid column of `1fr`, whose
  minimum is the content's min-content width. The panel (no overflow clip on
  phones) contributes the width of its widest unbreakable line, and the B7
  note is `white-space: nowrap`. A long note widened the column, and the map
  with it; that changed the panel's height and the layout flipped back and
  forth.
- **Fix:** `grid-template-columns: minmax(0, 1fr)` on portrait screens and
  `min-width: 0` on the panel and option groups, so content can never widen
  the column; the note truncates as intended.
- **Verification:** new `scripts/layout_check.py` (5 sizes × 5 days, 30 frames
  after each tap): before the fix it could not even click (element not
  stable); after: stable at every size, on every day, no sideways scroll.
  Playback check at 390×844: 50 runs, 1754 samples, 0 problems. Sweep 163/163,
  hover check 0, smoke PASSED, `npm test` 145/145.

## B10 An open clue note blocked another clue sign (UI) — fixed

- **Found:** session 7, by `scripts/fuzz_ui.py` (seeded random player actions
  with invariant checks), seed 4 at 1280×720, Wednesday: three clicks on the
  second "?" sign timed out. Playwright's reason: the open note of another
  sign ("Rosa's garden path is the only way out…") intercepted the click.
- **Cause:** clue notes are children of their sign and caught pointer events;
  at some sizes an open note lies over a neighboring sign. Notes only closed
  from their own sign, so the other sign could not be opened.
- **Fix:** notes are click-through (`pointer-events: none`), and a click
  anywhere outside a clue sign closes open notes (`src/main.ts`).
- **Verification:** the same seed: 0 problems. Seeds 1–8 at 1440×900,
  1280×720, 1024×768, 820×1180, 390×844 and 844×390 (120–150 actions × 5 days
  each, about 3,600 actions): 0 problems.

## B11 Hovering a map object made its outline blink hard (UI) — fixed

- **Reported/related:** Akshay's "it spazzes when I hover". After B7 the page
  layout was steady, so the map itself was checked in real Chrome with zoomed
  captures a fraction of a second apart while resting the mouse on the trash
  can: the outline turned white and kept blinking from full to nearly
  invisible every 0.6 s. The target squares pulsed on a different 0.8 s rhythm.
- **Cause:** each outline had its own alpha tween (1 → 0.25, 600 ms, yoyo),
  meant to invite clicks at rest, and it kept running under the cursor and
  when selected.
- **Fix:** one shared slow pulse (1.4 s, alpha 0.45–0.95) computed per frame
  from the scene clock for every outline and target square (visual only);
  hovered or selected outlines and hovered squares stay steady at full
  alpha. Clue signs stop pulsing under the cursor.
- **Verification:** the same three captures now show a steady white outline;
  no console errors; DOM hover check 0, map hover check clean, layout check
  stable, smoke PASSED, `npm test` 145/145.

## B12 After a run on a phone held sideways, the result was scrolled out of sight (UI) — fixed

- **Found:** session 7, checking the end-of-run screen at phone sizes: in
  landscape the result box (title, stars, explanation, "Next") was at
  y = −658, above the visible part of the panel, because choosing options had
  scrolled the panel down. Only the banner on the map showed the outcome.
- **First fix (partly wrong):** `scrollIntoView` on the result. Landscape and
  portrait were fine, but on a 1280×720 laptop it also scrolled the **page**
  by 35 px (it scrolls every scrollable ancestor), moving the whole layout at
  the end of every run.
- **Fix:** `Controls.revealResult()` scrolls only the right container, and only
  if the result isn't already visible: the panel when it scrolls on its own
  (wide and landscape layouts), otherwise the page, below the pinned map on
  phones (`--sticky-h`, set from the pinned area's height; also used as
  `scroll-padding-top` so keyboard focus never lands under it).
- **Verification:** result top after a run: portrait 445 (pinned area ends at
  348), landscape 43, desktop 1280×720 and 1440×900 page scroll 0. Unit
  146/146, smoke PASSED, hover 0, layout stable, fuzz (phone, landscape) 0,
  sweep 163/163 with 0 problems.
