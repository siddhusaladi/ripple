// DOM controls and messages around the Phaser canvas. Reads the TimelineController and
// calls its commands; all outcome text comes from simulation events via explainRun.
import { starText } from "../game/campaign";
import { actorColor, cycleOf, greenAt, plannedRoutes, stopLines } from "../game/plan";
import type { TimelineController } from "../game/TimelineController";
import { explainRun } from "../simulation/report";
import type { Intervention, SimEvent, SimulationResult } from "../simulation/types";

/** Campaign information for the panel: goals, hints, scoring, and where to go next. */
export interface LevelView {
  /** Goal sentences, in star order. */
  readonly goals: readonly string[];
  readonly hints: readonly string[];
  score(result: SimulationResult): { readonly met: readonly boolean[]; readonly stars: number };
  /** Best stars so far on this level. */
  best(): number;
  /** A run finished with this many stars (the page saves progress). */
  onScored(stars: number): void;
  /** Shown after a three-star run. */
  readonly perfect: string;
  readonly next: { readonly label: string; readonly href: string } | null;
  /** Replays with changes allowed for the 🧠 Planner badge. */
  readonly par: number;
  /** Whether the badge was already earned on this level. */
  planner(): boolean;
  /** The badge was earned in this run. */
  onPlanner(): void;
}

export type ControlCommand = "select" | "deselect" | "rewind" | "reset" | "seek";

export interface ControlsHooks {
  onObjectHover(objectId: string | null): void;
  /** A player command that the page may want to react to (sound, clearing speech bubbles). */
  onCommand?(command: ControlCommand): void;
}

interface Attempt {
  readonly label: string;
  readonly success: boolean;
  readonly stars: number | null;
}

export class Controls {
  private readonly el: Record<string, HTMLElement> = {};
  /** One button per (object, modification), keyed "objectId/modificationId". */
  private readonly objectButtons = new Map<string, HTMLButtonElement>();
  /** Per object: the note line under its options, and (lights) the schedule strip. */
  private readonly groups = new Map<string, { note: HTMLElement; strip: HTMLElement | null }>();
  /** The option under the pointer, previewed in its note and strip. */
  private preview: Intervention | null = null;
  private readonly attempts: Attempt[] = [];
  private lastKey = "";
  private recordedRun = -1;
  private hintsShown = 0;
  /** Finished runs that had at least one change (for the Planner badge). */
  private changedRuns = 0;
  private plannerNow = false;
  private lastScore: { met: readonly boolean[]; stars: number } | null = null;

