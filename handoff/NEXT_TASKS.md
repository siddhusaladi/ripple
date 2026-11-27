# Next Tasks (priority order)

Deadline: **Tuesday, December 1, 2026, 3:00 PM.**

## T0 Akshay: push, then fix the environment

- `git push origin main` (session-4 commits `4c049dc`, `465080a`, `af95878` and
  the docs commit are local only; the agent was not permitted to push).
- Free disk space or move the repo off the iCloud Desktop (CURRENT_STATE Risks),
  then `npm ci && npm test && npm run build` should take seconds.

## T1 Akshay: own the game layer (decided in session 4)

- Play every row of `handoff/MANUAL_PLAYTEST.md` and fill it in yourself.
- Read `src/game/TimelineController.ts` (`seek`, `step`, `ghostPose`,
  `poseIn`), `src/game/GameScene.ts` (`makeActor`, `place`), `src/ui/controls.ts`
  (scrubbing, keyboard), and `BUG_LOG.md` B4. Be able to explain why the ghost
  can never disagree with the headless original run (test "every ghost is the
  headless original run's state at that tick").
- Review the B4 design choice (Space = play/pause everywhere vs. blurring
  buttons after mouse clicks) and record your decision.
- **Acceptance:** checklist filled by a student; `OWNERSHIP.md` review column
  updated by Akshay himself.

## T2 Siddharth: review sessions 1–2 (engine) as before

- Play the game; read the engine; confirm D1–D7. Update `OWNERSHIP.md`.

## T3 Both: presentation

- Pick two decisions (★ D4, D5; D8 is a candidate for Akshay's slide).
- Debugging story: **B4** is now the strongest candidate (found by playing,
  failing check first, hypothesis tested in the live page, evidence committed).
- Fill EIDs/email in `docs/proposal-feedback.md`.
- ~6-slide PDF, every claim cites committed evidence; commit SHA on slide 1.

## T4 Polish (only if time remains)

- Measure layout at 1280×720, 1024×640, <900 px with Playwright and fix.
- Optional: add scrubbing/ghost checks to `scripts/browser_smoke.py`.
