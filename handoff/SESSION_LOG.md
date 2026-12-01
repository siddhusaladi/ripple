# Session Log (append-only)

## Session 1 — 2026-11-25 — Siddharth (Claude Code, Opus 5.5)

**Starting point:** `6c8ae8b` (GitHub initial commit: README + .gitignore), clean, in sync with origin.

**Work:**
- `16a2415` Scaffold: npm, TypeScript 5.9.3 (strict), Vite 8.3.8, Phaser 3.90.0,
  Vitest 5.1.2, tsx; placeholder boot scene; agent rules; external sources.
- `9dcdf7d` (tag `start`) Puzzle 001 topology and objects (JSON), simulation
  types, hand derivation (`docs/puzzle-spec.md`), simulation rules
  (`PROJECT_SPEC.md`), 14 scenario tests. Stub `runSimulation` → 14 failed.
- `f95b807` Engine: NavGraph/BFS, TrafficLight, MovableObstacle, Actor, World,
  Simulation. 14/14 scenario tests pass with unchanged expectations.
- `320aa3d` loadPuzzle validation, report/explanations, headless demo,
  determinism/reset/validation/headless/report tests → 35/35.
- Docs commit: evidence files, architecture, start comparison, proposal
  feedback, all handoff files.

**Decisions:** D1–D5 in `DECISIONS.md`. Notable: the +3 cyclist detour needs a
diagonal edge (grid parity), so the approved timing was kept (D2).

**Tests:** `npm test` 35/35 passing; `npm run build` passing; ran the D4
check (disable signals → 4 failures, restore → 35/35).

**Bugs:** B1 and B2 (harness/tooling, minor). No simulation-logic bug yet.

**Not pushed.** Stopped at the review checkpoint before Milestone 4 (frontend),
at Siddharth's request.

**Remaining:** NEXT_TASKS T1–T6.

## Session 2 — 2026-11-25 — Siddharth (Claude Code, Opus 5.5)

**Starting point:** `a73aab6`, clean, in sync with origin (session 1 and the
`start` tag had been pushed by Siddharth).

**Review (phase 1):** grepped the engine for instance ids and tick literals;
it references only kind/type names, never `trash_can` etc. or tick numbers.
D2 accepted: `NavGraph` treats the diagonal edge like any other (no geometry
special-casing), and BFS produces the +3.

**Work:**
- `0219c51` TimelineController: pure-TS playback of precomputed results, plus
  tests including browser pose = headless snapshot at every tick → 49 tests.
- `8f91747` Phaser GameScene, DOM controls, Kenney RPG Urban Pack 1.0 (CC0,
  license checked in the archive), art-vs-graph test, browser smoke script,
  and evidence screenshots → 52 tests.
- Handoff-docs commit: `CLAUDE.md`, `COURSE_REQUIREMENTS.md`, updated state,
  tasks, decisions (D4 mutation table, D5 evidence, D6, D7), B3, ownership,
  README onboarding.

**Tests:** `npm test` 52/52; `npm run build` OK; browser smoke test passed 3×
on dev and 1× on the production build. Mutation checks: M2 (no obstacle
blocking) → 9 failures; M3 (no collisions) → 6 failures; restored → 52/52.

**Bugs:** B3 (panel lagging clicks, found by the smoke test). The smoke
script also initially hid its own failure details; fixed.

**Browser:** the Claude-in-Chrome extension was not connected, so
verification used Playwright with the installed Chrome (headless).

**Not pushed.** Remaining: NEXT_TASKS T0–T4.

## Session 3 (2026-11-26, Siddharth) — re-verification after usage limit

**Starting point:** `a736354`, clean, in sync with `origin/main`. Session 2 had
already been pushed, though `CURRENT_STATE.md` said it hadn't.

**Checks:** `npm ci && npm test` → 52/52 in 8 test files; `npm run build` OK;
`scripts/browser_smoke.py` on the dev server → PASSED (all four outcomes match
headless; no console errors). Screenshots went to a temp dir; committed
evidence was left unchanged.

**Doc fixes:** `CURRENT_STATE.md` (push status, 8 test files, not 9), T0 in
`NEXT_TASKS.md` (push already done). Added `handoff/MANUAL_PLAYTEST.md` for
the student playtest.

