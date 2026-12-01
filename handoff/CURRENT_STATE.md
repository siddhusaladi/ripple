# Current State

_Updated in session 8 (2026-11-30, Siddharth): records brought up to date
after both students' review. Code unchanged since session 7 (`7e1d646`).
Everything before session 8 is pushed to `origin/main`. Deadline: **Tuesday,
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
- **Tests:** `npm test` **146 passed / 146** (14 original scenario tests
  unchanged since `start`). `npm run build` passes. `scripts/browser_smoke.py`
  PASSED on Monday after session 7 (it now closes the intro modal with Escape).
- **Browser checks added in session 7** (optional, all exit non-zero on a problem;
  see README): `hover_check.py` (nothing moves on hover: 0 problems),
  `layout_check.py` (steady layout at 5 sizes × 5 days), `campaign_sweep.py`
  (all 163 options/combinations: browser = headless, 0 problems),
  `playback_check.py` (bubbles/banner inside the map, no canvas resize: 0 at
  desktop and phone), `fuzz_ui.py` (seeded random actions with invariants:
  seeds 1–12 at six sizes, about 5,000 actions, 0 problems).
- Session 8 re-checks (this Mac): `npm test` 146/146, `npm run build` OK,
  `browser_smoke.py` PASSED, `campaign_sweep.py` run (see SESSION_LOG).
- Agent checks in Chrome: all five days played; no console errors. Viewports
  checked with Playwright: 1440×900, 1280×720, 820×1180, 390×844, 844×390
  (no page errors; no sideways scroll on the phone).

## Incomplete

- **Review done (reported by Siddharth, session 8):** both students played the
  game and reviewed all agent-written code, and chose to keep it. D9 approved
  by Siddharth. Akshay filled in `MANUAL_PLAYTEST.md` on 2026-12-01
  (26 of 30 rows; phone rows not tried; feedback recorded there).
- Slides are not done. Both UT EIDs and contact emails are in `docs/proposal-feedback.md`.
- Mobile checked only with emulated viewports (including the end-of-run screen,
  B12); not on a real touch device; small map targets not tap-tested.
- No weekend level (menu shows "coming soon").

## Broken

Nothing known. Bugs B7–B12 (hover jitter, Phaser AudioContext warning, phone
layout loop, clue notes blocking signs, blinking hover outline, hidden result
in landscape) were found by these checks or by play and are fixed.

## Risks

- **Environment (Akshay's Mac):** the repo is on an iCloud-synced Desktop and
  the disk was ~100% full (2.1 GiB free on 2026-11-29). macOS evicts files
  (`dataless`), so `tsc`, `vite`, `vitest` and `git` can freeze for minutes.
  Agent sessions 5–7 worked from a clone outside iCloud and pushed from it.
  **Before the demo: free disk space, or clone to a non-synced folder.**
- Scope grew a lot in the last three days. Both students have reviewed it;
  each must be able to explain their own component at the presentation.
- Consistency tests ≠ correctness tests (D4). The campaign rests on the hand
  derivations in `docs/campaign-spec.md`.
