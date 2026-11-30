# Next Tasks (priority order)

Deadline: **Tuesday, December 1, 2026, 3:00 PM.** Most of what remains can
only be done by the students.

## T0 Environment (Akshay, 10 minutes, before anything else)

- Free disk space, or `git clone https://github.com/siddhusaladi/ripple ~/dev/ripple`
  and work there. Then `npm ci && npm test && npm run build` should take seconds.
  Run the demo from that copy.

## T1 Akshay: play it, review it, own it (game layer)

- Play all five days and fill in `handoff/MANUAL_PLAYTEST.md` yourself
  (rows 1–30), on a laptop and on a phone (same Wi-Fi: `npm run dev -- --host`).
- Read and be able to explain: `src/game/TimelineController.ts` (seek, step,
  ghostPose, timeScale, heading, selections), `src/game/plan.ts` (why it only
  shows intent), `src/game/campaign.ts` (cumulative stars, unlocking, par),
  `src/ui/controls.ts`, `src/game/GameScene.ts`, BUG_LOG B4–B12.
- Before the demo, re-run the browser checks listed in the README (smoke,
  hover, layout, sweep, playback, fuzz); all passed at `e24cfde`.
- Accept or change the agent's design choices (B4 Space handling, D8–D11,
  star rules) and record that in `DECISIONS.md`. Update `OWNERSHIP.md` yourself.

## T2 Siddharth: confirm D9 and the campaign puzzles

- D9 lets a replay change several objects (one change per object). It edits
  PROJECT_SPEC and `src/simulation/Simulation.ts`. Confirm or ask for changes.
- Spot-check `docs/campaign-spec.md` derivations against the rules.

## T3 Both: the ~6-slide PDF (see COURSE_REQUIREMENTS §Final presentation)

- Slide 1: names, both EIDs, repo URL, commit SHA, a screenshot
  (`docs/evidence/screenshots/5-*.png` laptop, `6-*.png` phone).
- Decisions: D4 and D5 (measured), D10 (plan view; agreement test) or D9.
- Debugging story: **B4** (found by playing, failing check first, fix verified;
  `docs/evidence/b4-*`).
- Fill EIDs and email in `docs/proposal-feedback.md`.

## T4 Optional (only if T0–T3 are done)

- Phone end-of-run screen and real-device touch check; larger tap targets for
  objects on small maps.
- A weekend level (design it test-first like `docs/campaign-spec.md`).
