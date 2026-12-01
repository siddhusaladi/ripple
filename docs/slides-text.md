# Slide text for the course template (6 slides)

One block per box of the Google Slides template ("Final project writeup template").
Replace `<SHA>` with the commit the slides describe. Evidence links have the form
`https://github.com/siddhusaladi/ripple/blob/<SHA>/<path>`. Every cited path is committed
(`git ls-files --error-unmatch PATH`). Text marked **[YOUR WORDS]** must come from you.

---

## Slide 1 — RIPPLE

**What we built:** A browser pixel-art puzzle about the butterfly effect. Change one or two
things in a small town (retime a light, move a trash can), replay the morning, and prevent an
accident. Five days, Monday–Friday. For players who like short logic puzzles; any desktop or
phone browser.

**Why we wanted to make it:** **[YOUR WORDS]** (suggestion: "We wanted puzzles you solve by
reasoning about cause and effect, which needed a deterministic, testable simulation underneath.")

**The demo:** Monday: watch the crash, retime the light, Maya survives. Friday: read the plan
view (routes and crossing times), solve it with two changes on the first replay: ★★★.

**Names and EIDs:** Siddharth Saladi (ss229786) · Akshay Kondala (ask3596)

**Repository / commit:** https://github.com/siddhusaladi/ripple · `<SHA>`

## Slide 2 — What we contributed

**Starting point:** GitHub's initial commit `6c8ae8b`; our baseline tag `start` = `9dcdf7d`
(puzzle data, spec, 14 scenario tests; simulation "not implemented"). Phaser 3.90.0, Vite
8.3.8, Vitest 5.1.2, TypeScript 5.9.3, tsx 4.23.15; Kenney RPG Urban Pack 1.0 (CC0).
Evidence: `docs/external-sources.md`, `docs/start-comparison.md`

**What we reused:** Phaser (drawing), Vite/Vitest/TypeScript (build and tests), Kenney art.

**Our changes:** the simulation engine (routes, lights, obstacles, collisions), the game layer
(playback, plan view, ghosts, controls), and a five-day campaign with hand-derived tests.
At `start` the scenario tests fail 14/14 (exit 1); now all pass.
Evidence: `docs/evidence/start-baseline-npm-test.txt`, `docs/evidence/scenarios-passing-npm-test.txt`

**Major components:** Puzzle data → headless Simulation → per-second snapshots → Timeline →
Phaser map + HTML panel. The browser only plays back what the simulation computed.
Evidence: `docs/architecture.md`

**Who did what:** Siddharth: concept, Puzzle 001 rules and scenarios, the engine; approved
the D9 engine change. Akshay: the game layer, campaign, plan view, UI, phone layout, bug
fixing. Claude Code wrote most code under our direction; we wrote the spec and rejection
criteria, reviewed all of it, and checked it with 146 tests and browser checks.
Evidence: `handoff/OWNERSHIP.md`

## Slide 3 — Decision 1: Test whole event chains, then prove the tests catch broken rules

**Choice and alternative:** Assert every event of each chain (routes, waits, crossing times,
collisions, outcome), from a hand derivation written before the engine. Alternatives:
outcome-only tests, or snapshots recorded from the code; both pass a hardcoded shortcut.

**Change:** We wrote the expectations first (`docs/puzzle-spec.md`) and asked the agent to
build the engine without changing any expectation. Later, a script breaks each rule on
purpose (`scripts/mutation_check.py`).

**Evidence and result:** Cars ignore lights: 41 of 146 tests fail. Obstacles never block:
32 of 146. Collisions ignored: 41 of 146. Restored: 146 pass. The consistency tests
(determinism, browser = engine) failed 0 times.

**Our response:** Kept it. Consistency is not correctness, so new levels were also derived by
hand first; the tests caught one error in our own derivation, fixed to the written rule.
Evidence: `docs/evidence/mutation-checks-2026-12-01.txt`, `docs/campaign-spec.md`

## Slide 4 — Decision 2: The plan view shows intent, never outcomes

**Choice and alternative:** Before each replay, show only what is fixed at the start:
routes, when each person and car would reach each crossing, and each light's schedule.
Alternatives: show the predicted outcome (no puzzle left) or show nothing (guessing).

**Change:** We asked the agent to build `src/game/plan.ts` (tested), crossing badges and
light strips, light dials (+1 to +7 s), and Friday, a two-change level.

**Evidence and result:** A test checks the schedule shown equals the simulation's lights at
every second, for every option, in all five puzzles. Friday: 105 two-change combinations,
12 perfect, no single change above one star. Solved on paper: ★★★ on the first replay.

**Our response:** Kept it; added a Planner badge for solving within a few replays and a test
that every day keeps a three-star solution.
Evidence: `tests/game/plan.test.ts`, `tests/game/campaign.test.ts`

## Slide 5 — Debugging story: Space removed the player's change

**Symptom:** Choose the trash can with its button, then press Space (the README's play key):
nothing plays and the change disappears. Reproduce: `npm run dev`, click Trash can, press Space.

**Finding the cause:** The key handler skipped Space when a button had focus, so the browser
"clicked" that button again, and choosing an option twice clears it. Experiment in the live
page: with `preventDefault()` on Space, a click counter stayed at 1.

**Fix:** Space always plays or pauses and calls `preventDefault()` (`src/ui/controls.ts`). The
agent found the bug while playing, wrote the failing check, ran the experiment and the fix;
we reviewed it.

**Check and result:** A new keyboard check in `scripts/browser_smoke.py`: before the fix
4 mismatches, exit 1; after, passed 2 of 2.
Evidence: `docs/evidence/b4-smoke-before-fix.txt`, `docs/evidence/b4-smoke-after-fix.txt`, `handoff/BUG_LOG.md`

## Slide 6 — What remains

**A case we cannot handle:** Two actors swapping across the same edge in one second are not
detected as a collision, and actors never re-plan if their way is blocked mid-run.

**What our checks do not establish:** That the rules themselves are right: the consistency
tests passed even with rules broken (slide 3). Correctness rests on our hand-derived
expectations. We tested in Chrome only, on emulated phone sizes.

**Next test or change:** Detect edge swaps, with a scenario test that fails without it; run
our browser checks on a real phone and in Safari; add a daily puzzle rotation.
Evidence: `README.md` §Known limitations