**No code changes.** Next: T0 manual playtest, then decide on the
ownership split before starting T2.

## Session 4 — 2026-11-27 — Akshay (Claude Code, Opus 5.5)

**Starting point:** `901a919`, clean, in sync with origin. `npm ci && npm test`
52/52, build OK (local Node 24.3.0, not 22; works).

**Ownership decision (Akshay):** Akshay owns the game layer and adds to it
(chosen over Puzzle 002 + daily picker).

**Verification:** played all four scenarios, Rewind/Reset/R/Space/speed and
canvas selection in real Chrome via Claude-in-Chrome. All outcomes match the
spec. Found B4. Re-ran the start comparison (14 failed at `start`, 14 pass now).

**Work:**
- `4c049dc` B4 fix + keyboard smoke check (fail-before/pass-after evidence).
- `465080a` `TimelineController.seek/step/ghostPose`, test-first (10 tests
  failed first: `docs/evidence/game-layer-tests-before-implementation.txt`).
- `af95878` scrubbing UI, arrow keys, ghosts, HOME/CAFE labels, banner,
  compact panel, car offset.
- Docs commit: handoff files, D8, MANUAL_PLAYTEST rows 12–15.

**Tests:** `npm test` 64/64; build OK; `scripts/browser_smoke.py` on the final UI: PASSED (exit 0).

**Environment problem:** the repo is on an iCloud-synced Desktop with the disk
99% full; evicted (`dataless`) files made tools stall for minutes. The agent
worked from a clone in its scratchpad and fast-forwarded the Desktop repo at
the end. `npx`/`npm run dev` also hung inside the agent sandbox; running
`node node_modules/vite/bin/vite.js` directly worked.