  /**
   * @param banner optional element over the scene that announces the outcome when a run finishes,
   *               so the player sees it without looking away from (or scrolling past) the map.
   */
  constructor(
    root: HTMLElement,
    private readonly tl: TimelineController,
    private readonly hooks: ControlsHooks,
    private readonly banner: HTMLElement | null = null,
    private readonly level: LevelView | null = null,
    /** Where the playback bar goes (under the map); inside the panel if null. */
    transport: HTMLElement | null = null,
  ) {
    const puzzle = tl.puzzle;
    const panelHtml = `
      <p class="story" data-el="story"></p>
      <section class="result" data-el="result" hidden>
        <div class="result-head"><h2 data-el="resultTitle"></h2><span class="result-stars" data-el="resultStars"></span></div>
        <ul data-el="explanation"></ul>
        <a class="next-button" data-el="next" hidden></a>
      </section>
      <section class="goals" data-el="goalsBox" hidden>
        <div class="goals-head">
          <h2>Goals</h2>
          <span class="best" data-el="best"></span>
          <button data-el="hintButton" class="hint-button" title="Reveal a hint">💡 Hint</button>
        </div>
        <ul data-el="goals"></ul>
        <p class="planner" data-el="planner"></p>
        <ul class="hint-text" data-el="hintText" hidden></ul>
      </section>
      <section class="objects">
        <h2 data-el="objectsTitle"></h2>
        <div data-el="objectList"></div>
      </section>
      <section class="attempts" data-el="attemptsBox" hidden>
        <h2>Your attempts</h2>
        <ol data-el="attemptList"></ol>
      </section>
      <details class="log">
        <summary>Simulation event log</summary>
        <ol data-el="log"></ol>
      </details>`;
    const transportHtml = `
      <div class="buttons">
        <button data-el="play" class="primary"></button>
        <button data-el="rewind" title="Back to the start of the morning (R)">⏪<span class="label"> Rewind</span></button>
        <button data-el="reset" title="Undo your changes and rewind">↺<span class="label"> Reset</span></button>
      </div>
      <div class="timeline" aria-label="Timeline">
        <div class="track" data-el="track"><div class="fill" data-el="fill"></div><div data-el="markers"></div></div>
        <div class="meta">
          <span class="tick" data-el="tick"></span>
          <span class="hint" data-el="hint"></span>
          <button data-el="speed" class="speed" title="Playback speed">1×</button>
        </div>
      </div>`;
    root.innerHTML = panelHtml;
    const roots = [root];
    if (transport) {
      transport.innerHTML = transportHtml;
      roots.push(transport);
    } else {
      root.insertAdjacentHTML("beforeend", transportHtml);
    }
    for (const r of roots) {
      r.querySelectorAll<HTMLElement>("[data-el]").forEach((node) => {
        const key = node.dataset.el!;
        if (key in this.el) throw new Error(`Duplicate data-el "${key}" in the control panel`);
        this.el[key] = node;
      });
    }

    for (const obj of puzzle.objects) {
      const group = document.createElement("div");
      group.className = "object-group";
      const heading = document.createElement("h3");
      heading.className = "object-name";
      heading.textContent = obj.label;
      const chips = document.createElement("div");
      chips.className = obj.kind === "traffic_light" && obj.modifications.length >= 5 ? "chips dial" : "chips";
      const note = document.createElement("p");
      note.className = "option-note";
      group.append(heading, chips, note);
      let strip: HTMLElement | null = null;
      if (obj.kind === "traffic_light") {
        strip = document.createElement("div");
        strip.className = "strip";
        group.append(strip);
      }
      this.groups.set(obj.id, { note, strip });
      for (const mod of obj.modifications) {
        const button = document.createElement("button");
        button.className = "object";
        button.dataset.object = obj.id;
        button.dataset.modification = mod.id;
        button.textContent = mod.label;
        button.title = mod.description;
        button.addEventListener("click", () => this.command(() => this.toggle({ objectId: obj.id, modificationId: mod.id })));
        // Hover previews are for mice only: a touch "hover" would stick after the tap.
        button.addEventListener("pointerenter", (e) => {
          if (e.pointerType !== "mouse") return;
          this.hooks.onObjectHover(obj.id);
          this.preview = { objectId: obj.id, modificationId: mod.id };
          this.renderOptions();
        });
        button.addEventListener("pointerleave", (e) => {
          if (e.pointerType !== "mouse") return;
          this.hooks.onObjectHover(null);
          this.preview = null;
          this.renderOptions();
        });
        chips.append(button);
        this.objectButtons.set(`${obj.id}/${mod.id}`, button);
      }
      this.el.objectList!.append(group);
    }

    if (this.level) {
      this.el.goalsBox!.hidden = false;
      this.el.hintButton!.addEventListener("click", () => {
        this.hintsShown = Math.min(this.hintsShown + 1, this.level!.hints.length);
        this.renderHints();
      });
      this.renderHints();
      if (this.level.next) {
        (this.el.next as HTMLAnchorElement).href = this.level.next.href;
        this.el.next!.textContent = this.level.next.label;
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
      // While the week menu or a day's intro is open, the game behind it ignores shortcuts
      // (and Space/Enter go to the dialog's focused button as usual).
      if (document.querySelector(".menu:not([hidden])")) return;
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
      this.lastScore = this.level ? this.level.score(result) : null;
      if (tl.selections.length > 0) this.changedRuns += 1;
      this.plannerNow = false;
      if (this.level && this.lastScore?.stars === 3 && this.changedRuns <= this.level.par) {
        this.plannerNow = true;
        this.level.onPlanner();
      }
      this.attempts.push({ label: this.describeSelection(), success: result.success, stars: this.lastScore?.stars ?? null });
      if (this.level && this.lastScore) this.level.onScored(this.lastScore.stars);
      // Bring the new result into view once (the panel may be scrolled down to the options).
      requestAnimationFrame(() => this.revealResult());
    }
    if (!finished) this.lastScore = null;
    this.renderGoals();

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

    this.renderOptions();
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
    const stars = this.lastScore ? ` ${starText(this.lastScore.stars)}${this.plannerNow ? " 🧠" : ""}` : "";
    this.el.resultStars!.textContent = finished && this.lastScore ? `${starText(this.lastScore.stars)}${this.plannerNow ? "  🧠 Planner!" : ""}` : "";
    this.el.next!.hidden = !(finished && this.level?.next && (this.lastScore?.stars ?? 0) >= 1);
    if (this.banner) {
      this.banner.hidden = !finished;
      this.banner.className = `banner ${result.success ? "success" : "failure"}`;
      this.banner.textContent = finished ? `${result.success ? "✔" : "✘"} ${this.el.resultTitle!.textContent}${stars}` : "";
    }

    this.el.attemptsBox!.hidden = this.attempts.length === 0;
    this.el.attemptList!.replaceChildren(
      ...this.attempts.map((a) => li(`${a.stars === null ? (a.success ? "✔" : "✘") : starText(a.stars)} ${a.label}`)),
    );

    this.el.log!.replaceChildren(...tl.visibleEvents().map((e) => li(friendlyEvent(tl, e))));
  }

  private storyText(): string {
    const tl = this.tl;
    const change = this.describeSelection();
    switch (tl.phase) {
      case "ready":
        if (tl.runsStarted === 0 && tl.selected === null) {
          return this.level ? "Press Play to watch the morning unfold." : `${tl.puzzle.intro} Press Play to watch the morning unfold.`;
        }
        if (tl.selected === null) return "Rewound to 7:00. Pick what to change (buttons, or click things on the map), then press Replay.";
        return `Change ready: ${change}. Press Replay to see what happens.`;
      case "playing":
        return tl.selected === null
          ? "Watching the original morning…"
          : `Replaying with your change: ${change}. Faded figures show the original morning.`;
      case "paused":
        return `Paused at t = ${tl.tick} s. Press Space to resume, or Rewind to change something.`;
      case "finished":
        if (this.level && this.lastScore && tl.result.success) {
          const hero = tl.puzzle.actors.find((a) => a.id === tl.puzzle.protagonist)?.label ?? "They";
          const missing = this.level.goals[this.lastScore.stars];
          if (this.lastScore.stars >= this.level.goals.length) return `★★★ ${this.level.perfect}`;
          if (this.lastScore.stars === 1) return `${hero} made it... but someone else paid for it. Rewind: can you save everyone?`;
          return `${hero} made it! For the last star: ${missing?.toLowerCase() ?? "find a cleaner way"}.`;
        }
        if (tl.result.success) return "You broke the chain. Try the other objects to see what else would have worked.";
        return tl.selected === null
          ? "That was the accident. Rewind and change one thing in the neighborhood."
          : "Something changed, but not enough. Rewind and try a different object.";
    }
  }

  /**
   * Scrolls just enough to show the result's top: inside the panel when it scrolls on its own
   * (wide and landscape layouts), otherwise the page, below the pinned map on phones. Never
   * scrolls the page on wide screens (that moved the whole layout at the end of every run).
   */
  private revealResult(): void {
    const box = this.el.result!;
    const panel = box.closest<HTMLElement>("#panel");
    const margin = 8;
    if (panel && getComputedStyle(panel).overflowY !== "visible") {
      const offset = box.getBoundingClientRect().top - panel.getBoundingClientRect().top;
      if (offset < 0 || offset > panel.clientHeight - 40) panel.scrollTo({ top: panel.scrollTop + offset - margin, behavior: "smooth" });
      return;
    }
    const pinned = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sticky-h")) || 0;
    const top = box.getBoundingClientRect().top;
    if (top < pinned || top > window.innerHeight - 60) window.scrollBy({ top: top - pinned - margin, behavior: "smooth" });
  }

  /** Notes under each object's options, and each light's schedule (previewing the hovered option). */
  private renderOptions(): void {
    const tl = this.tl;
    const puzzle = tl.puzzle;
    const stops = stopLines(puzzle, plannedRoutes(puzzle, tl.result));
    for (const obj of puzzle.objects) {
      const group = this.groups.get(obj.id)!;
      const previewing = this.preview?.objectId === obj.id ? this.preview : null;
      const chosen = previewing ?? tl.selectionFor(obj.id);
      const mod = obj.modifications.find((m) => m.id === chosen?.modificationId);
      // Always exactly one line (CSS ellipsis), so hovering or choosing never moves the layout.
      const noteText = mod ? `${previewing && !tl.selectionFor(obj.id) ? "Try: " : ""}${mod.description}` : "";
      if (group.note.textContent !== noteText) {
        group.note.textContent = noteText;
        group.note.title = noteText;
      }
      if (!group.strip) continue;
      const stripKey = `${chosen?.modificationId ?? "-"}|${previewing ? "p" : ""}|${stops.map((s) => `${s.signalId}${s.arrives}`).join(",")}`;
      if (group.strip.dataset.key === stripKey) continue;
      group.strip.dataset.key = stripKey;
      const others = tl.selections.filter((s) => s.objectId !== obj.id);
      const cycle = cycleOf(puzzle, obj.id, chosen ? [...others, chosen] : others);
      const mine = stops.filter((s) => s.signalId === obj.id);
      const last = Math.min(36, Math.max(15, ...mine.map((s) => s.arrives + 8)));
      const cells = Array.from({ length: last + 1 }, (_, t) => {
        const green = greenAt(cycle, t);
        return `<span class="cell ${green ? "g" : "r"}" title="7:00:${String(t).padStart(2, "0")} ${green ? "green" : "red"}">${t % 4 === 0 ? t : ""}</span>`;
      }).join("");
      const arrows = mine
        .map((s) => {
          const who = puzzle.actors.find((a) => a.id === s.actorId)?.label ?? s.actorId;
          const at = s.arrives + 1;
          return `<span class="arrive" style="grid-column:${at + 1};color:${actorColor(puzzle, s.actorId)}" title="${who} reaches this light at :${s.arrives} and first tries to go at :${at}">▲</span>`;
        })
        .join("");
      group.strip.innerHTML = `<div class="cells" style="grid-template-columns:repeat(${last + 1},1fr)">${cells}</div><div class="cells arrows" style="grid-template-columns:repeat(${last + 1},1fr)">${arrows}</div>`;
      group.strip.classList.toggle("previewing", previewing !== null);
    }
  }

  private renderGoals(): void {
    if (!this.level) return;
    const score = this.lastScore;
    this.el.best!.textContent = `best ${starText(this.level.best())}${this.level.planner() ? " 🧠" : ""}`;
    const used = this.changedRuns;
    const par = this.level.par;
    this.el.planner!.textContent = this.level.planner()
      ? "🧠 Planner badge earned"
      : `🧠 Planner: ★★★ within ${par} replay${par > 1 ? "s" : ""} · used ${used}`;
    this.el.planner!.classList.toggle("lost", !this.level.planner() && used >= par && (score?.stars ?? 0) < 3);
    this.el.goals!.replaceChildren(
      ...this.level.goals.map((text, i) => {
        const item = li(text);
        if (score) item.className = score.met[i] ? "met" : "missed";
        return item;
      }),
    );
  }

  private renderHints(): void {
    if (!this.level) return;
    const { hints } = this.level;
    this.el.hintButton!.textContent = this.hintsShown >= hints.length ? "💡 All hints shown" : `💡 Hint (${this.hintsShown}/${hints.length})`;
    (this.el.hintButton as HTMLButtonElement).disabled = this.hintsShown >= hints.length;
    this.el.hintText!.hidden = this.hintsShown === 0;
    this.el.hintText!.replaceChildren(...hints.slice(0, this.hintsShown).map((h) => li(h)));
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
