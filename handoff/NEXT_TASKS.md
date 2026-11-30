# Next Tasks (priority order)

Deadline: **Tuesday, December 1, 2026, 3:00 PM.**

## T0 Environment (Akshay, 10 minutes)

- Free disk space, or `git clone https://github.com/siddhusaladi/ripple ~/dev/ripple`
  and work there. Then `npm ci && npm test && npm run build` should take seconds.

## T1 Akshay: play it and own the game layer

- Play the whole week and fill in `handoff/MANUAL_PLAYTEST.md` yourself.
- Read and be able to explain: `src/game/TimelineController.ts` (seek, step,
  ghostPose, timeScale, heading, selections), `src/game/campaign.ts`
  (goals, cumulative stars, unlocking), `src/game/GameScene.ts`,
  `src/ui/controls.ts`, and BUG_LOG B4–B6.
- Review the agent's design choices: B4 (Space everywhere), D9, star rules.
  Record what you accept or change. Update `OWNERSHIP.md` yourself.

## T2 Siddharth: confirm D9 and the new puzzles

- D9 changes PROJECT_SPEC ("one modification per object per replay") and
  `src/simulation/Simulation.ts`. Confirm or ask for changes.
- Check `docs/campaign-spec.md` derivations against the rules.

## T3 Both: presentation

- Decisions: D4 and D5 (measured); D8/D9 are good candidates for Akshay's part.
- Debugging story: B4 (strongest: found by playing, failing check first).
  The campaign derivation error in `docs/campaign-spec.md` is a good
  "tests caught our mistake" example.
- EIDs/email in `docs/proposal-feedback.md`; ~6-slide PDF; commit SHA on slide 1.

## T4 Optional

- Friday: a fifth day (design it test-first like `docs/campaign-spec.md`).
- Layout check at 1280 × 720 and below 900 px.
