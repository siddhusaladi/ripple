# Course Requirements → Status and Evidence

What the CS 378 final project is graded on, and where the proof lives. The
instructor evaluates **the software we designed, the decisions we made, and the
evidence we can show**. Keep this table current. Every cited file must be
committed (`git ls-files --error-unmatch PATH`).

Status: ✅ done and evidenced · 🟡 partial · ❌ missing

## A. Meaningful original software (2–3 components; each student owns one)

| Item | Status | Evidence / gap |
|---|---|---|
| Component 1: deterministic simulation engine (routing, signals, obstacles, collisions, tick order) | ✅ | `src/simulation/`, `docs/puzzle-spec.md`, `tests/simulation/` |
| Component 2: game layer (timeline playback, scrubbing, ghosts, Phaser scene, controls, explanations) — **Akshay's** | ✅ | `src/game/`, `src/ui/`, `tests/game/`; session-4 additions test-first (`docs/evidence/game-layer-tests-before-implementation.txt`) |
| Component 3: puzzle data + campaign (4 days, star goals, progress) | 🟡 | `src/puzzles/`, `src/game/campaign.ts`, `docs/campaign-spec.md`, `tests/simulation/campaign-levels.test.ts`; agent-built in session 5, **not yet reviewed by a student** |
| **Each student owns and can explain a component** | 🟡 **risk** | Split decided in session 4: Siddharth = engine, Akshay = game layer. Neither student has reviewed the agent's code yet (NEXT_TASKS T1/T2) |

## B. Starting point

| Item | Status | Evidence |
|---|---|---|
| Identifiable starting commit | ✅ | tag `start` → `9dcdf7d` (pushed to GitHub) |
| External code/libraries/assets documented | ✅ | `docs/external-sources.md` |
| Record of what we added | ✅ | `docs/start-comparison.md`, `git log start..` |
| Capability the start could not handle | ✅ | simulate Puzzle 001's chains (`docs/start-comparison.md`) |
| Check that fails at start, passes now | ✅ | `npm test -- tests/simulation/scenarios.test.ts`: `docs/evidence/start-baseline-npm-test.txt` (14 failed, exit 1), `docs/evidence/scenarios-passing-npm-test.txt` (pass, exit 0) |

## C. Two engineering decisions (problem, approach, alternative, rationale, agent's task, code, measurement, result, follow-up)

| Item | Status | Evidence |
|---|---|---|
| Decision 1 | 🟡 students choose | Candidates with full records: **D4** (event-chain tests + mutation checks, measured), **D5** (headless simulation + snapshot playback, measured), **D1** (fixed ticks + BFS). All in `DECISIONS.md` |
| Decision 2 | 🟡 students choose | As above. The students must confirm the decisions are theirs and can defend them |
| More candidates (sessions 4–6) | 🟡 | D8 (scrubbing/ghosts read results, never re-simulate), D9 (several changes per run; hand-derived test failed first; needs Siddharth's confirmation), **D10 (plan view shows intent, never outcomes; agreement test across every light option)** |

## D. One genuine debugging story

| Item | Status | Evidence |
|---|---|---|
| Real bug with symptom, investigation, cause, fix, verification, agent role | ✅ | **B4** (recommended): Space removed the player's edit; found by playing in Chrome, failing check first (`docs/evidence/b4-smoke-before-fix.txt`), hypothesis tested in the live page, fix verified (`b4-smoke-after-fix.txt`). B3 also available |

## E. A specific limitation

| Item | Status | Evidence |
|---|---|---|
| Unsupported case that really applies | ✅ | README §Known limitations (one edit per replay; routes fixed at tick 0; edge-swap collisions undetected) |
| What tests don't establish | ✅ | `DECISIONS.md` D4: determinism and UI-consistency tests pass even with broken rules |
| How we'd extend | ✅ | `PROJECT_SPEC.md` §Planned extensions |

## F. Reproducibility

| Item | Status | Evidence |
|---|---|---|
| Node version, install, dev, build, test commands | ✅ | `README.md` |
| Reproduce original failure / successful intervention | ✅ | `npm run demo:headless -- none` / `-- trash_can`; in browser via `npm run dev` |
| Headless simulation command | ✅ | `npm run demo:headless` |
| No paid APIs, credentials, or external services | ✅ | none used; assets committed locally |
| Evidence files committed | ✅ | `docs/evidence/` |

## Final presentation (~6 slides, PDF; important claims must be on the slides)

| Slide | Ready? | Source material |
|---|---|---|
| 1 What we built: names, **both UT EIDs**, repo URL, commit SHA, audience, demo | 🟡 | EIDs missing (`docs/proposal-feedback.md`); screenshots `docs/evidence/screenshots/` (5: laptop plan view, 6: phone) |
| 2 Contributions: starting code, libraries + versions, own components, agent role, each student's work, fail→pass check | 🟡 | `docs/external-sources.md`, `docs/start-comparison.md`, `OWNERSHIP.md`. Students must review first (NEXT_TASKS T1/T2) |
| 3 Decision 1 | 🟡 | D4 or D5 (measured) in `DECISIONS.md` |
| 4 Decision 2 | 🟡 | D10 (plan view, agreement test) or D9; D11 for layout |
| 5 Debugging story | 🟡 | **B4** (`BUG_LOG.md`, `docs/evidence/b4-*`); B3 as backup |
| 6 Limitations | ✅ | README §Known limitations, D4 |

## Proposal feedback (instructor's six points)

All six are addressed in `docs/proposal-feedback.md`, except that the
student EIDs and contact email are still placeholders.

## Not allowed

No CS 378 homework code, tests, or handouts. No fabricated evidence,
backdated commits, or hidden agent use. Do not move the `start` tag.
