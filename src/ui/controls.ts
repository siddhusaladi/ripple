// DOM controls and messages around the Phaser canvas. Reads the TimelineController and
// calls its commands; all outcome text comes from simulation events via explainRun.
import type { TimelineController } from "../game/TimelineController";
import { explainRun } from "../simulation/report";
import type { Intervention, SimEvent } from "../simulation/types";

export type ControlCommand = "select" | "deselect" | "rewind" | "reset" | "seek";

export interface ControlsHooks {
  onObjectHover(objectId: string | null): void;
  /** A player command that the page may want to react to (sound, clearing speech bubbles). */
  onCommand?(command: ControlCommand): void;
}

interface Attempt {
  readonly label: string;
  readonly success: boolean;
}

export class Controls {
  private readonly el: Record<string, HTMLElement> = {};
  /** One button per (object, modification), keyed "objectId/modificationId". */
  private readonly objectButtons = new Map<string, HTMLButtonElement>();
  private readonly attempts: Attempt[] = [];
  private lastKey = "";
  private recordedRun = -1;

  /**
   * @param banner optional element over the scene that announces the outcome when a run finishes,
   *               so the player sees it without looking away from (or scrolling past) the map.
   */
  constructor(
    root: HTMLElement,
    private readonly tl: TimelineController,
    private readonly hooks: ControlsHooks,
    private readonly banner: HTMLElement | null = null,
  ) {
    const puzzle = tl.puzzle;
    root.innerHTML = `
      <p class="story" data-el="story"></p>
      <section class="objects">
        <h2 data-el="objectsTitle"></h2>
        <div data-el="objectList"></div>
      </section>
      <div class="buttons">
        <button data-el="play" class="primary"></button>
        <button data-el="rewind" title="Back to the start of the morning (R)">⏪ Rewind</button>
        <button data-el="reset" title="Undo your change and rewind">↺ Reset</button>
      </div>
      <div class="timeline" aria-label="Timeline">
        <div class="track" data-el="track"><div class="fill" data-el="fill"></div><div data-el="markers"></div></div>
        <div class="meta">
          <span class="tick" data-el="tick"></span>
          <span class="hint" data-el="hint"></span>
          <button data-el="speed" class="speed" title="Playback speed">1×</button>
        </div>
      </div>
      <section class="result" data-el="result" hidden>
        <h2 data-el="resultTitle"></h2>
        <ul data-el="explanation"></ul>
      </section>
      <section class="attempts" data-el="attemptsBox" hidden>
        <h2>Your attempts</h2>
        <ol data-el="attemptList"></ol>
      </section>
      <details class="log">
        <summary>Simulation event log</summary>
        <ol data-el="log"></ol>
      </details>`;
    root.querySelectorAll<HTMLElement>("[data-el]").forEach((node) => (this.el[node.dataset.el!] = node));

    for (const obj of puzzle.objects) {
      for (const mod of obj.modifications) {
        const button = document.createElement("button");
        button.className = "object";
        button.innerHTML = `<strong>${obj.label}</strong><span>${mod.label}</span><small>${mod.description}</small>`;
        button.addEventListener("click", () => this.command(() => this.toggle({ objectId: obj.id, modificationId: mod.id })));
        button.addEventListener("mouseenter", () => this.hooks.onObjectHover(obj.id));
        button.addEventListener("mouseleave", () => this.hooks.onObjectHover(null));
        this.el.objectList!.append(button);
        this.objectButtons.set(`${obj.id}/${mod.id}`, button);
      }
    }

    this.el.play!.addEventListener("click", () => this.command(() => this.playPause()));
    this.el.rewind!.addEventListener("click", () => this.command(() => this.rewind()));
    this.el.reset!.addEventListener("click", () => this.command(() => this.reset()));
    this.el.speed!.addEventListener("click", () => {
      tl.ticksPerSecond = tl.ticksPerSecond === 2 ? 5 : 2;
      this.el.speed!.textContent = tl.ticksPerSecond === 2 ? "1×" : "2.5×";
    });
    // Timeline scrubbing: press or drag on the track to jump to that tick (once a run has started).
    const track = this.el.track!;
    const seekTo = (clientX: number): void => {
      const box = track.getBoundingClientRect();
      this.command(() => {
        tl.seek(((clientX - box.left) / Math.max(box.width, 1)) * tl.result.endTick);
        this.hooks.onCommand?.("seek");
      });
    };
    track.addEventListener("pointerdown", (e) => {
      if (!tl.canSeek) return;
      track.setPointerCapture(e.pointerId);
      seekTo(e.clientX);
    });
    track.addEventListener("pointermove", (e) => {
      if (track.hasPointerCapture(e.pointerId)) seekTo(e.clientX);
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === " ") {
        // Space always means play/pause, even when a panel button has focus. preventDefault stops
        // the browser from also "clicking" the focused button: on an object button that click
        // removed the player's edit (BUG_LOG B4). Enter still activates a focused button.
        e.preventDefault();
        if (!e.repeat) this.command(() => this.playPause());
      } else if (e.key === "r" || e.key === "R") {
        this.command(() => this.rewind());
      } else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && tl.canSeek) {
        e.preventDefault();
        this.command(() => {
          tl.step(e.key === "ArrowRight" ? 1 : -1);
          this.hooks.onCommand?.("seek");
        });
      }
    });
    this.render();
  }

  /**
   * Clicking an object in the scene cycles through its options: first option, next option, ...,
   * then back to unchanged.
   */
  selectFromScene(objectId: string): void {
    const obj = this.tl.puzzle.objects.find((o) => o.id === objectId);
    if (!obj) return;
    const current = this.tl.selectionFor(objectId);
    const index = current ? obj.modifications.findIndex((m) => m.id === current.modificationId) : -1;
    const next = obj.modifications[index + 1] ?? obj.modifications[index]!; // past the last option: same again = remove
    this.command(() => this.toggle({ objectId, modificationId: next.id }));
  }

  /** Clicking a target spot on the map chooses that placement. */
  selectSpot(objectId: string, modificationId: string): void {
    this.command(() => this.toggle({ objectId, modificationId }));
  }

  highlight(objectId: string | null): void {
    for (const [key, button] of this.objectButtons) button.classList.toggle("hover", objectId !== null && key.startsWith(`${objectId}/`));
  }

  /** Runs a player command and refreshes the panel immediately, instead of on the next Phaser frame. */
  private command(action: () => void): void {
    action();
    this.render();
  }

  private toggle(intervention: Intervention): void {
    if (!this.tl.canEdit) return; // edits only at tick 0 or after a run; buttons are disabled meanwhile
    this.tl.select(intervention);
    const chosen = this.tl.selectionFor(intervention.objectId)?.modificationId === intervention.modificationId;
    this.hooks.onCommand?.(chosen ? "select" : "deselect");
  }

  private rewind(): void {
    if (this.tl.phase === "ready") return;
    this.tl.rewind();
    this.hooks.onCommand?.("rewind");
  }

  private reset(): void {
    this.tl.reset();
    this.hooks.onCommand?.("reset");
  }

  private playPause(): void {
    if (this.tl.phase === "playing") this.tl.pause();
    else this.tl.play();
  }

  /** Called every frame; only touches the DOM when something visible changed. */
  render(): void {
    const tl = this.tl;
    const result = tl.result;
    this.el.fill!.style.width = `${(tl.playhead / Math.max(result.endTick, 1)) * 100}%`;

    const picks = tl.selections.map((s) => `${s.objectId}/${s.modificationId}`).join(",");
    const key = [tl.phase, tl.tick, picks, result.endTick, tl.ticksPerSecond].join("|");
    if (key === this.lastKey) return;
    this.lastKey = key;

    const finished = tl.phase === "finished";
    if (finished && this.recordedRun !== tl.runsStarted) {
      this.recordedRun = tl.runsStarted;
      this.attempts.push({ label: this.describeSelection(), success: result.success });
    }

    this.el.story!.textContent = this.storyText();
    this.el.play!.textContent =
      tl.phase === "playing" ? "⏸ Pause" : tl.phase === "paused" ? "▶ Resume" : finished ? "▶ Replay" : tl.runsStarted === 0 ? "▶ Play" : "▶ Replay";
    (this.el.rewind as HTMLButtonElement).disabled = tl.phase === "ready";
    (this.el.reset as HTMLButtonElement).disabled = tl.phase === "ready" && tl.selections.length === 0;
    this.el.objectsTitle!.textContent =
      tl.maxEdits === 1 ? "Change one thing" : `Change up to ${tl.maxEdits} things (${tl.selections.length}/${tl.maxEdits})`;
    this.el.tick!.textContent = `t = ${tl.tick} s${finished ? " (end)" : ""}`;
    this.el.track!.classList.toggle("seekable", tl.canSeek);
    this.el.track!.title = tl.canSeek ? "Drag to scrub through the morning; ←/→ step one second" : "";
    this.el.hint!.textContent = tl.canSeek ? "drag or ←/→ to step" : "";

    for (const [key, button] of this.objectButtons) {
      const [objectId, modId] = key.split("/");
      button.classList.toggle("selected", tl.selectionFor(objectId!)?.modificationId === modId);
      button.disabled = tl.phase === "playing" || tl.phase === "paused";
    }

    this.renderMarkers(tl.visibleEvents(), result.endTick);

    const resultBox = this.el.result!;
    resultBox.hidden = !finished;
    resultBox.classList.toggle("success", finished && result.success);
    resultBox.classList.toggle("failure", finished && !result.success);
    if (finished) {
      const hero = tl.puzzle.actors.find((a) => a.id === tl.puzzle.protagonist)?.label ?? "The pedestrian";
      this.el.resultTitle!.textContent = result.success ? `${hero} made it!` : `${hero} didn't make it.`;
      this.el.explanation!.replaceChildren(...explainRun(tl.puzzle, result, tl.baseline).map((line) => li(line)));
    }
    if (this.banner) {
      this.banner.hidden = !finished;
      this.banner.className = `banner ${result.success ? "success" : "failure"}`;
      this.banner.textContent = finished ? `${result.success ? "✔" : "✘"} ${this.el.resultTitle!.textContent}` : "";
    }

    this.el.attemptsBox!.hidden = this.attempts.length === 0;
    this.el.attemptList!.replaceChildren(...this.attempts.map((a) => li(`${a.success ? "✔" : "✘"} ${a.label}`)));

    this.el.log!.replaceChildren(...tl.visibleEvents().map((e) => li(friendlyEvent(tl, e))));
  }

  private storyText(): string {
    const tl = this.tl;
    const change = this.describeSelection();
    switch (tl.phase) {
      case "ready":
        if (tl.runsStarted === 0 && tl.selected === null) return `${tl.puzzle.intro} Press Play to watch the morning unfold.`;
        if (tl.selected === null) return "Rewound to 7:00. Pick what to change (buttons, or click things on the map), then press Replay.";
        return `Change ready: ${change}. Press Replay to see what happens.`;
      case "playing":
        return tl.selected === null
          ? "Watching the original morning…"
          : `Replaying with your change: ${change}. Faded figures show the original morning.`;
      case "paused":
        return `Paused at t = ${tl.tick} s. Press Space to resume, or Rewind to change something.`;
      case "finished":
        if (tl.result.success) return "You broke the chain. Try the other objects to see what else would have worked.";
        return tl.selected === null
          ? "That was the accident. Rewind and change one thing in the neighborhood."
          : "Something changed, but not enough. Rewind and try a different object.";
    }
  }

  private describeSelection(): string {
    if (this.tl.selections.length === 0) return "No change";
    return this.tl.selections
      .map((sel) => {
        const obj = this.tl.puzzle.objects.find((o) => o.id === sel.objectId);
        const mod = obj?.modifications.find((m) => m.id === sel.modificationId);
        return `${obj?.label ?? sel.objectId}: ${mod?.label ?? sel.modificationId}`;
      })
      .join(" + ");
  }

  private renderMarkers(events: readonly SimEvent[], endTick: number): void {
    const markers: HTMLElement[] = [];
    const seen = new Set<string>();
    for (const e of events) {
      let kind: string | null = null;
      if (e.type === "collision") kind = "crash";
      else if (e.type === "waited_at_signal") kind = "wait";
      else if (e.type === "arrived" && e.actorId === this.tl.puzzle.protagonist) kind = "safe";
      if (!kind || seen.has(`${kind}${e.tick}`)) continue;
      seen.add(`${kind}${e.tick}`);
      const m = document.createElement("span");
      m.className = `marker ${kind}`;
      m.style.left = `${(e.tick / Math.max(endTick, 1)) * 100}%`;
      m.title = `t=${e.tick}: ${kind}`;
      markers.push(m);
    }
    this.el.markers!.replaceChildren(...markers);
  }
}

