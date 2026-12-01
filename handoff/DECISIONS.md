# Decisions

Status values: **made** (implemented, with evidence), **planned** (agreed, not
yet implemented). For the slides, the students should choose two decisions
they own and can defend. Candidates are marked ★.

---

## D1 ★ Integer fixed-tick simulation with graph-based BFS routing — made

- **Problem:** chain reactions must be reproducible and explainable to the
  tick, independent of frame rate.
- **Selected:** integer ticks (1 tick = 1 s), one edge per tick, routes chosen
  by BFS over a mode-filtered graph with declaration-order tie-break.
- **Alternatives:** (a) continuous movement scaled by frame delta time;
  (b) per-NPC scripted waypoint lists.
- **Why:** (a) makes arrival times depend on the frame rate and float
  rounding. (b) cannot react to a blocked sidewalk without writing a second
  script for every edit, which is exactly the kind of per-object outcome the
  project forbids.
- **Agent asked to:** implement `NavGraph.shortestPath` and the tick loop per
  PROJECT_SPEC (session 1, Siddharth).
- **Code:** `src/simulation/NavGraph.ts`, `src/simulation/Simulation.ts` (`f95b807`).
- **Evidence:** the hand-derived reroutes (+4 pedestrian, +3 cyclist) come out
  of BFS and match the tests written at `start`.
  `tests/simulation/determinism.test.ts` runs each scenario 25× and the
  results are identical.
- **Result:** 14/14 scenario tests pass unchanged; determinism tests pass.
- **Follow-up:** routes are planned once at tick 0, so dynamic obstacles are a
  known limitation (see README).

## D2 Topology: one diagonal edge to allow a +3 detour — made

- **Problem:** the approved spec needs the cyclist's detour to be exactly +3
  segments. On a 4-connected grid every detour adds an even number of
  segments (x+y parity), so +3 cannot be built from grid edges alone.
- **Selected:** keep the approved timing and add one non-grid (diagonal) edge
  `b17_4 → b16_3` to the park trail.
- **Alternative:** change the spec to +2 or +4, which moves the side-junction
  tick from 11 to 10 or 12.
- **Why:** the spec says to adjust the world rather than an approved
  expectation where possible.
- **Code:** `src/puzzles/puzzle-001.json`; reasoning in `docs/puzzle-spec.md`.
- **Evidence:** Scenario 3 tests (side junction at 11) pass.

## D3 Data-driven actor kinds and one obstacle class — made

- **Problem:** pedestrian, car, and cyclist differ only in travel mode, signal
  obedience, and vulnerability; trash can and crate differ only in position.
- **Selected:** one `Actor` class plus a `KIND_TRAITS` table; one
  `MovableObstacle` class. `TrafficLight` and `MovableObstacle` share the
  `EditableObject` interface.
- **Alternative:** `Pedestrian`/`Car`/`Cyclist` and `TrashCan`/`DeliveryCrate`
  subclasses.
- **Why:** subclasses would be empty or near-duplicate. With data-driven
  traits, a new puzzle can add actors without new code.
- **Code:** `src/simulation/Actor.ts`, `src/simulation/objects.ts`.

## D4 ★ Test strategy: assert whole event chains, then check the tests catch broken rules — made

- **Problem:** a test that checks only "survived: true" would pass for a
  hardcoded `if (edit === "trafficLight")` shortcut.
- **Selected:** scenario tests assert exact routes (node lists), wait ticks,
  landmark entry ticks, collision node/tick/participants, deaths, end tick,
  and outcome. Expectations come from the hand derivation in
  `docs/puzzle-spec.md`, written before the engine.
- **Alternative:** final-outcome-only tests, or snapshot tests recorded from
  the implementation (which would just confirm whatever the code does).
- **Measurement (session 1):** we temporarily made cars ignore signals
  (`KIND_TRAITS.car.obeysSignals = false`) and ran the suite.
- **Result:** 4 tests failed (three Scenario 1 tests and the signal
  explanation test); 31 passed. With the rule restored: 35/35. An
  outcome-only Scenario 1 test would also have failed here, but it could not
  say whether the car waited at 12–14 or entered at 15.
- **Follow-up (session 2), same method on the other two core rules:**

  | Mutation | Tests failing (of 52) | Which |
  |---|---|---|
  | M1: cars ignore signals (session 1, 35-test suite) | 4 of 35 | Scenario 1 ×3, signal explanation |
  | M2: obstacles never block (`World.blockedNodes` → empty) | 9 | Scenario 2 ×3, Scenario 3 ×3, both affected explanations, headless demo |
  | M3: collisions ignored (`resolveCollisions` no-op) | 6 | Scenario 0 ×2, Scenario 3 collision, crate explanation, Node-run check, timeline end tick |

  Each rule is guarded by the tests of the scenarios that depend on it.
