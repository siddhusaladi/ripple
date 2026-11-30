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
| 1 | Load the page, let the first run play | Maya and the car collide in the crossing at t=12; failure banner; "No change" ✘ in attempts | | |
| 2 | Rewind, pick **Traffic light** (button or click in scene), replay | Car waits at red t=12–14, enters at 15; Maya safe at 16; success banner | | |
| 3 | Rewind, pick **Trash can** | Maya visibly takes the longer route (+4), crosses at 16 after the car; safe at 20 | | |
| 4 | Rewind, pick **Delivery crate** | Cyclist visibly detours (+3), reaches side junction at 11 not 8; Maya still hit at 12 | | |
| 5 | During any run: pause / resume, switch 1× ↔ 2.5× | Playback pauses/resumes and changes speed; the outcome does not change | | |
| 6 | After pressing Play, drag the timeline back and forth (this feature was missing until session 4) | Sprites jump to matching positions; playback pauses; markers line up with the events | | |
| 7 | Press **Reset** (undo your change and rewind) | Scene returns to the original layout; next replay shows the accident again | | |
| 8 | Repeat any scenario twice | Identical result and ticks both times | | |
| 9 | Check the explanation text and event log after each run | Text matches what you saw on screen | | |
| 10 | Watch the console throughout | No errors | | |
| 11 | Resize the window to ~1280 and ~1024 wide | Map, playback bar and panel all on screen; panel scrolls on its own | | |

| 12 | Choose an object with its **button**, then press Space (B4) | Replay starts with the edit still selected | | |
| 13 | During a trash-can or crate replay, look for cyan figures | A cyan ghost walks the original route where the replay differs; after t=12 a red ghost Maya lies in the crossing | | |
| 14 | While paused or finished, press ← / → | Steps one second at a time | | |
| 15 | Look at the map and finish a run | HOME/CAFE tags readable; outcome banner top-left of the map | | |

| 16 | Open the bare URL | Week menu: Monday open, later days locked until the previous day has a star | | |
| 17 | Earn a star on Monday | "Next: Tuesday →" appears; Tuesday unlocks in the week menu | | |
| 18 | Tuesday: try all four options | Quick red and plaza trash can ★★★; long red ★★ (rear-end); flower-bed trash can 0 (van) | | |
| 19 | Wednesday: shorter red for the van | Van and taxi bump at the junction; ★★; the van faces south | | |
| 20 | Thursday: light only, then light + crate on the loop | ★ (cyclist hit at 7:00:19), then ★★★ | | |
| 21 | Click 💡 Hint three times | Three hints appear one by one | | |
| 22 | Sounds and speech bubbles during a run; M toggles sound | Audible, readable, not annoying | | |

| 23 | Before replaying, read the plan view (P toggles it) | Routes drawn; badges at crossings match what then happens on screen when nobody waits | | |
| 24 | Hover each light option | The strip previews that option; the ▲ marks when each car first tries to cross | | |
| 25 | Click the ? signs | Each shows a clue that helps reasoning | | |
| 26 | Friday: solve it on paper first, then replay once | ★★★ and 🧠 if the reasoning was right | | |

| 27 | Phone, portrait (`npm run dev -- --host`, open the Network URL) | Map and playback bar stay at the top while options scroll; no sideways scroll | | |
| 28 | Phone, landscape | Map and panel side by side; Play reachable | | |
| 29 | Phone: finish a run | Banner and stars readable on the map; result at the top of the panel | | |
| 30 | Phone: tap chips, a "?" sign, and drag the timeline | All respond to touch | | |

Anything that fails: log it in `BUG_LOG.md` (symptom, reproduction, then
investigation).
