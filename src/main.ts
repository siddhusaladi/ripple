// Browser entry: wires the headless simulation (via TimelineController) to Phaser and the DOM.
import Phaser from "phaser";
import { barksFor } from "./game/barks";
import { GameScene } from "./game/GameScene";
import { Sfx } from "./game/sfx";
import { TILE, labelAnchors } from "./game/sprites";
import { TimelineController } from "./game/TimelineController";
import { PUZZLE_001 } from "./puzzles";
import type { SimEvent } from "./simulation/types";
import { Bubbles } from "./ui/bubbles";
import { Controls } from "./ui/controls";
import "./ui/style.css";

const puzzle = PUZZLE_001;
const timeline = new TimelineController(puzzle);
const sfx = new Sfx();

// Size the stage to the map so the canvas fills it without letterboxing.
document.querySelector<HTMLElement>("#stage")!.style.aspectRatio = `${puzzle.map[0]!.length} / ${puzzle.map.length}`;
document.querySelector<HTMLElement>("#title")!.textContent = `Puzzle ${puzzle.id.replace("puzzle-", "")}: ${puzzle.title}`;

// DOM overlay on the map: name tags, outcome banner, clock, speech bubbles. Crisp text at any size (D6).
const stage = document.querySelector<HTMLElement>("#stage")!;
const overlay = document.createElement("div");
overlay.className = "overlay";
const [cols, rows] = [puzzle.map[0]!.length, puzzle.map.length];
for (const anchor of labelAnchors(puzzle.map)) {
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
);

scene = new GameScene(timeline, {
  onObjectClicked: (id) => controls.selectFromScene(id),
  onSpotClicked: (id, mod) => controls.selectSpot(id, mod),
  onObjectHover: (id) => {
    scene?.setHovered(id);
    controls.highlight(id);
  },
  onFrame: () => {
    controls.render();
    bubbles.update(performance.now(), (id) => {
      const pose = timeline.actorPose(id);
      return { x: pose.x, y: pose.y, visible: timeline.phase !== "ready" };
    });
    clock.textContent = clockText(timeline.tick);
  },
  onEvents: (events, starting) => {
    const now = performance.now();
    for (const bark of barksFor(puzzle, events, starting)) bubbles.say(bark.actorId, bark.text, now);
    playSounds(events);
  },
  onTick: () => sfx.tick(),
});

// Sound toggle (also M). Sounds start only after a click or key press, as browsers require.
const mute = document.querySelector<HTMLButtonElement>("#mute")!;
const showMute = (): void => {
  mute.textContent = sfx.muted ? "🔇 Sound off" : "🔊 Sound on";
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
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_HORIZONTALLY },
  scene: [scene],
});