- **Re-measured on the 146-test suite (2026-12-01,
  `docs/evidence/mutation-checks-2026-12-01.txt`):** M1 cars ignore lights →
  **41 of 146** fail; M2 obstacles never block → **32 of 146**; M3 collisions
  ignored → **41 of 146**; restored → 146/146. Under all three, **0** of the
  consistency tests fail (determinism, browser pose = headless, plan view =
  simulation).
- **Chosen for the slides (decision 1; Siddharth's engine side).**
- **What this does not establish:** the determinism tests and the
  browser-vs-headless tests (`tests/game/timeline.test.ts`) passed under
  **every** mutation. They show consistency (same input → same output; the
  UI shows what the engine computed), not correctness. Correctness rests on
  the hand-derived scenario expectations.

## D5 ★ Simulation separated from Phaser; renderer plays back precomputed snapshots — made

- **Problem:** Phaser's update loop is frame-driven, and outcomes must not
  depend on it.
- **Selected:** run the whole simulation headlessly when Replay is pressed.
  The renderer interpolates between `snapshots[t]` and `snapshots[t+1]` for
  display only.
- **Alternative:** call `simulation.step()` from `GameScene.update()` on a
  timer.
- **Why:** the result (outcome, explanation, timeline markers) is known
  before playback, so the UI can show event markers on the timeline. Tests
  and the browser use the same code path, and playback speed cannot change
  outcomes.
- **Agent asked to (session 2):** build `TimelineController` (pure TS) and a
  `GameScene` that only reads it.
- **Code:** `src/game/TimelineController.ts`, `src/game/GameScene.ts`
  (`0219c51`, `8f91747`).
- **Evidence:** `tests/simulation/headless.test.ts` checks that simulation
  code has no Phaser/DOM/clock references and that the demo runs in a
  separate Node process. `tests/game/timeline.test.ts` checks that, for all
  four scenarios, the pose the scene draws at every tick equals the headless
  snapshot, and that frame steps of 5/16/33/250 ms and two playback speeds
  give byte-identical results. `scripts/browser_smoke.py` checks that the real
  browser shows the same four outcomes and end ticks as
  `npm run demo:headless`.
- **Result:** all pass. Playback speed is a UI toggle with no effect on
  outcomes.
- **Follow-up:** see the limitation recorded under D4. These tests prove the
  UI matches the engine, not that the engine is right.

## D6 Controls and text in the DOM, not drawn in Phaser — made

- **Problem:** the player needs buttons, a timeline, and several lines of
  explanation next to a 384 × 208 px pixel-art canvas.
- **Selected:** an HTML panel (`src/ui/controls.ts`) beside the canvas; Phaser
  draws only the world.
- **Alternative:** Phaser text and button objects inside the canvas.
- **Why:** text drawn into a small canvas and scaled up is blurry or
  oversized. DOM buttons get keyboard focus, hover, and disabled states for
  free, and Playwright can target them directly. Clicking objects in the
  canvas still works for players who prefer it.
- **Code:** `src/ui/controls.ts`, `src/ui/style.css`, `index.html` (`8f91747`).

## D7 Asset adaptation: rotated taxi, drawn signal lamp — made

- **Problem:** the Kenney pack's vehicles are front/back views only, and its
  traffic-light sprites have no separate red/green frames.
- **Selected:** rotate the 1 × 2 taxi sprite −90° so it reads as a top-down
  car heading east; draw the signal state as a colored circle on the pole,
  driven by `snapshots[t].signals`.
- **Alternative:** hand-draw new sprites, or use a different pack.
- **Why:** keeps one consistent, licensed art source. The light's color comes
  from simulation state, so it can never disagree with the car's behavior.
- **Code:** `src/game/sprites.ts`, `src/game/GameScene.ts`.

## D8 Scrubbing and ghosts read existing results; nothing is re-simulated — made (session 4, Akshay)

- **Problem:** players need to inspect the moment a chain reaction diverges
  and to see what the edit changed, without breaking D5 (UI never computes outcomes).
- **Selected:** `seek/step` only move the playhead over the precomputed
  `snapshots`; `ghostPose` reads the unedited `baseline` result the controller
  already holds. Scrubbing is allowed only after Play, so it cannot reveal an
  outcome early.
- **Alternatives:** re-run the simulation up to the scrubbed tick; or record a
  diff of routes and draw static path lines.
- **Why:** both results already exist as complete per-tick snapshots, so a
  lookup is exact and cheap, and the ghost is the headless original run by construction.
- **Code:** `src/game/TimelineController.ts` (`465080a`), `src/game/GameScene.ts`, `src/ui/controls.ts` (`af95878`).
- **Evidence:** 10 tests written first and failing
  (`docs/evidence/game-layer-tests-before-implementation.txt`), now passing,
  including "every ghost is the headless original run's state at that tick" and
  "scrubbing never changes the outcome".
- **Student status:** Akshay chose the features; he has not yet reviewed the code.

## D9 Several changes per replay (one per object), level-defined limit — made (session 5)

- **Problem:** with one edit and three listed options, Puzzle 001 is solved in
  three clicks. Harder levels need combinations: fixing one danger can create
  another, and the player must fix both.
- **Selected:** `runSimulation(puzzle, interventions)` accepts null, one
  intervention, or a list with at most one change per object. The engine sorts
  the list by object declaration order, so the player's click order cannot
  change the result. How many changes a level allows is a game rule
  (`TimelineController` `maxEdits`), not an engine rule.
- **Alternatives:** keep one edit and add more options per object (does not
  allow "fix A, which breaks B, then fix B"); allow several changes to the same
  object (ambiguous: which tile does the trash can end up on?).
- **Compatibility:** a single intervention means exactly what it meant before.
  The 14 scenario tests are unchanged and pass. `SimulationResult` gains
  `interventions`; `intervention` stays as the first one.
- **Code:** `src/simulation/Simulation.ts`, `src/simulation/index.ts`,
  `src/simulation/types.ts`, `src/simulation/report.ts`,
  `src/game/TimelineController.ts`.
- **Evidence:** `tests/simulation/multi-edit.test.ts` was written from a hand
  derivation (in the file header) and failed before the engine change
  (3 of 4); it passes now, including order independence.
- **Approval:** made under Akshay's free-rein instruction (2026-11-29).
  **Approved by Siddharth (engine owner) on 2026-11-30, session 8**, after
  both students reviewed the code. PROJECT_SPEC updated to match.

## D10 Plan view shows intent, never outcomes — made (session 6)

- **Problem:** with options that explained their own effect ("+2 steps") and
  few of them, players solved levels by trying each option. Akshay asked for
  puzzles solved by reasoning, with more combinations.
- **Selected:** before each replay, show what is fixed at tick 0: everyone's
  planned route, the time each would reach a crossing point if nobody stopped
  (route index), and every light's schedule second by second with the tick each
  car first tries to cross. Never show waits, collisions, or outcomes. Lights
  became dials (+1..+7 s), so the search space is large but every fact needed
  is on screen.
- **Alternatives:** (a) show the predicted outcome of the chosen changes
  (turns the puzzle into reading a result); (b) show nothing and rely on
  replays (guessing); (c) text hints only.
- **Why:** (a) and (b) are the two failure modes. Intent-only facts make every
  level solvable on paper: the derivations in `docs/campaign-spec.md` use
  exactly what the plan view shows.
- **Code:** `src/game/plan.ts`, `src/ui/planLayer.ts`, `src/game/GameScene.ts`
  (route lines), `src/ui/controls.ts` (strips, chips).
- **Evidence:** `tests/game/plan.test.ts`, including "every light schedule
  shown equals the simulation's signal state at every tick, for every option"
  (all lights in all five puzzles), so the plan view cannot contradict the
  engine. Friday: 105 combinations, 12 perfect, none of the 22 single changes
  above one star (`tests/game/campaign.test.ts`).
- **Approval:** agent-made under Akshay's request. Kept by both students
  after review (reported by Siddharth, 2026-11-30, session 8).
- **Chosen for the slides (decision 2; Akshay's game-layer side).**

## D11 Playback under the map; fit the screen; pin the map on phones — made (session 7)

- **Problem:** Play lived at the bottom of a long panel (off screen at
  1280×720), and phones scrolled sideways (page 523 px wide at 390 px).
- **Selected:** playback controls in a bar directly under the map; on wide
  screens the map is capped by the viewport height (same aspect, via a
  `--ratio` CSS variable) and the panel scrolls on its own; on portrait
  phones/tablets the map and playback bar stay pinned at the top while the
  options scroll; short landscape screens go side by side; overlay text
  shrinks on small maps (container queries).
- **Alternatives:** keep one long page and scroll (Play keeps disappearing);
  a separate mobile UI (twice the code, two days before the deadline).
- **Evidence:** Playwright measurements before/after at five viewports (see
  SESSION_LOG session 7) and `docs/evidence/screenshots/5-*.png`, `6-*.png`.
  Layout only: tests unchanged at 145/145; smoke test passes.
- **Code:** `index.html`, `src/ui/style.css`, `src/ui/controls.ts`, `src/main.ts` (`ba82214`).
- **Approval:** kept by both students after review (reported by Siddharth,
  2026-11-30, session 8).
