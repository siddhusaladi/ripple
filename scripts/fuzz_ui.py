"""Randomized UI test (optional; needs Chrome + uv, `npm run dev` running):

    uv run --with playwright python scripts/fuzz_ui.py [SEED] [STEPS_PER_DAY] [WIDTH HEIGHT]

Performs random player actions on every day (chips, map objects, Play/Pause/Space, Rewind,
Reset, timeline drags, arrow steps, speed, hints, plan view, week menu, clue signs) and after
each one checks invariants: no page/console errors; at most `maxEdits` options selected and at
most one per object; result, banner and timeline agree; the map keeps its size; speech bubbles
stay inside the map. Seeded, so a failure can be replayed. Exits non-zero on any problem."""
import random, sys
from playwright.sync_api import sync_playwright

SEED = int(sys.argv[1]) if len(sys.argv) > 1 else 1
STEPS = int(sys.argv[2]) if len(sys.argv) > 2 else 120
W, H = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (1440, 900)
MAX_EDITS = {1: 1, 2: 1, 3: 1, 4: 2, 5: 2}
rng = random.Random(SEED)
problems = []

STATE = """() => { const q = s => document.querySelector(s); const vis = s => { const e = q(s); return !!e && !e.hidden && e.offsetParent !== null; };
  const st = q('#stage').getBoundingClientRect();
  const bubblesOut = [...document.querySelectorAll('.bubble')].filter(b => { const r = b.getBoundingClientRect();
    return r.left < st.left - 1 || r.right > st.right + 1 || r.top < st.top - 1 || r.bottom > st.bottom + 1; }).map(b => b.textContent);
  const sel = [...document.querySelectorAll('.object.selected')].map(e => e.dataset.object);
  return { sel, tick: q('[data-el=tick]').textContent, play: q('[data-el=play]').textContent, result: vis('[data-el=result]'),
    banner: !!q('.banner') && !q('.banner').hidden, stage: [Math.round(st.width), Math.round(st.height)], bubblesOut,
    menu: !q('#menu').hidden, intro: !q('#intro').hidden }; }"""

def act(page, level):
    s = page.evaluate(STATE)
    if s["menu"]:
        return rng.choice([lambda: page.keyboard.press("Escape"), lambda: page.locator("#menu [data-close]").click()])()
    if s["intro"]:
        return rng.choice([lambda: page.keyboard.press("Escape"), lambda: page.locator("#intro button").click()])()
    chips = page.locator(".object:not([disabled])")
    canvas = page.locator("#stage canvas").bounding_box()
    track = page.locator("[data-el=track]").bounding_box()
    actions = [
        (5, lambda: chips.nth(rng.randrange(chips.count())).click() if chips.count() else None),
        (3, lambda: page.locator("[data-el=play]").click()),
        (2, lambda: page.keyboard.press("Space")),
        (1, lambda: page.locator("[data-el=rewind]").click() if page.locator("[data-el=rewind]").is_enabled() else None),
        (1, lambda: page.locator("[data-el=reset]").click() if page.locator("[data-el=reset]").is_enabled() else None),
        (1, lambda: page.keyboard.press("r")),
        (2, lambda: page.mouse.click(track["x"] + rng.random() * track["width"], track["y"] + track["height"] / 2)),
        (1, lambda: (page.mouse.move(track["x"] + rng.random() * track["width"], track["y"] + 5), page.mouse.down(),
                     page.mouse.move(track["x"] + rng.random() * track["width"], track["y"] + 5, steps=5), page.mouse.up())),
        (2, lambda: page.keyboard.press(rng.choice(["ArrowLeft", "ArrowRight"]))),
        (1, lambda: page.locator("[data-el=speed]").click()),
        (1, lambda: page.locator("[data-el=hintButton]").click() if page.locator("[data-el=hintButton]").is_enabled() else None),
        (1, lambda: page.keyboard.press("p")),
        (1, lambda: page.locator("#week").click()),
        (2, lambda: page.mouse.click(canvas["x"] + rng.random() * canvas["width"], canvas["y"] + rng.random() * canvas["height"])),
        (1, lambda: page.locator(".clue").nth(rng.randrange(page.locator(".clue").count())).click() if page.locator(".clue").count() else None),
        (2, lambda: page.wait_for_timeout(rng.choice([100, 400, 1200]))),
    ]
    weights = [w for w, _ in actions]
    rng.choices([a for _, a in actions], weights)[0]()

with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True)
    page = browser.new_page(viewport={"width": W, "height": H})
    page.set_default_timeout(6000)
    page.on("console", lambda m: problems.append(f"console {m.type}: {m.text}") if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: problems.append(f"page error: {e}"))
    for level in range(1, 6):
        page.goto(f"http://localhost:5173/?level={level}"); page.wait_for_timeout(800)
        size = None
        for step in range(STEPS):
            try:
                act(page, level)
            except Exception as e:
                lines = [l.strip() for l in str(e).splitlines()]
                target = next((l for l in lines if l.startswith("- waiting for")), "")
                reason = next((l for l in reversed(lines) if l.startswith("- ") and "retrying" not in l and "waiting" not in l), "")
                problems.append(f"level {level} step {step}: action failed: {lines[0][:60]} {target[:90]} {reason[:120]}")
            page.wait_for_timeout(30)
            s = page.evaluate(STATE)
            where = f"level {level} step {step}"
            if len(s["sel"]) > MAX_EDITS[level] or len(set(s["sel"])) != len(s["sel"]):
                problems.append(f"{where}: selected {s['sel']}")
            if s["result"] != s["banner"]:
                problems.append(f"{where}: result {s['result']} but banner {s['banner']}")
            if s["result"] and not s["tick"].endswith("(end)"):
                problems.append(f"{where}: result shown at '{s['tick']}'")
            if s["play"] not in ("▶ Play", "▶ Replay", "⏸ Pause", "▶ Resume"):
                problems.append(f"{where}: play button says {s['play']!r}")
            if size is None: size = s["stage"]
            elif s["stage"] != size: problems.append(f"{where}: map size {size} -> {s['stage']}")
            if s["bubblesOut"]: problems.append(f"{where}: bubble outside the map {s['bubblesOut']}")
    browser.close()
uniq = list(dict.fromkeys(problems))
for pr in uniq[:30]: print("problem:", pr)
print(f"seed {SEED}, {STEPS} steps x 5 days at {W}x{H}: {len(uniq)} problem(s)")
sys.exit(1 if uniq else 0)
