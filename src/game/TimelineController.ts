// Playback of precomputed simulation results for the UI. Pure TypeScript: no Phaser, no DOM.
//
// The controller never decides outcomes. Whenever the player's selection changes, it asks the
// headless simulation for the complete result, then only moves a playhead through that
// result's snapshots. Wall-clock time (dtMs) affects *how fast* the playhead moves, never
// what happens. See DECISIONS.md D5.
import { InterventionError, runSimulation } from "../simulation";
import type {
  ActorStatus,
  Intervention,
  PuzzleDefinition,
  SimEvent,
  SimulationResult,
  Tile,
  TickSnapshot,
} from "../simulation/types";

/**
 * ready    - at tick 0, the player may choose an edit
 * playing  - playhead advancing
 * paused   - playhead stopped mid-run
 * finished - playhead at endTick; outcome revealed
 */
export type Phase = "ready" | "playing" | "paused" | "finished";

export interface ActorPose {
  readonly id: string;
  /** Tile coordinates, fractional while moving between nodes. */
  readonly x: number;
  readonly y: number;
  readonly status: ActorStatus;
  readonly waiting: boolean;
  /** Unit direction of travel for the current segment (0,0 when stationary). */
  readonly dx: number;
  readonly dy: number;
}

export const DEFAULT_TICKS_PER_SECOND = 2;
/** Playback speed near dramatic moments (see timeScale). */
export const SLOW_MOTION = 0.3;

export class TimelineController {
  readonly baseline: SimulationResult;
  private selection: Intervention[] = [];
  private current: SimulationResult;
  private head = 0;
  private state: Phase = "ready";
  private attempts = 0;
  ticksPerSecond = DEFAULT_TICKS_PER_SECOND;

  /** @param maxEdits how many objects the player may change in one replay (the level decides). */
  constructor(
    readonly puzzle: PuzzleDefinition,
    readonly maxEdits = 1,
  ) {
    this.baseline = runSimulation(puzzle, null);
    this.current = this.baseline;
  }

  // --- State --------------------------------------------------------------

  get phase(): Phase {
    return this.state;
  }

  /** The most recently chosen change, or null. */
  get selected(): Intervention | null {
    return this.selection[this.selection.length - 1] ?? null;
  }

  /** Every chosen change, oldest first. */
  get selections(): readonly Intervention[] {
    return this.selection;
  }

  selectionFor(objectId: string): Intervention | null {
    return this.selection.find((s) => s.objectId === objectId) ?? null;
  }

  /** The full result for the current selection. Hidden from the player until finished. */
  get result(): SimulationResult {
    return this.current;
  }

  /** Playhead position in ticks (fractional during playback). */
  get playhead(): number {
    return this.head;
  }

  /** The last fully reached tick. */
  get tick(): number {
    return Math.floor(this.head);
  }

  /** Number of runs the player has started (watching the original accident counts). */
  get runsStarted(): number {
    return this.attempts;
  }

  get canEdit(): boolean {
    return this.state === "ready" || this.state === "finished";
  }

  /** Scrubbing is allowed once a run has started, so it can never reveal an outcome early. */
  get canSeek(): boolean {
    return this.state !== "ready";
  }

  // --- Commands -----------------------------------------------------------

  /**
   * Adds a change for the next replay (null clears all). Choosing an already selected change
   * removes it; choosing another option for the same object replaces it; beyond maxEdits the
   * oldest change is dropped. Allowed only at tick 0 or after a run has finished, which rewinds.
   */
  select(intervention: Intervention | null): void {
    if (!this.canEdit) throw new Error("Rewind before changing the neighborhood");
    let next: Intervention[] = [];
    if (intervention !== null) {
      const existing = this.selectionFor(intervention.objectId);
      if (existing?.modificationId === intervention.modificationId) {
        next = this.selection.filter((s) => s !== existing);
      } else {
        next = [...this.selection.filter((s) => s.objectId !== intervention.objectId), intervention];
        if (next.length > this.maxEdits) next = next.slice(next.length - this.maxEdits);
      }
    }
    // runSimulation validates the interventions (throws InterventionError) before we commit to them.
    const result = next.length > 0 ? runSimulation(this.puzzle, next) : this.baseline;
    this.selection = next;
    this.current = result;
    this.rewind();
  }