function li(text: string): HTMLLIElement {
  const item = document.createElement("li");
  item.textContent = text;
  return item;
}

/** Player-facing wording for the event log. */
function friendlyEvent(tl: TimelineController, e: SimEvent): string {
  const p = tl.puzzle;
  const actor = (id: string): string => p.actors.find((a) => a.id === id)?.label ?? id;
  const t = `t=${e.tick}`;
  switch (e.type) {
    case "object_modified":
      return `${t} ${p.objects.find((o) => o.id === e.objectId)?.label ?? e.objectId} changed`;
    case "route_planned":
      return `${t} ${actor(e.actorId)} sets off (${e.segments} steps)`;
    case "route_changed":
      return `${t} ${actor(e.actorId)} picks a new route (${e.baselineSegments ?? "?"} → ${e.segments} steps)`;
    case "no_route":
      return `${t} ${actor(e.actorId)} has no way through`;
    case "waited_at_signal":
      return `${t} ${actor(e.actorId)} waits at a red light`;
    case "entered_landmark":
      return `${t} ${actor(e.actorId)} reaches ${p.landmarks.find((l) => l.id === e.landmarkId)?.label ?? e.landmarkId}`;
    case "collision":
      return `${t} CRASH: ${e.actorIds.map(actor).join(" and ")}`;
    case "died":
      return `${t} ${actor(e.actorId)} is killed`;
    case "arrived":
      return `${t} ${actor(e.actorId)} arrives`;
    case "completed":
      return `${t} end of the morning`;
  }
}
