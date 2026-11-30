# Ownership

Contributions are credited to the student who ran the session; agent-written
code is labeled as agent-assisted. A student **owns** a component only when
they directed it, reviewed it, and can explain it. Review status is recorded
honestly. Do not mark a review done on a student's behalf.

## Components

| Component | Files | Proposed owner | Written by | Student review |
|---|---|---|---|---|
| Puzzle 001 spec and simulation rules | `docs/puzzle-spec.md`, `handoff/PROJECT_SPEC.md` | Siddharth | Scenario expectations: Siddharth (project prompt). Topology and derivation: agent, session 1 | ✅ reviewed (Siddharth, 2026-11-30) |
| Simulation engine | `src/simulation/`, `src/puzzles/loadPuzzle.ts` | Siddharth | agent, session 1; D9 extension agent-assisted in session 5 (Akshay), approved by Siddharth | ✅ reviewed by both (2026-11-30) |
| Game layer: playback, Phaser scene, controls | `src/game/`, `src/ui/`, `src/main.ts` | **Akshay** (decided session 4; confirmed by both 2026-11-30) | agent, session 2 (Siddharth); additions agent-assisted in session 4 (Akshay): seek/step, ghosts, labels, banner, B4 fix | ✅ played and reviewed by both (2026-11-30) |
| Puzzle 002 + daily selection | (not written) | dropped as Akshay's component in session 4; remains a planned extension | — | — |
| Assets integration, evidence, presentation | `docs/`, `public/assets/` | shared | agent, sessions 1–7 | ✅ reviewed by both (2026-11-30) |

**Split (confirmed 2026-11-30):** Siddharth owns the simulation engine;
Akshay owns the game layer. Siddharth reported on 2026-11-30 (session 8) that both students played the game and reviewed all agent-written code, and want to keep it. Each student should still be able to
explain their own component in the presentation. The "Not yet reviewed"
notes in the session rows below describe the state when each session ended.

## By session

| Session | Student | Student's own work | Agent assistance |
|---|---|---|---|
| 1 (2026-11-25) | Siddharth | Wrote the project specification: concept, four scenarios and their timings, rules, rejection criteria. Ran the session; asked for a review checkpoint | Claude Code: scaffold, topology, derivation, engine, tests, demo, docs |
| 2 (2026-11-25) | Siddharth | Directed the frontend scope; provisionally approved D2 (diagonal trail) | Claude Code: review of session 1, TimelineController, GameScene, controls, asset integration, browser smoke test, mutation checks, B3 fix, handoff audit (`CLAUDE.md`, `COURSE_REQUIREMENTS.md`) |
| 4 (2026-11-27) | Akshay | Chose to own the game layer and approved the feature list (scrubbing, ghost, labels, layout). Ran the session | Claude Code: browser verification, B4 find/fix, seek/step/ghost (test-first), UI, docs. Akshay has **not yet** reviewed this code |
| 5 (2026-11-29) | Akshay | Asked for a much more fun game and gave the agent free rein; was away during the work | Claude Code: sounds/effects, speech bubbles, D9 multi-change engine extension, puzzles 002–004 and their derivations, campaign UI, B5/B6 fixes. **Not yet reviewed by either student** |
| 6 (2026-11-29) | Akshay | Asked for logic-based puzzles, clues in the world, and many more combinations | Claude Code: plan view (D10), light strips, clues, dials, Friday puzzle and derivation, Planner badge. **Not yet reviewed by either student** |
| 7 (2026-11-29/30) | Akshay | Asked for a UI cleanup and mobile support; played the game | Claude Code: responsive layout, playback bar, intro modal, panel cleanup, mobile layouts (D11), handoff. **Not yet reviewed by either student** |
| 8 (2026-11-30) | Siddharth | Reported that both students played and reviewed all agent code and chose to keep it; approved D9 | Claude Code: reviewed session 7 commits, updated stale handoff records |
