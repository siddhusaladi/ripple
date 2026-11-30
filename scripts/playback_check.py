"""Playback check (optional; needs Chrome + uv, `npm run dev` running):

    node --import tsx scripts/expected-runs.ts > /tmp/expected.json
    uv run --with playwright python scripts/playback_check.py /tmp/expected.json [WIDTH HEIGHT]

Plays every single option on every day at 2.5x and samples the page every ~120 ms: every speech
bubble and the result banner must stay inside the map, the canvas must not change size mid-run,
and the console must stay clean. Exits non-zero on any problem."""
import json, sys, time
from playwright.sync_api import sync_playwright
runs = [r for r in json.load(open(sys.argv[1])) if len(r["edits"]) <= 1]
problems, samples = [], 0
SAMPLE = """() => { const s = document.querySelector('#stage').getBoundingClientRect(); const c = document.querySelector('#stage canvas').getBoundingClientRect();
  const out = [...document.querySelectorAll('.bubble, .banner:not([hidden])')].filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect();
    return {t: e.textContent, ok: r.left >= s.left - 1 && r.right <= s.right + 1 && r.top >= s.top - 1 && r.bottom <= s.bottom + 1}; });
  return {cw: Math.round(c.width), ch: Math.round(c.height), out}; }"""
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    page = b.new_page(viewport={"width": int(sys.argv[2]) if len(sys.argv) > 2 else 1440, "height": int(sys.argv[3]) if len(sys.argv) > 3 else 900})
    page.set_default_timeout(8000)
    page.on("console", lambda m: problems.append(f"console {m.type}: {m.text}") if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: problems.append(f"page error: {e}"))
    for level in sorted({r["level"] for r in runs}):
        page.goto(f"http://localhost:5173/?level={level}"); page.wait_for_timeout(800)
        page.keyboard.press("Escape"); page.locator("[data-el=speed]").click()
        for run in [r for r in runs if r["level"] == level]:
            if page.locator("[data-el=reset]").is_enabled(): page.locator("[data-el=reset]").click()
            for e in run["edits"]:
                page.locator(f'.object[data-object="{e["objectId"]}"][data-modification="{e["modificationId"]}"]').click()
            name = f'level {level} {run["edits"][0]["modificationId"] if run["edits"] else "no change"}'
            page.locator("[data-el=play]").click()
            size, deadline = None, time.time() + 40
            while not page.locator("[data-el=result]").is_visible():
                if time.time() > deadline: problems.append(f"{name}: did not finish"); break
                s = page.evaluate(SAMPLE); samples += 1
                if size is None: size = (s["cw"], s["ch"])
                elif (s["cw"], s["ch"]) != size: problems.append(f"{name}: canvas resized {size} -> {(s['cw'], s['ch'])}")
                for o in s["out"]:
                    if not o["ok"]: problems.append(f"{name}: '{o['t']}' outside the map")
                page.wait_for_timeout(120)
            s = page.evaluate(SAMPLE)
            for o in s["out"]:
                if not o["ok"]: problems.append(f"{name} (end): '{o['t']}' outside the map")
    b.close()
for pr in sorted(set(problems)): print("problem:", pr)
print(f"{len(runs)} runs, {samples} samples, {len(set(problems))} distinct problems")
sys.exit(1 if problems else 0)
