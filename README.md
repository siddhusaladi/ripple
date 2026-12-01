# RIPPLE

A browser-based pixel-art puzzle game about the butterfly effect. Maya walks to
a cafe and is hit by a car at an intersection. Rewind, change one object in the
neighborhood, and replay a deterministic simulation to see whether the chain
reaction saves her.

CS 378 final project: Siddharth Saladi and Akshay Kondala.
Repository: https://github.com/siddhusaladi/ripple

> **Status:** a five-day campaign ("One week in Ripple Town"), Monday to
> Friday, built for deduction: a plan view, light schedules and clues give the
> facts, and the player works out the outcome. Stars, hints, saved progress. Every outcome is computed by a tested headless
> simulation. Details: `handoff/CURRENT_STATE.md`.

## Requirements

- Node.js 22 LTS (>= 22.12.0; `.nvmrc` provided). Developed on 22.17.1.
- npm (lockfile committed). No API keys, accounts, or external services.

## Commands

```bash
npm ci                    # install exact dependency versions
npm run dev               # dev server at http://localhost:5173 (npm run dev -- --host: open it from a phone)
npm run build             # typecheck + production build into dist/
npm test                  # full headless test suite (Vitest, Node environment)
npm run demo:headless     # run all four scenarios in Node and print the event logs
npm run demo:headless -- trash_can   # one scenario: none | traffic_light | trash_can | delivery_crate
npm run preview           # serve the production build from dist/ (after npm run build)
```

No configuration, environment variables, or network access needed after
`npm ci`.