  play(): void {
    if (this.state === "ready" || this.state === "finished") {
      this.head = 0;
      this.attempts += 1;
    }
    this.state = "playing";
  }

  pause(): void {
    if (this.state === "playing") this.state = "paused";
  }

  /** Back to tick 0, keeping the current selection. */
  rewind(): void {
    this.head = 0;
    this.state = "ready";
  }

  /** Back to tick 0 with no edit: the original morning. */
  reset(): void {
    this.selection = [];
    this.current = this.baseline;
    this.rewind();
  }

  /**
   * Moves the playhead to the nearest whole tick (clamped to the run) and pauses there; reaching
   * the last tick finishes the run. A view change only: the result is never recomputed.
   */
  seek(tick: number): void {
    if (!this.canSeek) throw new Error("Play the morning before scrubbing the timeline");
    this.head = Math.max(0, Math.min(Math.round(tick), this.current.endTick));
    this.state = this.head >= this.current.endTick ? "finished" : "paused";
  }

  /** One tick forward (+1) or back (-1). Mid-tick, stepping back first returns to the tick's start. */
  step(direction: 1 | -1): void {
    const from = direction > 0 ? Math.floor(this.head) : Math.ceil(this.head);
    this.seek(from + direction);
  }

  /** Events with after < tick <= upTo, in emission order. Used to fire sounds/effects once per event. */
  eventsBetween(after: number, upTo: number): SimEvent[] {
    return this.current.events.filter((e) => e.tick > after && e.tick <= upTo);
  }

  /**
   * Playback speed multiplier for dramatic pacing: slow motion just before a collision and
   * before the protagonist reaches a landmark (the moment of truth, in successful runs too, so it
   * gives nothing away). Applied by the renderer to frame time; never changes what happens.
   */
  timeScale(): number {
    for (const t of this.dramaTicks()) if (this.head > t - 1.25 && this.head < t + 0.1) return SLOW_MOTION;
    return 1;
  }

  private dramaCache: { result: SimulationResult; ticks: number[] } | null = null;

  private dramaTicks(): number[] {
    if (this.dramaCache?.result !== this.current) {
      const ticks = this.current.events
        .filter((e) => e.type === "collision" || (e.type === "entered_landmark" && e.actorId === this.puzzle.protagonist))
        .map((e) => e.tick);
      this.dramaCache = { result: this.current, ticks: [...new Set(ticks)] };
    }
    return this.dramaCache.ticks;
  }

  /** Advances the playhead by real elapsed time. Purely visual pacing. */
  update(dtMs: number): void {
    if (this.state !== "playing" || dtMs <= 0) return;
    this.head = Math.min(this.head + (dtMs / 1000) * this.ticksPerSecond, this.current.endTick);
    if (this.head >= this.current.endTick) this.state = "finished";
  }

  // --- Views for rendering --------------------------------------------------

  snapshot(tick: number = this.tick): TickSnapshot {
    const snaps = this.current.snapshots;
    return snaps[Math.max(0, Math.min(tick, snaps.length - 1))]!;
  }

  /** Events that have happened by the current playhead (tick 0 setup events included). */
  visibleEvents(): SimEvent[] {
    return this.current.events.filter((e) => e.tick <= this.tick);
  }

  actorPose(actorId: string): ActorPose {
    return this.poseIn(this.current, actorId);
  }

  /**
   * Where this actor was at the same moment of the original (unedited) morning, for drawing a
   * faded "ghost". Null when there is nothing to compare: no edit is selected, or the actor is in
   * the same place and state as in the original. After the original morning ended, its final
   * state stays visible (e.g. where Maya would have been hit).
   */
  ghostPose(actorId: string): ActorPose | null {
    if (this.selection.length === 0) return null;
    const now = this.poseIn(this.current, actorId);
    const then = this.poseIn(this.baseline, actorId);
    return now.x === then.x && now.y === then.y && now.status === then.status ? null : then;
  }

