"""Campaign sweep (optional; needs Chrome + uv, `npm run dev` running):

    node --import tsx scripts/expected-runs.ts > /tmp/expected.json
    uv run --with playwright python scripts/campaign_sweep.py /tmp/expected.json

Plays every single option on every day, and every two-change combination on two-change days,
through the real UI (chips, Play, then a click at the end of the timeline), and checks that the
result title, end tick and stars equal the headless simulation's. Fails on any console error.
"""
import json, sys
from playwright.sync_api import sync_playwright

runs = json.load(open(sys.argv[1]))
BASE = sys.argv[2] if len(sys.argv) > 2 else "http://localhost:5173/"
mismatches, problems = [], []

with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True)
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    page.on("console", lambda m: problems.append(f"console {m.type}: {m.text}") if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: problems.append(f"page error: {e}"))
    for level in sorted({r["level"] for r in runs}):
        page.goto(f"{BASE}?level={level}"); page.wait_for_timeout(800)
        page.keyboard.press("Escape")
        for run in [r for r in runs if r["level"] == level]:
            reset = page.locator("[data-el=reset]")
            if reset.is_enabled(): reset.click()
            for e in run["edits"]:
                page.locator(f'.object[data-object="{e["objectId"]}"][data-modification="{e["modificationId"]}"]').click()
            chosen = sorted(page.locator(".object.selected").evaluate_all("els => els.map(e => e.dataset.object + '/' + e.dataset.modification)"))
            want = sorted(f'{e["objectId"]}/{e["modificationId"]}' for e in run["edits"])
            label = f'level {level} {want or ["no change"]}'
            if chosen != want:
                mismatches.append(f"{label}: selected {chosen}")
                continue
            page.locator("[data-el=play]").click()
            box = page.locator("[data-el=track]").bounding_box()
            page.mouse.click(box["x"] + box["width"] - 1, box["y"] + box["height"] / 2)  # jump to the end
            page.locator("[data-el=result]").wait_for(state="visible", timeout=5000)
            got = (page.locator("[data-el=resultTitle]").inner_text(), page.locator("[data-el=tick]").inner_text(),
                   page.locator("[data-el=resultStars]").inner_text().split()[0])
            exp = (f'{run["hero"]} made it!' if run["success"] else f'{run["hero"]} didn\'t make it.',
                   f't = {run["endTick"]} s (end)', "★" * run["stars"] + "☆" * (3 - run["stars"]))
            if got != exp:
                mismatches.append(f"{label}: expected {exp}, got {got}")
    browser.close()

for m in mismatches: print("mismatch:", m)
for pr in problems: print("problem:", pr)
print(f"{len(runs)} runs: {len(mismatches)} mismatches, {len(problems)} browser problems")
sys.exit(1 if mismatches or problems else 0)
