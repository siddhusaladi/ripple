# RIPPLE — Presentation Brief (facts for the ~6-slide PDF)

Every fact below comes from a committed file in the repository (path given).
Use only these facts on the slides. Where something must be filled in by the
students, it is marked **[FILL IN]**.

- Repository: https://github.com/siddhusaladi/ripple
- Final commit SHA for slide 1: **[FILL IN: `git rev-parse --short HEAD` on the final commit]**
- Course rule for the deck: important claims must be on the slides, each
  backed by committed evidence (`handoff/COURSE_REQUIREMENTS.md` §Final presentation).

### Required elements checklist (from `handoff/COURSE_REQUIREMENTS.md`)

Every item below must appear on a slide, as a short labeled line:

- Slide 1: names · both UT EIDs · repo URL · commit SHA · audience · demo
- Slide 2: starting code · libraries + versions · our components · agent's role ·
  each student's work · a check that fails at `start` and passes now
- Slides 3 and 4 (each decision): **Problem · Approach (selected) · Alternative ·
  Why (rationale) · Agent's task · Code · Measurement · Result · Follow-up**
- Slide 5 (debugging): Symptom · Investigation · Cause · Fix · Verification · Agent's role
- Slide 6: a real unsupported case · what the tests don't establish · how we'd extend

---

## Slide 1 — What we built

- **RIPPLE**: a browser pixel-art puzzle game about the butterfly effect. Each
  morning someone in Ripple Town is about to have an accident; the player
  changes one or two things in the world (retime a light, move a trash can,
  drop a crate) and replays the morning. (`README.md`)
- A **deterministic, headless TypeScript simulation** decides every outcome;
  Phaser only draws it. (`docs/architecture.md`, `handoff/DECISIONS.md` D5)
- Five-day campaign (Monday–Friday), star goals, hints, a plan view for
  reasoning, sounds and effects, laptop and phone layouts. (`README.md` §Days)
- Team: **Siddharth Saladi (EID ss229786)**, **Akshay Kondala (EID ask3596)**.
  (`docs/proposal-feedback.md` §6)
- Audience: **[CONFIRM]** players who like short, replayable logic puzzles; it
  runs in a desktop or phone browser with no install or account.
- Demo plan: Monday (watch the crash, retime the light, Maya survives), then
  Friday (read the plan view, solve with two changes on the first replay: ★★★ 🧠).
- Screenshots: `docs/evidence/screenshots/5-friday-plan-view-1280x720.png`
  (laptop, plan view), `6-friday-plan-view-phone-390x844.png` (phone),
  `2-original-accident.png` (Monday crash).

## Slide 2 — Contributions and starting point

- **Starting code:** GitHub's initial commit `6c8ae8b` (one-line README,
  `.gitignore`). Baseline tag **`start` = `9dcdf7d`**: puzzle data, types, the
  hand-derived spec, and 14 scenario tests; `runSimulation` threw "not
  implemented". (`docs/start-comparison.md`, `docs/external-sources.md`)
- **Fail → pass check:** `npm test -- tests/simulation/scenarios.test.ts`:
  at `start` **14 failed / 14, exit 1**
  (`docs/evidence/start-baseline-npm-test.txt`); now all pass
  (`docs/evidence/scenarios-passing-npm-test.txt`). The scenario test file is
  unchanged since `start` (`docs/start-comparison.md`).
- **Libraries (exact versions):** Phaser 3.90.0 (MIT), Vite 8.3.8, Vitest
  5.1.2, TypeScript 5.9.3, tsx 4.23.15, @types/node 22.20.7. Art: Kenney RPG
  Urban Pack 1.0 (CC0). Sounds: synthesized in code (no audio files).
  Playwright: verification only, not a dependency. (`docs/external-sources.md`)
- **Our components:** (1) deterministic simulation engine, `src/simulation/`
  — **owner Siddharth**; (2) game layer (playback, scrubbing, ghosts, plan
  view, controls, campaign UI), `src/game/`, `src/ui/` — **owner Akshay**;
  (3) campaign puzzles and data, `src/puzzles/`, `src/game/campaign.ts`.
  Both students reviewed all agent-written code (`handoff/OWNERSHIP.md`,
  session 8 in `handoff/SESSION_LOG.md`).
