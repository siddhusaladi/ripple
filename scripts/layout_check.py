"""Layout stability check (optional; needs Chrome + uv, `npm run dev` running):

    uv run --with playwright python scripts/layout_check.py

At five window sizes (desktop to phone, portrait and landscape) and on every day, taps one
option of each object and records the map, canvas and Play button over 30 animation frames.
Anything that changes between frames is a layout loop (BUG_LOG B9). Also fails on sideways
page scroll. Exits non-zero on any problem."""
import sys
from playwright.sync_api import sync_playwright

SIZES = [(1440, 900), (1280, 720), (820, 1180), (390, 844), (844, 390)]
FRAMES = """() => new Promise(res => { const seen = new Set(); let n = 0;
  const f = () => { const r = s => { const b = document.querySelector(s).getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(v => Math.round(v)).join(','); };
    seen.add([r('#stage'), r('#stage canvas'), r('[data-el=play]')].join(' | '));
    if (++n < 30) requestAnimationFrame(f); else res([...seen]); }; requestAnimationFrame(f); })"""
problems = []
with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True)
    for w, h in SIZES:
        page = browser.new_page(viewport={"width": w, "height": h}, has_touch=w < 900)
        page.set_default_timeout(8000)
        for level in range(1, 6):
            page.goto(f"http://localhost:5173/?level={level}"); page.wait_for_timeout(800)
            page.keyboard.press("Escape"); page.wait_for_timeout(200)
            first = page.locator(".object-group").evaluate_all("gs => gs.map(g => g.querySelector('.object').dataset.object + '|' + g.querySelector('.object').dataset.modification)")
            for key in first:
                obj, mod = key.split("|")
                try:
                    page.locator(f'.object[data-object="{obj}"][data-modification="{mod}"]').click()
                except Exception:  # Playwright refuses to click an element that keeps moving
                    problems.append(f"{w}x{h} level {level}: could not click {mod} (element not stable)")
                    continue
                page.wait_for_timeout(250)
                states = page.evaluate(FRAMES)
                if len(states) > 1:
                    problems.append(f"{w}x{h} level {level} after {mod}: {len(states)} layouts in 30 frames {states[:2]}")
            sw = page.evaluate("document.documentElement.scrollWidth")
            if sw > w:
                problems.append(f"{w}x{h} level {level}: page is {sw}px wide (sideways scroll)")
        page.close()
    browser.close()
print("\n".join(problems) if problems else "layout stable at every size, on every day")
sys.exit(1 if problems else 0)
