# Next Tasks (priority order)

Deadline: **Tuesday, December 1, 2026, 3:00 PM.** Most of what remains can
only be done by the students.

## T0 Environment (Akshay, 10 minutes, before anything else)

- Free disk space, or `git clone https://github.com/siddhusaladi/ripple ~/dev/ripple`
  and work there. Then `npm ci && npm test && npm run build` should take seconds.
  Run the demo from that copy.

## T1 Both: finish the review record (review itself done, session 8)

- Both students played the game and reviewed all agent code (reported by
  Siddharth, 2026-11-30); D9 approved by Siddharth. Recorded in
  `DECISIONS.md`, `OWNERSHIP.md`, `PROJECT_SPEC.md`.
- Still open: fill in the `handoff/MANUAL_PLAYTEST.md` rows you actually
  checked (tester, date, notes). An agent must not fill them in.
- Each student rehearses explaining their component: Siddharth the engine
  (`src/simulation/`, D1, D4, D9), Akshay the game layer
  (`TimelineController.ts`, `plan.ts`, `campaign.ts`, D8, D10, D11, B4–B12).
- Before the demo, re-run the browser checks in the README; smoke and
  campaign sweep passed in session 8 (163 runs, 0 mismatches).

## T3 Both: the ~6-slide PDF (see COURSE_REQUIREMENTS §Final presentation)

- Slide 1: names, both EIDs, repo URL, commit SHA, a screenshot
  (`docs/evidence/screenshots/5-*.png` laptop, `6-*.png` phone).
- Decisions: D4 and D5 (measured), D10 (plan view; agreement test) or D9.
- Debugging story: **B4** (found by playing, failing check first, fix verified;
  `docs/evidence/b4-*`).
- Fill EIDs and email in `docs/proposal-feedback.md`.

## T4 Optional (only if T0–T3 are done)

- Phone end-of-run screen and real-device touch check; larger tap targets for
  objects on small maps.
- A weekend level (design it test-first like `docs/campaign-spec.md`).

## After the deadline (from Akshay's playtest, 2026-12-01)

- Make Rewind vs. Reset clearer (labels or tooltips); smooth the slow-motion
  stutter; explain the traffic light dial better; trim explanation text.
- Play on a real phone (rows 27–30); check the plan view, light hover, and clue
  signs by hand (rows 23–25).