- **Agent's role:** Claude Code wrote most of the code under our direction.
  We wrote the specification and rejection criteria (no hardcoded outcomes, no
  edited test expectations, no nondeterminism in the simulation, no fabricated
  evidence; `handoff/AGENT_RULES.md`), directed each session, reviewed the
  results, and approved design changes (e.g. D9). Agent commits carry a
  Co-Authored-By trailer; every session is logged (`handoff/SESSION_LOG.md`).
- **Each student's work:** Siddharth — concept, Puzzle 001 scenarios and
  timings, simulation rules, rejection criteria; directed the engine and first
  frontend; approved D9 (engine change). Akshay — chose to own the game layer;
  directed the fun, deduction, UI, mobile and bug-fixing work; reported the
  hover bug from play; reviewed. (`handoff/OWNERSHIP.md`)
- **Scope vs. proposal:** daily puzzles became a fixed five-day campaign (no
  daily rotation); one change per object, two-change days added (D9).
  Simulation rules and the 14 original tests unchanged. (`README.md` §Scope changes)
- Tests now: **146 passing** (`npm test`).

## Slide 3 — Decision 1: D4 Test whole event chains, then prove the tests catch broken rules

- **Problem:** a test that only checks "survived: true" would pass for a
  hardcoded `if (edit === "trafficLight")` shortcut.
- **Selected:** scenario tests assert the whole chain: exact routes, waits,
  landmark ticks, collision node/tick/participants, deaths, end tick, outcome.
  Expected values come from a hand derivation written **before** the engine
  (`docs/puzzle-spec.md`); later levels too (`docs/campaign-spec.md`).
- **Alternatives:** outcome-only tests; snapshot tests recorded from the
  implementation (they would just confirm whatever the code does).
- **Why:** an outcome-only test passes for a hardcoded shortcut; a test that pins
  every event in the chain passes only if the general rules produce that chain,
  and expectations written before the engine cannot be fitted to the code.
- **Agent's task:** implement the engine to pass the pre-written tests without
  changing any expectation (rejection criterion 4).
- **Code:** `tests/simulation/scenarios.test.ts` (14 tests, unchanged since
  `start`), `tests/simulation/campaign-levels.test.ts`, derivations in
  `docs/puzzle-spec.md` and `docs/campaign-spec.md`.
- **Measurement (2026-12-01, 146-test suite):** we broke each core rule on
  purpose and ran the suite:

  | Rule broken | Tests failing |
  |---|---|
  | Cars ignore traffic lights | **41 of 146** |
  | Obstacles never block | **32 of 146** |
  | Collisions ignored | **41 of 146** |
  | Restored | 146 of 146 pass |

  (`docs/evidence/mutation-checks-2026-12-01.txt`)
- **Result / what it taught us:** under every mutation, **0** of the
  consistency tests failed (determinism, browser display = headless
  simulation, plan view = simulation). They prove consistency, not
  correctness; correctness rests on the hand-derived chain tests.
- **Follow-up:** when we added levels, the hand-derived tests caught an error
  in *our own* derivation (a dead pedestrian stays on the map per the rules);
  we corrected the expectation to the written rule, not to the code.
  (`docs/campaign-spec.md` §Derivation errors)

## Slide 4 — Decision 2: D10 The plan view shows intent, never outcomes

- **Problem:** with few options that described their own effect ("+2 steps"),
  players solved levels by trying each one. Goal: puzzles solved by reasoning,
  with many more combinations.
- **Selected:** before each replay, show only what is fixed at tick 0:
  everyone's planned route, a badge at each crossing point with the second
  each actor would arrive if nobody stopped (e.g. `Maya :15 · taxi :17 ·
  van :15`), and each light's green/red schedule second by second with a ▲ where
  each car first tries to cross. Never show waits, collisions, or outcomes.
  Lights on Tuesday, Wednesday and Friday became dials (+1 to +7 s); "?" clue
  signs on every map.
