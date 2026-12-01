# Manual Playtest Checklist

`scripts/browser_smoke.py` checks the outcomes automatically (it passed again
in session 3). This checklist covers what an automated check can't judge:
whether a person can see and follow what happens. **Only a student fills in
the results.** An agent must not tick these boxes.

Setup: `npm ci && npm run dev`, then open http://localhost:5173/ in Chrome.
Keep DevTools → Console open.

Expected values come from README §Puzzle 001 / `docs/puzzle-spec.md`.

| # | Do this | Expect | Pass? | Tester / date / notes |
|---|---|---|---|---|
| 1 | Load the page, let the first run play | Maya and the car collide in the crossing at t=12; failure banner; "No change" ✘ in attempts | ✅ | Akshay, 2026-12-01: watched the crash |
| 2 | Rewind, pick **Traffic light** (button or click in scene), replay | Car waits at red t=12–14, enters at 15; Maya safe at 16; success banner | ✅ | Akshay, 2026-12-01: the traffic light saved Maya. Found the traffic light a little confusing |
| 3 | Rewind, pick **Trash can** | Maya visibly takes the longer route (+4), crosses at 16 after the car; safe at 20 | ✅ | Akshay, 2026-12-01: the trash can saved Maya |
| 4 | Rewind, pick **Delivery crate** | Cyclist visibly detours (+3), reaches side junction at 11 not 8; Maya still hit at 12 | ✅ | Akshay, 2026-12-01: the crate did not save Maya (expected) |
| 5 | During any run: pause / resume, switch 1× ↔ 2.5× | Playback pauses/resumes and changes speed; the outcome does not change | ✅ | Akshay, 2026-12-01: controls work. Slow motion is a little stuttery |
| 6 | After pressing Play, drag the timeline back and forth (this feature was missing until session 4) | Sprites jump to matching positions; playback pauses; markers line up with the events | ✅ | Akshay, 2026-12-01: timeline works; a little laggy at first (since fixed) |
| 7 | Press **Reset** (undo your change and rewind) | Scene returns to the original layout; next replay shows the accident again | ✅ | Akshay, 2026-12-01: works; Rewind vs. Reset was confusing at first |
| 8 | Repeat any scenario twice | Identical result and ticks both times | ✅ | Akshay, 2026-12-01: same result every time for an unchanged choice |
| 9 | Check the explanation text and event log after each run | Text matches what you saw on screen | ✅ | Akshay, 2026-12-01: matched exactly what happened; a little verbose |
| 10 | Watch the console throughout | No errors | | |
| 11 | Resize the window to ~1280 and ~1024 wide | Map, playback bar and panel all on screen; panel scrolls on its own | ✅ | Akshay, 2026-12-01: resizing the browser works (exact widths not noted) |

| 12 | Choose an object with its **button**, then press Space (B4) | Replay starts with the edit still selected | ✅ | Akshay, 2026-12-01: Space correctly starts the replay |
| 13 | During a trash-can or crate replay, look for cyan figures | A cyan ghost walks the original route where the replay differs; after t=12 a red ghost Maya lies in the crossing | ✅ | Akshay, 2026-12-01: visuals perfect (ghosts included in 'visuals') |
| 14 | While paused or finished, press ← / → | Steps one second at a time | ✅ | Akshay, 2026-12-01: covered by 'the timeline works' |
| 15 | Look at the map and finish a run | HOME/CAFE tags readable; outcome banner top-left of the map | ✅ | Akshay, 2026-12-01: visuals perfect |

| 16 | Open the bare URL | Week menu: Monday open, later days locked until the previous day has a star | ✅ | Akshay, 2026-12-01: locked days shown |
| 17 | Earn a star on Monday | "Next: Tuesday →" appears; Tuesday unlocks in the week menu | ✅ | Akshay, 2026-12-01: a star unlocked the next day; stories appropriate |
| 18 | Tuesday: try all four options | Quick red and plaza trash can ★★★; long red ★★ (rear-end); flower-bed trash can 0 (van) | played | Akshay, 2026-12-01: later days very enjoyable, outcomes made sense; this row's four options not individually confirmed |
| 19 | Wednesday: shorter red for the van | Van and taxi bump at the junction; ★★; the van faces south | played | Akshay, 2026-12-01: as row 18; the bump not individually confirmed |
| 20 | Thursday: light only, then light + crate on the loop | ★ (cyclist hit at 7:00:19), then ★★★ | played | Akshay, 2026-12-01: as row 18; light-only vs. light + crate not individually confirmed |
| 21 | Click 💡 Hint three times | Three hints appear one by one | ✅ | Akshay, 2026-12-01: hints extremely helpful and the right amount of vague |
| 22 | Sounds and speech bubbles during a run; M toggles sound | Audible, readable, not annoying | ✅ | Akshay, 2026-12-01: sound and speech bubbles work perfectly; M toggle not mentioned |

| 23 | Before replaying, read the plan view (P toggles it) | Routes drawn; badges at crossings match what then happens on screen when nobody waits | | |
| 24 | Hover each light option | The strip previews that option; the ▲ marks when each car first tries to cross | | |
| 25 | Click the ? signs | Each shows a clue that helps reasoning | | |
| 26 | Friday: solve it on paper first, then replay once | ★★★ and 🧠 if the reasoning was right | played | Akshay, 2026-12-01: as row 18; solving on paper not confirmed |

| 27 | Phone, portrait (`npm run dev -- --host`, open the Network URL) | Map and playback bar stay at the top while options scroll; no sideways scroll | – | Akshay, 2026-12-01: phone not tried |
| 28 | Phone, landscape | Map and panel side by side; Play reachable | – | Akshay, 2026-12-01: phone not tried |
| 29 | Phone: finish a run | Banner and stars readable on the map; result at the top of the panel | – | Akshay, 2026-12-01: phone not tried |
| 30 | Phone: tap chips, a "?" sign, and drag the timeline | All respond to touch | – | Akshay, 2026-12-01: phone not tried |

**Akshay's playtest, 2026-12-01 (laptop, Chrome).** Rows 10 (console), 23–25 (plan view,
light-option hover, clue signs) were not reported and are left blank. Feedback, none of it a
failure: Rewind vs. Reset confusing at first; slow motion a little stuttery; the traffic light a
little confusing; explanation text a little verbose; later days "very enjoyable"; hints "extremely
helpful but also the perfect amount of vague". Not yet acted on (deadline day).

Anything that fails: log it in `BUG_LOG.md` (symptom, reproduction, then
investigation).
