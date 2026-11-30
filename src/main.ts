// Browser entry: wires the headless simulation (via TimelineController) to Phaser and the DOM.
import Phaser from "phaser";
import { barksFor } from "./game/barks";
import { GOAL_TEXT, LEVELS, heroName, scoreRun, starText, unlockedCount, type Level } from "./game/campaign";
import { loadBest, loadLastLevel, loadPlanner, saveBest, saveLastLevel, savePlanner } from "./game/progress";
import { GameScene } from "./game/GameScene";
import { Sfx } from "./game/sfx";
import { TILE, labelAnchors } from "./game/sprites";
import { TimelineController } from "./game/TimelineController";
import type { SimEvent } from "./simulation/types";
import { Bubbles } from "./ui/bubbles";
import { PlanLayer } from "./ui/planLayer";
import { Controls } from "./ui/controls";
import "./ui/style.css";

// Which day to play: ?level=N, else the last level played, else Monday.
const params = new URLSearchParams(window.location.search);
const requested = Number(params.get("level"));
const levelNumber = Number.isInteger(requested) && requested >= 1 && requested <= LEVELS.length
  ? requested
  : Math.min(loadLastLevel() ?? 1, LEVELS.length);
const level: Level = LEVELS[levelNumber - 1]!;
saveLastLevel(levelNumber);

const puzzle = level.puzzle;
const timeline = new TimelineController(puzzle, level.maxEdits);
const sfx = new Sfx();
let best = loadBest();
let planners = loadPlanner();

// Size the stage to the map so the canvas fills it without letterboxing. --ratio lets CSS cap the
// stage by the viewport height while keeping this exact shape.
const stageEl = document.querySelector<HTMLElement>("#stage")!;
stageEl.style.aspectRatio = `${puzzle.map[0]!.length} / ${puzzle.map.length}`;
document.documentElement.style.setProperty("--ratio", String(puzzle.map[0]!.length / puzzle.map.length));
document.querySelector<HTMLElement>("#title")!.textContent = `${level.day} · ${puzzle.title}`;
document.title = `RIPPLE · ${level.day}: ${puzzle.title}`;

// DOM overlay on the map: name tags, outcome banner, clock, speech bubbles. Crisp text at any size (D6).
const stage = document.querySelector<HTMLElement>("#stage")!;
const overlay = document.createElement("div");
overlay.className = "overlay";
const [cols, rows] = [puzzle.map[0]!.length, puzzle.map.length];
for (const anchor of labelAnchors(puzzle.map, level.labels)) {
  const tag = document.createElement("span");
  tag.className = "map-label";
  tag.textContent = anchor.text;
  tag.style.left = `${(anchor.x / cols) * 100}%`;
  tag.style.top = `${((anchor.y + 0.5) / rows) * 100}%`;
  overlay.append(tag);
}
const banner = document.createElement("div");
banner.hidden = true;
const clock = document.createElement("div");
clock.className = "clock";
overlay.append(banner, clock);
stage.append(overlay);
const bubbles = new Bubbles(overlay, cols, rows);
const planLayer = new PlanLayer(overlay, cols, rows);
let planOn = true;

// Clue signposts: click a "?" to read it.
for (const clue of level.clues) {
  const pin = document.createElement("button");
  pin.className = "clue";
  pin.textContent = "?";
  pin.title = "Clue";
  if (clue.x < cols / 3) pin.classList.add("anchor-left");
  else if (clue.x > (2 * cols) / 3) pin.classList.add("anchor-right");
  if (clue.y < rows / 2) pin.classList.add("below");
  pin.style.left = `${((clue.x + 0.5) / cols) * 100}%`;
  pin.style.top = `${((clue.y + 0.5) / rows) * 100}%`;
  const note = document.createElement("div");
  note.className = "clue-note";
  note.textContent = clue.text;
  note.hidden = true;
  pin.addEventListener("click", () => {
    const open = note.hidden;
    for (const other of overlay.querySelectorAll<HTMLElement>(".clue-note")) other.hidden = true;
    note.hidden = !open;
    pin.blur();
  });
  pin.append(note);
  overlay.append(pin);
}
// A click anywhere but a clue sign closes any open clue (an open note could hide another sign).
document.addEventListener("pointerdown", (e) => {
  if (e.target instanceof Element && e.target.closest(".clue")) return;
  for (const n of overlay.querySelectorAll<HTMLElement>(".clue-note")) n.hidden = true;
});

// Level intro: the day's story in a modal, shown until the first run starts.
const intro = document.querySelector<HTMLElement>("#intro")!;