Optional browser check (needs Google Chrome and [uv](https://docs.astral.sh/uv/);
run while `npm run dev` is running):

```bash
uv run --with playwright python scripts/browser_smoke.py http://localhost:5173/
```

It plays all four scenarios in headless Chrome and fails if any outcome
differs from the headless simulation or the console shows errors.

More browser checks (same requirements; each exits non-zero on a problem):

```bash
uv run --with playwright python scripts/hover_check.py      # nothing moves or flickers on hover
uv run --with playwright python scripts/layout_check.py     # layout steady at 5 sizes; no sideways scroll
node --import tsx scripts/expected-runs.ts > /tmp/expected.json
uv run --with playwright python scripts/campaign_sweep.py /tmp/expected.json    # 163 runs = headless
uv run --with playwright python scripts/playback_check.py /tmp/expected.json    # bubbles stay on the map
uv run --with playwright python scripts/fuzz_ui.py 1 120                        # random player actions, invariants
```

Mutation check behind DECISIONS D4 (no browser needed; temporary worktree, your checkout is untouched):

```bash
python3 scripts/mutation_check.py > docs/evidence/mutation-checks-2026-12-01.txt
```

## How to play

1. Open the dev server URL. The week menu lists the days; Monday is open.
   (`?level=N` opens day N directly, e.g. for a demo.)
2. Press **▶ Watch the morning** to see the accident.
3. **Plan before you replay.** The plan view (toggle with **P**) draws every
   route and puts a badge where routes cross: when each person or car would
   get there if nobody stopped (`Maya :12 · car :12`). Each light's strip shows
   its color every second and a ▲ where each car first tries to cross. Read
   the **?** signs on the map for clues. Hover an option to preview it.
4. Pick changes: option chips in the panel (lights are dials, +1..+7 s),
   objects on the map (click again to cycle), or the dim yellow squares where
   an obstacle can go. Thursday and Friday allow two changes.
5. Press **Replay**. Cyan ghosts show the original morning (red: where someone
   would have died). Drag the timeline or press ←/→ to step through it.
6. Stars: ★ the hero arrives, ★★ nobody gets hurt, ★★★ the day's last goal.
   **🧠 Planner**: three stars within the day's par of replays. A star
   unlocks the next day. **💡 Hint** reveals reasoning steps one at a time.
7. **Rewind** keeps your changes; **Reset** removes them. Space plays and
   pauses, R rewinds, P toggles the plan view, M mutes.

## Days

| Day | Puzzle | Hero | Changes | Options | Twist |
|---|---|---|---|---|---|
| Monday | 001 The Intersection | Maya | 1 | 3 | the original puzzle |
| Tuesday | 002 The Second Car | Leo | 1 | 9 | dodge the taxi, meet the van; the light dial |
| Wednesday | 003 Fender Bender | Rosa | 1 | 10 | a harmless bump prevents a deadly crash |
| Thursday | 004 Rush Hour | Maya | 2 | 5 | saving Maya puts the cyclist in danger |
| Friday | 005 Double Trouble | Maya + Leo | 2 | 18 (105 pairs) | two crosswalks, two lights, rear-ends |

Derivations: `docs/puzzle-spec.md` (001), `docs/campaign-spec.md` (002–004).

## Puzzle 001 at a glance

| Edit | Result |
|---|---|
| none | Maya and the car enter the crossing at tick 12 and collide; she dies |
| traffic light retimed | car waits at red during ticks 12–14 and enters at 15; Maya survives |
| trash can onto sidewalk | Maya reroutes (+4 segments), crosses at 16 after the car; survives |
| crate into bike path | cyclist reroutes (+3), side junction at 11 not 8; Maya still dies at 12 |

Derivation: `docs/puzzle-spec.md`. Rules: `handoff/PROJECT_SPEC.md`.

## Reproducing results

- **Original failure:** `npm run demo:headless -- none`. Look for
  `tick 12: COLLISION at x14_9` and `FAILED (killed)`. In the browser, press
  Play without choosing anything.
- **Successful intervention:** `npm run demo:headless -- trash_can` (or
  `traffic_light`) ends with `SURVIVED`. In the browser, choose the trash can
  and press Replay.
- **Failed intervention:** `npm run demo:headless -- delivery_crate`. The
  cyclist reroutes, but Maya still dies at tick 12.
- **Starting point vs. now:** the scenario tests fail on tag `start` and pass
  now. See `docs/start-comparison.md` for the exact commands and the captured
  output in `docs/evidence/`.

## Project layout

```text
src/simulation/   headless engine (no Phaser/DOM): NavGraph, objects, Actor, World, Simulation, report
src/puzzles/      puzzle JSON + loadPuzzle validator
src/game/         TimelineController (pure TS playback), GameScene (Phaser), sprite map
src/ui/           DOM control panel + styles
src/main.ts       browser entry
public/assets/    Kenney RPG Urban Pack tile sheet + license (CC0)
scripts/          demo-headless.ts, browser_smoke.py (optional)
tests/            Vitest suites + fixtures
docs/             architecture, puzzle spec, sources, proposal feedback, evidence
handoff/          spec, current state, next tasks, decisions, bugs, ownership, session log, agent rules
```

## Scope changes since the proposal

| Proposal / early plan | What we built | Why (recorded in) |
|---|---|---|
| **Daily puzzles:** one puzzle per UTC day, picked from a catalog | A fixed **five-day campaign** (Monday–Friday) in a week menu. Each day unlocks after the previous one earns a star. **No daily rotation.** | In session 4 Akshay chose to own the game layer instead of the planned Puzzle 002 + daily-picker task (`handoff/SESSION_LOG.md` session 4, `handoff/OWNERSHIP.md`). The extra puzzles became campaign days. Daily selection is still a documented extension (`handoff/PROJECT_SPEC.md` §Planned extensions) |
| **One puzzle**, Puzzle 001 (the MVP agreed after proposal feedback) | Puzzle 001 is Monday, unchanged since `start`. Tuesday–Friday add four more puzzles, each with hand-derived expected results (`docs/campaign-spec.md`) and tests | Sessions 5–6 (`handoff/SESSION_LOG.md`) |
| **One change per replay** | One change per object; Thursday and Friday allow two objects per replay | DECISIONS D9, approved by Siddharth (engine owner) |
| (not planned) | Star goals, hints, plan view, clue signs, sound and effects, phone layout | Sessions 5–7; DECISIONS D10, D11 |

The simulation rules (`handoff/PROJECT_SPEC.md` §Simulation rules) and the
14 original Puzzle 001 scenario tests have not changed since the `start` tag.

## Known limitations

- At most one change per object per replay; a day allows one or two changes
  (DECISIONS D9).
- Routes are planned once at tick 0. Nothing blocks or unblocks mid-run, and
  actors never re-plan.
- Collisions are detected only when actors share a node at the end of a tick.
  Two actors swapping across the same edge in one tick are not detected.
  Puzzle 001 has no such case.
- The car does not perceive pedestrians, and pedestrians ignore signals
  (this is what makes the accident happen).
- Five hand-made days; no level editor, no daily rotation. Progress is per
  browser (localStorage). `?level=N` ignores locks.
- The tests that compare runs (determinism, browser vs. headless) show
  consistency, not correctness. They passed even with core rules
  deliberately broken; correctness rests on the hand-derived scenario tests
  (`handoff/DECISIONS.md` D4).
- Layout checked with emulated viewports (1440×900, 1280×720, 820×1180,
  390×844, 844×390), not yet on a real phone.

## Resuming development (new developer or new Claude Code session)

The repository is the only shared memory; no earlier conversation is needed.

1. `git pull --ff-only`, then `npm ci`.
2. Start Claude Code in the repo root. It loads `CLAUDE.md`, which lists the
   handoff files to read in order and points to `handoff/AGENT_RULES.md`
   (rules, rejection criteria, session-end checklist).
3. Read `handoff/CURRENT_STATE.md` (what works now) and
   `handoff/NEXT_TASKS.md` (what to do next, with acceptance criteria).
   `handoff/COURSE_REQUIREMENTS.md` maps each grading requirement to its
   evidence.
4. Run `npm test && npm run build` and confirm they match `CURRENT_STATE.md`
   before changing anything.
5. At the end of the session, update `CURRENT_STATE.md` and `NEXT_TASKS.md`,
   append to `SESSION_LOG.md`, commit, and push only when the student asks.

## Credits

Art: Kenney RPG Urban Pack (CC0). Libraries and versions: `docs/external-sources.md`. Built with
substantial help from Claude Code. See `handoff/OWNERSHIP.md`.
