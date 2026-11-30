# Current State

_Updated in session 6 (2026-11-29, Akshay). Pushed to `origin/main`; see
SESSION_LOG for the commit list._

## Works (verified this session)

- **Campaign "One week in Ripple Town"**: Monday (Puzzle 001, unchanged),
  Tuesday "The Second Car", Wednesday "Fender Bender", Thursday "Rush Hour"
  (two changes), Friday "Double Trouble" (two changes, 105 combinations).
- **Deduction tools (session 6, D10):** plan view (routes + crossing-time
  badges), light strips with arrival markers and option preview, clue signs,
  reasoning hints, light dials, 🧠 Planner badge. Week menu (title screen), intro card per day, three cumulative
  star goals, hints, best stars and unlocking saved in localStorage,
  "Next day" button. `?level=N` opens a day directly.
- **Feel:** synthesized sound (mute with M), crash shake/flash/sparks,
  confetti, slow motion before the moment of truth, speech bubbles from
  simulation events, 7:00 AM clock, cyan/red ghosts of the original morning,
  timeline scrubbing and ←/→ stepping.
- **Interaction:** several options per object (one button each), dim target
  squares on the map for obstacle placements, clicking an object cycles its
  options; up to N changes where a day allows it (D9).
- `npm test`: **145 passed / 145** (14 original scenario tests unchanged).
  `npm run build` passes. `scripts/browser_smoke.py` passes (Monday; it now
  opens `?level=1`).
- All four days were played by the agent in Chrome: the key outcomes in
  `docs/campaign-spec.md` showed up on screen, with no console errors.

## Incomplete

- **No student has played the campaign or reviewed session 4–5 code.**
  Akshay owns the game layer and must be able to explain it
  (NEXT_TASKS T1). `MANUAL_PLAYTEST.md` rows 1–22 are unfilled.
- **D9 (several changes per replay) changes PROJECT_SPEC and the engine
  (Siddharth's component); Siddharth has not confirmed it.**
- Weekend days are only a "coming soon" teaser.
- Slides, EIDs and email: still open.
- Layout checked at 1512 × 746 and 1400 × 683 viewports only.

## Broken

Nothing known.

## Risks

- **Environment (Akshay's Mac):** the repo is on an iCloud-synced Desktop and
  the disk was 100% full (2.1 GiB free) on 2026-11-29. macOS evicts files, so
  `tsc`, `vite`, `vitest` and `git` can freeze for minutes. Session 5 worked
  from a clone outside iCloud and pushed from there. **Before the demo: free
  disk space or clone the repo to a non-synced folder.**
- Scope grew a lot right before the deadline. Everything is tested and
  pushed in small commits, but the students must review it to own it.
- Consistency tests ≠ correctness tests (D4). New levels rest on the hand
  derivations in `docs/campaign-spec.md`.