// On phones the map + playback bar are pinned to the top; tell scrolling (focus, results) about it,
// so nothing scrolls into view underneath the pinned area.
const playArea = document.querySelector<HTMLElement>("#play-area")!;
new ResizeObserver(() => {
  const pinned = getComputedStyle(playArea).position === "sticky";
  document.documentElement.style.setProperty("--sticky-h", pinned ? `${playArea.offsetHeight}px` : "0px");
}).observe(playArea);
intro.innerHTML = `
  <div class="menu-card intro-card" role="dialog" aria-label="${level.day}">
    <div class="intro-day">${level.day.toUpperCase()}</div>
    <h2>${puzzle.title}</h2>
    <p>${puzzle.intro}</p>
    <p class="intro-rule">${level.maxEdits === 1 ? "You may change one thing." : `You may change up to ${level.maxEdits} things.`}
    Watch what happens first.</p>
    <button class="primary">▶ Watch the morning</button>
  </div>`;
intro.querySelector("button")!.addEventListener("click", () => {
  intro.hidden = true;
  if (timeline.phase === "ready") {
    timeline.play();
    controls.render();
  }
});

/** The morning starts at 7:00:00; one tick is one second. */
function clockText(tick: number): string {
  const pad = (n: number): string => String(n).padStart(2, "0");
  return `7:${pad(Math.floor(tick / 60))}:${pad(tick % 60)} AM`;
}

function playSounds(events: readonly SimEvent[]): void {
  for (const e of events) {
    if (e.type === "route_changed") sfx.detour();
    else if (e.type === "waited_at_signal") {
      const streak = timeline.result.events.some((w) => w.type === "waited_at_signal" && w.actorId === e.actorId && w.tick === e.tick - 1);
      if (!streak) sfx.brake();
    } else if (e.type === "collision") {
      if (events.some((d) => d.type === "died" && d.tick === e.tick)) sfx.crash();
      else sfx.bump();
    } else if (e.type === "arrived" && e.actorId === puzzle.protagonist) sfx.arrive();
    else if (e.type === "completed") (e.success ? sfx.win() : sfx.lose());
  }
}

let scene: GameScene | null = null;
const controls = new Controls(
  document.querySelector<HTMLElement>("#panel")!,
  timeline,
  {
    onObjectHover: (id) => scene?.setHovered(id),
    onCommand: (command) => {
      bubbles.clear();
      if (command === "select") sfx.select();
      else if (command === "deselect") sfx.deselect();
      else if (command === "rewind" || command === "reset") sfx.rewind();
    },
  },
  banner,
  {
    goals: level.goals.map((g) => GOAL_TEXT[g](heroName(puzzle))),
    hints: level.hints,
    score: (result) => scoreRun(level, result),
    best: () => best[puzzle.id] ?? 0,
    onScored: (stars) => {
      const before = best[puzzle.id] ?? 0;
      best = saveBest(puzzle.id, stars);
      if (stars > before) window.setTimeout(() => sfx.starFanfare(stars), 900);
      renderMenu();
    },
    perfect: level.perfect,
    next: levelNumber < LEVELS.length ? { label: `Next: ${LEVELS[levelNumber]!.day} →`, href: `?level=${levelNumber + 1}` } : null,
    par: level.par,
    planner: () => planners.has(puzzle.id),
    onPlanner: () => {
      planners = savePlanner(puzzle.id);
      renderMenu();
    },
  },
  document.querySelector<HTMLElement>("#transport")!,
);

scene = new GameScene(timeline, {
  onObjectClicked: (id) => controls.selectFromScene(id),
  onSpotClicked: (id, mod) => controls.selectSpot(id, mod),
  onObjectHover: (id) => {
    scene?.setHovered(id);
    controls.highlight(id);
  },
  onFrame: () => {
    if (timeline.runsStarted > 0) intro.hidden = true;
    controls.render();
    planLayer.update(timeline, planOn);
    bubbles.update(performance.now(), (id) => {
      const pose = timeline.actorPose(id);
      return { x: pose.x, y: pose.y, visible: timeline.phase !== "ready" };
    });
    clock.textContent = clockText(timeline.tick);
  },
  onEvents: (events, starting) => {
    const now = performance.now();
    for (const bark of barksFor(puzzle, events, starting, level.barks)) bubbles.say(bark.actorId, bark.text, now);
    playSounds(events);
  },
  onTick: () => sfx.tick(),
}, level.appearance);