**Not pushed** (the agent's push was blocked by its permission system).
Next: NEXT_TASKS T0 (push, fix environment), then T1.

## Session 5 — 2026-11-29 — Akshay (Claude Code, Opus 5.5), agent alone

**Instruction (Akshay):** "make the game actually fun... free rein... frequent
commits and pushes." He was away during the work.

**Starting point:** `4714e02` (session 4 pushed at the start of this session).
Worked in a clone outside iCloud (see Risks) and pushed from it.

**Work (all pushed):**
- `48aabed` Game feel: synthesized sounds, shake/flash/sparks, confetti, slow
  motion, speech bubbles, clock.
- `ce3eee8` D9: several changes per replay (engine, hand-derived test failed
  first), several options per object, clickable target squares.
- `3821e2a` Puzzles 002–004 + campaign logic (stars, hints, unlocking).
  Hand-derived level tests: 15/16 matched first run; the 16th exposed a
  derivation error (documented in `docs/campaign-spec.md`).
- `b9edbe5` Campaign UI: week menu, intro cards, goals, hints, next day,
  per-character sprites, vehicle headings; fixed B5 and B6.
- Docs commit: campaign spec, README, handoff, bugs, playtest rows.

**Tests:** `npm test` 110/110; build OK; browser smoke test PASSED. All four
days played in Chrome by the agent; no console errors.

**Not done:** Friday level (designs tried were either one-change solvable or
repeats of Thursday; left as a teaser). No student review yet.

## Session 6 — 2026-11-29 — Akshay (Claude Code, Opus 5.5)

**Request (Akshay):** "more based on logical decisions instead of just random
guessing... leave hints around... a lot more advanced... more combinations."

**Work (pushed):** `012ceda` plan view (routes, crossing-time badges, light
strips with arrival markers; D10), clue signs, reasoning hints, neutral
option text, light dials (+1..+7 s) on Tuesday and Wednesday, Friday
"Double Trouble" (two changes, 105 combinations, 12 perfect), 🧠 Planner
badge. Docs commit: campaign-spec additions, D10, README, handoff.

**Tests:** `npm test` 145/145 (hand-derived: 39/39 level tests and the 12-of-105
count matched on the first run; one unlocking expectation updated because a
fifth day now exists). Smoke test PASSED. Friday solved in Chrome with
A +6 s / B +6 s on the first replay: ★★★ and 🧠, no console errors.

## Session 7 — 2026-11-29/30 — Akshay (Claude Code, Opus 5.5)

**Request (Akshay):** "Clean up the UI... frequent commits... then optimize
for mobile view." Later: play it; write a proper handoff.

**Measured first** (Playwright, five viewports): at 1280×720 Play was off
screen (y=760); at 390×844 the page was 523 px wide (sideways scroll); the
plan badges drew on top of the intro card; the intro overflowed a phone-sized
map; light dials wrapped; every option repeated "Unchanged.".

**Work:** `ba82214` playback bar under the map, fit-to-screen layout with an
independently scrolling panel, intro modal, panel cleanup, portrait-phone
layout with the map pinned on top, short-landscape side-by-side layout,
compact overlay text and initials in badges on small maps, clue notes that stay
inside the map, larger touch targets; style.css rewritten as one file;
smoke test closes the intro with Escape. Docs commit: this handoff, D11,
two evidence screenshots.

**Tests:** `npm test` 145/145; build OK; smoke test PASSED; after the change
the five viewports show no sideways scroll and Play on screen (1280×720:
y=544; 390×844: y=291).

**Process note:** the first commit attempt was skipped because the smoke test
failed (the new intro modal covered the page); fixed the script, then
committed. The connection dropped once; nothing was lost.

### Session 7, continued (2026-11-30): bug-hunting pass

**Request (Akshay):** "when I hover my mouse on something, it spazzes... spend
a good amount of time ironing out any of these bugs, must be flawless."

**Method:** measure first, then fix, then re-measure; one commit per bug.
New scripts: `hover_check.py`, `layout_check.py`, `campaign_sweep.py` (+
`expected-runs.ts`), `playback_check.py`, `fuzz_ui.py`.

**Bugs fixed (BUG_LOG):** B7 `878d087` hover layout shift (62 → 0); B8
`e152169` Phaser AudioContext warning (first hypothesis wrong); `62215b8`
shortcuts behind dialogs, clipped edge bubbles, svh sizing; `20be0c4`
measured bubble placement; B9 `de5b4bb` phone layout loop (introduced by the
B7 fix, caught by the playback check); B10 `b987cef` clue note blocking a
sign (found by the fuzzer); B11 `ada9aac` blinking hover outline (seen in
real Chrome); `72651ab` "The cyclist and The taxi" text; B12 `2fe9c66` hidden
result in landscape (first fix scrolled the whole page; corrected).

**Final checks:** `npm test` 146/146, smoke PASSED, hover 0, layout stable,
sweep 163 runs 0 mismatches 0 problems, playback 0 (desktop, phone), fuzz
seeds 1–12 at six sizes 0 problems.

**Not covered:** real touch devices (only emulated), Safari/Firefox (Chrome
only).

## Session 8 (2026-11-30, Siddharth) — review records after session 7

**Starting point:** pulled to `7e1d646` (Akshay's session 7: bug fixes B7–B12,
responsive layout D11, extra browser checks). Clean tree.

**Review of session 7:** the only `src/simulation/` change is explanation
wording (`report.ts`, "The cyclist and the taxi collided"), covered by a new
test. No nondeterminism in `src/simulation/` or `src/puzzles/` (grep for
`Math.random`/`Date.now`/`performance.now`: none). `fuzz_ui.py` uses a seeded
RNG and only drives the browser.

**Checks:** `npm test` 146/146; `npm run build` OK; `browser_smoke.py` PASSED;
`campaign_sweep.py` → "163 runs: 0 mismatches, 0 browser problems".

**Records:** Siddharth reported that both students played the game and
reviewed all agent code and want to keep it, and approved D9. Updated
`DECISIONS.md` (D9, D10, D11 approvals), `PROJECT_SPEC.md`, `OWNERSHIP.md`,
`COURSE_REQUIREMENTS.md` §A/§C, `CURRENT_STATE.md`, `NEXT_TASKS.md` T1/T2.
`MANUAL_PLAYTEST.md` rows left for the students to fill in.

**No code changes.**

**Session 8, later:** clean clone of `1d3e217` from GitHub: `npm ci`,
`npm test` 146/146, `npm run build` OK, `npm run demo:headless -- none`
prints the Monday crash. Added README §Scope changes since the proposal (the
final project guide asks for one); updated stale scope lines in
`PROJECT_SPEC.md` and `docs/proposal-feedback.md` §5. Docs only.
