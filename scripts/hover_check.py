"""Hover stability check (optional, like browser_smoke.py; needs Chrome + uv and `npm run dev`):

    uv run --with playwright python scripts/hover_check.py

Rests the mouse on every button, chip, link and clue on every day at three window sizes and
reports flicker: repeated enter/leave on one element, the element moving, or any layout shift.
Added for BUG_LOG B7. Exits non-zero if anything moves."""
import json, sys
from playwright.sync_api import sync_playwright

BASE = "http://localhost:5173/"
SIZES = [(1440, 900), (1280, 720), (1024, 768)]
SETUP = """
window.__ev = []; window.__shifts = 0;
new PerformanceObserver(l => { for (const e of l.getEntries()) window.__shifts += e.value; }).observe({type: 'layout-shift', buffered: false});
for (const el of document.querySelectorAll('button, a, .clue')) {
  el.addEventListener('mouseenter', () => window.__ev.push('in'));
  el.addEventListener('mouseleave', () => window.__ev.push('out'));
}
"""
problems = []
with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True)
    for w, h in SIZES:
        page = browser.new_page(viewport={"width": w, "height": h})
        page.set_default_timeout(5000)
        for level in range(1, 6):
            print(f"{w}x{h} level {level}", flush=True)
            page.goto(f"{BASE}?level={level}"); page.wait_for_timeout(900)
            page.keyboard.press("Escape"); page.wait_for_timeout(200)
            page.evaluate(SETUP)
            targets = page.evaluate("""() => [...document.querySelectorAll('#panel button, #panel a, #transport button, header button, .clue')]
              .filter(e => e.offsetParent !== null)
              .map((e, i) => { e.dataset.hv = i; const r = e.getBoundingClientRect(); return {i, x: r.x + r.width / 2, y: r.y + r.height / 2, name: (e.dataset.modification || e.textContent).trim().slice(0, 24)}; })""")
            for t in targets:
                page.mouse.move(5, 5); page.wait_for_timeout(60)
                el = page.locator(f'[data-hv="{t["i"]}"]')
                el.scroll_into_view_if_needed()
                box = el.bounding_box()
                if not box: continue
                page.evaluate("window.__ev = []; window.__shifts = 0")
                page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
                rects = []
                for _ in range(8):
                    page.wait_for_timeout(60)
                    b = el.bounding_box(); rects.append((round(b["x"]), round(b["y"])) if b else None)
                ev = page.evaluate("window.__ev"); shift = page.evaluate("window.__shifts")
                moved = len(set(rects)) > 1
                if moved or ev.count("in") > 1 or shift > 0.001:
                    problems.append(f"{w}x{h} level {level} '{t['name']}': events={ev[:8]} moved={moved} shift={shift:.4f}")
        page.close()
    browser.close()
print("\n".join(problems) if problems else "no hover problems found")
print(f"{len(problems)} problem(s)")
sys.exit(1 if problems else 0)
