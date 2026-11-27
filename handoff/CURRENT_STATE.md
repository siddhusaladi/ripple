# Current State

_Updated in session 4 (2026-11-27, Akshay). Last code commit: `af95878`.
**Not pushed to GitHub** (see Risks)._

## Works (verified this session)

- **Playable MVP** (`npm run dev`). Played by the agent in real Chrome
  (Claude-in-Chrome): original accident at t=12; traffic light → car waits
  12–14, Maya safe at 16, end 24; trash can → +4 detour, Maya crosses at 16,
  safe at 20, end 21; delivery crate → cyclist +3, side junction at 11, Maya
  still hit at 12, end 13. Rewind, Reset, R, Space, speed toggle, canvas
  click selection: all work. No console errors.
- **New in session 4 (Akshay's game-layer component):**
  - Timeline scrubbing (drag the track) and ←/→ one-tick stepping, once a run
    has started (`TimelineController.seek/step`, tested).
  - Ghosts of the original morning: cyan silhouettes where an actor's replay
    differs from the original; red when that actor died in the original
    (`TimelineController.ghostPose`, tested against the headless baseline).
  - HOME/CAFE name tags, an outcome banner over the map, compact panel, car
    drawn behind the stop line instead of on the crosswalk.
  - Bug B4 fixed (Space after choosing an object removed the edit).
- `npm test`: **64 passed / 64** in 8 files. `npm run build`: passes.
- `scripts/browser_smoke.py`: now also checks Space after button clicks.
  Before the B4 fix: 4 mismatches; after: passed (evidence in `docs/evidence/b4-*`).
- Start comparison re-run this session: `start` → 14 failed (exit 1); now 14/14.

## Incomplete

- **No student has played the session-4 features by hand.** Akshay must play
  them and be able to explain `seek/step/ghostPose` (`MANUAL_PLAYTEST.md`).
- Ownership must still be confirmed by both students in `OWNERSHIP.md`.
- Slide decisions not chosen; deck not started; EIDs/email still placeholders.
- Layout at 1280/1024 and below 900 px not measured (the extension could not
  resize the viewport; checked at 1400×683 and 1512×690 only).
- Daily puzzles: planned only.

## Broken

Nothing known in the code.

## Risks

- **Environment (Akshay's Mac):** the repo is on the iCloud-synced Desktop and
  the disk is 99% full, so macOS evicts files (3,000+ `dataless` files incl.
  `node_modules`). `tsc`, `vite`, `vitest` and `git status` stalled for minutes;
  `headless.test.ts` timed out (5 s) for this reason, then passed on rerun.
  **The live demo could stall.** Fix before Dec 1: free disk space, or clone
  the repo to a non-synced folder (e.g. `~/dev/ripple`) and run from there.
- Session-4 commits are only local until someone runs `git push`.
- Ownership (above).