  private poseIn(result: SimulationResult, actorId: string): ActorPose {
    const t = this.tick;
    const snaps = result.snapshots;
    const at = (tick: number): TickSnapshot => snaps[Math.max(0, Math.min(tick, snaps.length - 1))]!;
    const from = this.findActor(at(t), actorId);
    const to = this.findActor(at(t + 1), actorId);
    const a = this.nodeTile(from.node);
    const b = this.nodeTile(to.node);
    // Only interpolate while the actor is still active at the start of the segment.
    const frac = from.status === "active" && t < result.endTick ? this.head - t : 0;
    const dx = Math.sign(b.x - a.x);
    const dy = Math.sign(b.y - a.y);
    return {
      id: actorId,
      x: a.x + (b.x - a.x) * frac,
      y: a.y + (b.y - a.y) * frac,
      status: from.status,
      waiting: from.waiting,
      dx: frac > 0 ? dx : 0,
      dy: frac > 0 ? dy : 0,
    };
  }

  /** Where an editable object should be drawn under the current selection. */
  objectTile(objectId: string): Tile {
    const obj = this.puzzle.objects.find((o) => o.id === objectId);
    if (!obj) throw new InterventionError(`Unknown object "${objectId}"`);
    const chosen = this.selectionFor(objectId);
    if (obj.kind === "obstacle" && chosen) {
      const mod = obj.modifications.find((m) => m.id === chosen.modificationId);
      if (mod) return mod.tile;
    }
    return obj.tile;
  }

  /**
   * The direction an actor faces (unit steps in tiles): the segment it is on or about to take,
   * else its most recent movement, else the first step of its planned route, else east.
   */
  heading(actorId: string): { dx: number; dy: number } {
    return this.headingIn(this.current, actorId);
  }

  /** Facing of the actor's ghost (the original morning). */
  ghostHeading(actorId: string): { dx: number; dy: number } {
    return this.headingIn(this.baseline, actorId);
  }

  private headingIn(result: SimulationResult, actorId: string): { dx: number; dy: number } {
    const snaps = result.snapshots;
    const tileAt = (i: number): Tile => this.nodeTile(this.findActor(snaps[Math.max(0, Math.min(i, snaps.length - 1))]!, actorId).node);
    const step = (i: number): { dx: number; dy: number } | null => {
      const a = tileAt(i);
      const b = tileAt(i + 1);
      return a.x === b.x && a.y === b.y ? null : { dx: Math.sign(b.x - a.x), dy: Math.sign(b.y - a.y) };
    };
    for (let i = this.tick; i >= 0; i--) {
      const s = step(i);
      if (s) return s;
    }
    for (let i = this.tick + 1; i < snaps.length - 1; i++) {
      const s = step(i);
      if (s) return s;
    }
    const plan = result.events.find((e) => e.type === "route_planned" && e.actorId === actorId);
    if (plan?.type === "route_planned" && plan.nodes.length > 1) {
      const a = this.nodeTile(plan.nodes[0]!);
      const b = this.nodeTile(plan.nodes[1]!);
      return { dx: Math.sign(b.x - a.x), dy: Math.sign(b.y - a.y) };
    }
    return { dx: 1, dy: 0 };
  }

  signalGreen(signalId: string): boolean {
    return this.snapshot().signals.find((s) => s.id === signalId)?.green ?? true;
  }

  private findActor(snap: TickSnapshot, actorId: string) {
    const actor = snap.actors.find((a) => a.id === actorId);
    if (!actor) throw new Error(`Unknown actor "${actorId}"`);
    return actor;
  }

  private nodeTile(nodeId: string): Tile {
    const node = this.puzzle.nodes.find((n) => n.id === nodeId);
    if (!node) throw new Error(`Unknown node "${nodeId}"`);
    return node;
  }
}