- **Alternatives:** (a) show the predicted outcome of the chosen changes (turns
  the puzzle into reading a result); (b) show nothing (guessing); (c) text
  hints only.
- **Why:** (a) and (b) are the two failure modes. Intent-only facts make every
  level solvable on paper: the derivations in `docs/campaign-spec.md` use exactly
  what the plan view shows. (`handoff/DECISIONS.md` D10)
- **Agent's task:** build `src/game/plan.ts` (pure TypeScript, tested) and the
  map/panel views; never run the morning forward in the plan view.
- **Code:** `src/game/plan.ts`, `src/ui/planLayer.ts`, `src/game/GameScene.ts`
  (route lines), `src/ui/controls.ts` (light strips, option chips); commit `012ceda`.
- **Evidence:**
  - `tests/game/plan.test.ts`: every light schedule shown equals the
    simulation's signal state **at every tick, for every option of every light
    in all five puzzles** — the plan view cannot contradict the engine.
  - Friday "Double Trouble": **105** two-change combinations, exactly **12**
    perfect, and no single change earns more than one star
    (`tests/game/campaign.test.ts`, derivation in `docs/campaign-spec.md`).
  - Hand-derived expectations for the new days: 39/39 tick-level tests and the
    12-of-105 count matched on the first run.
- **Result:** Friday solved on paper, then replayed once: ★★★ and the 🧠
  Planner badge (observed in Chrome). Screenshot 5 shows the plan view.
- **Follow-up:** a 🧠 Planner badge rewards three stars within a small number of
  replays (`src/game/campaign.ts` `par`), and a test checks that every day still
  has a three-star solution within its change limit (`tests/game/campaign.test.ts`).

## Slide 5 — Debugging story: B4 Space removed the player's change

- **Symptom:** the README says Space plays and pauses. Choose the trash can
  with its button, press Space: nothing plays and the change disappears.
- **How found:** by the agent playing the game in Chrome during verification;
  the browser smoke test never pressed a key.
- **Failing check first:** added a keyboard section to
  `scripts/browser_smoke.py`. Before any fix: **4 mismatches, exit 1**
  (`docs/evidence/b4-smoke-before-fix.txt`).
- **Investigation:** the keydown handler skipped Space when a button had focus
  and let the browser "click" that button. The last-clicked button was the
  trash-can option, and choosing the same option twice clears it. The skip had
  been added so Space on the *Play* button wouldn't toggle twice; it fixed that
  one button and broke all the others. Hypothesis: `preventDefault()` on Space's
  keydown stops the browser's click. Tested in the live page with a click
  counter: it stayed at 1. Confirmed.
- **Cause:** a keyboard shortcut that deferred to the browser's default button
  activation, which re-clicked whichever panel button had focus.
- **Fix:** Space always means play/pause and calls `preventDefault()`
  (`src/ui/controls.ts`); Enter still presses a focused button.
- **Verification:** smoke test passed twice
  (`docs/evidence/b4-smoke-after-fix.txt`) and by hand in Chrome.
- **Agent's role:** found it, wrote the failing check, ran the experiment,
  implemented the fix; we reviewed. (`handoff/BUG_LOG.md` B4)
- Backup stories: B9 (our fix for a hover bug caused a layout loop on phones;
  caught by a new check an hour later), B8 (first hypothesis wrong).

## Slide 6 — Limitations

- Routes are planned once at tick 0; nothing re-plans mid-run.
- Collisions are detected only when actors share a node at the end of a tick;
  two actors swapping across one edge in the same tick are not detected.
- At most one change per object per replay; five hand-made days, no daily
  rotation or level editor; progress is per browser.
- Our consistency tests show the UI matches the engine, **not** that the
  engine is right (D4 measurement above).
- Layout tested with emulated screen sizes and Chrome only; not on a real phone,
  Safari or Firefox.
- (`README.md` §Known limitations, `handoff/DECISIONS.md` D4)
- How we'd extend: a daily rotation over a validated puzzle catalog, obstacles
  that appear mid-run with re-routing, more kinds of changes
  (`handoff/PROJECT_SPEC.md` §Planned extensions).