// The week menu: title screen and level select.
const menu = document.querySelector<HTMLElement>("#menu")!;
function renderMenu(): void {
  const open = unlockedCount(best);
  const total = LEVELS.reduce((sum, l) => sum + (best[l.puzzle.id] ?? 0), 0);
  document.querySelector<HTMLElement>("#total")!.textContent = `★ ${total}/${LEVELS.length * 3}`;
  const days = LEVELS.map((l, i) => {
    const stars = best[l.puzzle.id] ?? 0;
    const current = i + 1 === levelNumber ? " current" : "";
    if (i >= open) return `<li class="day locked"><span class="day-name">${l.day}</span><span class="day-title">🔒 Save someone on ${LEVELS[i - 1]!.day} first</span></li>`;
    const badge = planners.has(l.puzzle.id) ? " 🧠" : "";
    const changes = l.maxEdits > 1 ? ` · ${l.maxEdits} changes` : "";
    return `<li><a class="day${current}" href="?level=${i + 1}"><span class="day-name">${l.day}</span><span class="day-title">${l.puzzle.title}${changes}</span><span class="day-stars">${starText(stars)}${badge}</span></a></li>`;
  });
  menu.innerHTML = `
    <div class="menu-card" role="dialog" aria-label="The week">
      <h2>One week in Ripple Town</h2>
      <p>Every morning, someone in Ripple Town is about to have a very bad day. You can't stop time,
      but you can nudge the world before it starts: retime a light, move a trash can, drop a crate.
      Then watch the ripples.</p>
      <p class="menu-tip">Don't guess: the <b>plan view</b> shows everyone's route and when they'd reach each
      crossing, the light strips show every second of every light, and the <b>?</b> signs hold clues.
      Solve a day within its par to earn 🧠.</p>
      <ol class="days">${days.join("")}<li class="day soon"><span class="day-name">Weekend</span><span class="day-title">Coming soon…</span></li></ol>
      <button class="primary" data-close>Play ${level.day} →</button>
    </div>`;
  menu.querySelector<HTMLButtonElement>("[data-close]")!.addEventListener("click", () => toggleMenu(false));
}
function toggleMenu(show: boolean): void {
  menu.hidden = !show;
  // The day's intro follows the menu, until the first run has started.
  intro.hidden = show || timeline.runsStarted > 0;
  // Keyboard users land on the dialog's main button.
  const dialog = show ? menu : intro.hidden ? null : intro;
  dialog?.querySelector<HTMLElement>(show ? "a.day.current, [data-close]" : "button")?.focus({ preventScroll: true });
}
document.querySelector<HTMLButtonElement>("#week")!.addEventListener("click", (e) => {
  toggleMenu(menu.hidden);
  (e.currentTarget as HTMLButtonElement).blur();
});
menu.addEventListener("click", (e) => {
  if (e.target === menu) toggleMenu(false);
});
window.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!menu.hidden) toggleMenu(false);
  else intro.hidden = true;
});
intro.addEventListener("click", (e) => {
  if (e.target === intro) intro.hidden = true;
});
renderMenu();
// Open on the title screen unless a day was asked for in the URL.
toggleMenu(!params.has("level"));

// Plan view toggle (also P): routes, crossing times, before each replay.
const planButton = document.querySelector<HTMLButtonElement>("#plan")!;
const showPlan = (): void => {
  planButton.innerHTML = `<span class="icon">🗺</span><span class="label">Plan ${planOn ? "on" : "off"}</span>`;
  planButton.classList.toggle("off", !planOn);
  scene?.setPlanVisible(planOn);
};
planButton.addEventListener("click", () => {
  planOn = !planOn;
  showPlan();
  planButton.blur();
});
window.addEventListener("keydown", (e) => {
  if (e.key === "p" || e.key === "P") {
    planOn = !planOn;
    showPlan();
  }
});
showPlan();

// Sound toggle (also M). Sounds start only after a click or key press, as browsers require.
const mute = document.querySelector<HTMLButtonElement>("#mute")!;
const showMute = (): void => {
  mute.innerHTML = `<span class="icon">${sfx.muted ? "🔇" : "🔊"}</span><span class="label">Sound ${sfx.muted ? "off" : "on"}</span>`;
};
mute.addEventListener("click", () => {
  sfx.setMuted(!sfx.muted);
  showMute();
  mute.blur();
});
window.addEventListener("keydown", (e) => {
  if (e.key === "m" || e.key === "M") {
    sfx.setMuted(!sfx.muted);
    showMute();
  }
});
showMute();

new Phaser.Game({
  type: Phaser.AUTO,
  parent: "stage",
  width: puzzle.map[0]!.length * TILE,
  height: puzzle.map.length * TILE,
  backgroundColor: "#1d2430",
  pixelArt: true,
  // All sound is ours (src/game/sfx.ts). Phaser's own sound system would create an AudioContext at
  // boot, before any click, which Chrome blocks with a console warning on every page load.
  audio: { noAudio: true },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_HORIZONTALLY },
  scene: [scene],
});
