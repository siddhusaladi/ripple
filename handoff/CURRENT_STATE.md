# Current State

_Updated at the end of session 7 (2026-11-30, Akshay). Code and docs pushed to
`origin/main`; the last code commit is `ba82214`. Deadline: **Tuesday,
December 1, 2026, 3:00 PM**._

## Works (verified)

- **Campaign "One week in Ripple Town"**, five days (`src/game/campaign.ts`):
  Monday "The Intersection" (Puzzle 001, unchanged), Tuesday "The Second Car",
  Wednesday "Fender Bender", Thursday "Rush Hour" (2 changes), Friday "Double
  Trouble" (2 changes, 105 combinations, 12 perfect). Week menu, intro modal
  per day, cumulative star goals, hints, 🧠 Planner badge (three stars within
  par replays), progress in localStorage, `?level=N` to open a day.
- **Deduction tools (D10):** plan view (route lines and crossing-time badges,
  intent only; P toggles), light strips (green/red per second, ▲ where each car
  first tries to cross, hover preview), "?" clue signs, light dials (+1..+7 s).
- **Feel:** synthesized sounds (M mutes), crash shake/flash/sparks, confetti,
  slow motion before the moment of truth, speech bubbles, 7:00 AM clock, cyan
  and red ghosts of the original morning, timeline scrubbing and ←/→ steps.
- **Layout (session 7, D11):** playback bar (Play/Rewind/Reset, timeline,
  speed) directly under the map; wide screens fit the viewport with the panel
  scrolling on its own; portrait phones and tablets pin the map and playback
  bar at the top; short landscape screens go side by side; compact overlay
  text on small maps. Screenshots: `docs/evidence/screenshots/5-*.png`, `6-*.png`.
- **Tests:** `npm test` **145 passed / 145** (14 original scenario tests
  unchanged since `start`). `npm run build` passes. `scripts/browser_smoke.py`
  PASSED on Monday after session 7 (it now closes the intro modal with Escape).
- Agent checks in Chrome: all five days played; no console errors. Viewports
  checked with Playwright: 1440×900, 1280×720, 820×1180, 390×844, 844×390
  (no page errors; no sideways scroll on the phone).

## Incomplete

- **No student has reviewed sessions 4–7.** Akshay owns the game layer and
  must play it and be able to explain it (NEXT_TASKS T1).
  `MANUAL_PLAYTEST.md` is unfilled.
- **D9 changes the engine and PROJECT_SPEC (Siddharth's component); Siddharth
  has not confirmed it.**
- Slides, both UT EIDs, and the contact email are not done.
- Mobile not yet checked: the end-of-run screen on a phone, real touch devices
  (only emulated viewports), tapping small map targets.
- No weekend level (menu shows "coming soon").

## Broken

Nothing known.

## Risks

- **Environment (Akshay's Mac):** the repo is on an iCloud-synced Desktop and
  the disk was ~100% full (2.1 GiB free on 2026-11-29). macOS evicts files
  (`dataless`), so `tsc`, `vite`, `vitest` and `git` can freeze for minutes.
  Agent sessions 5–7 worked from a clone outside iCloud and pushed from it.
  **Before the demo: free disk space, or clone to a non-synced folder.**
- Scope grew a lot in the last three days. Everything is tested and pushed in
  small commits, but it only counts as the students' work once they review it.
- Consistency tests ≠ correctness tests (D4). The campaign rests on the hand
  derivations in `docs/campaign-spec.md`.
