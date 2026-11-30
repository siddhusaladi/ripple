// Phaser rendering of a TimelineController. This scene draws state; it never computes it.
// Positions, statuses, signal colors, and object placement all come from the controller,
// which in turn reads precomputed simulation snapshots.
import Phaser from "phaser";
import type { SimEvent } from "../simulation/types";
import { actorColor, plannedRoutes } from "./plan";
import type { ActorPose, TimelineController } from "./TimelineController";
import {
  ACTOR_FRAMES,
  APPEARANCE_FRAMES,
  BIKE_SYMBOL_FRAME,
  BIKE_SYMBOL_TILES,
  GROUND_FRAMES,
  OBJECT_FRAMES,
  OVERLAY_FRAMES,
  SHEET_KEY,
  SHEET_URL,
  TILE,
} from "./sprites";

export interface SceneHooks {
  /** Player clicked an editable object in the scene. */
  onObjectClicked(objectId: string): void;
  /** Player clicked a target spot where an obstacle could be moved. */
  onSpotClicked(objectId: string, modificationId: string): void;
  /** Pointer entered (id) or left (null) an editable object. */
  onObjectHover(objectId: string | null): void;
  /** Called once per frame after the playhead advances, so the DOM UI can refresh. */
  onFrame(): void;
  /**
   * Events the playhead just reached during playback (each fires once; scrubbing fires none).
   * `starting` is true on the first frame of a run, with the tick-0 setup events.
   */
  onEvents(events: readonly SimEvent[], starting: boolean): void;
  /** The playhead entered a new whole tick during playback. */
  onTick(): void;
}

const center = (tileCoord: number): number => tileCoord * TILE + TILE / 2;

/** Silhouette color for ghosts of the original morning: reads on grass, sidewalk, and asphalt. */
const GHOST_COLOR = 0x6fd6ff;
/** A ghost who was killed in the original morning: marks where the accident would have happened. */
const GHOST_DEAD_COLOR = 0xff6b6b;

export class GameScene extends Phaser.Scene {
  private readonly actorSprites = new Map<string, Phaser.GameObjects.Container>();
  /** Faded copies showing where each actor was at the same moment of the original morning. */
  private readonly ghostSprites = new Map<string, Phaser.GameObjects.Container>();
  private readonly objectSprites = new Map<string, Phaser.GameObjects.Image>();
  private readonly highlights = new Map<string, Phaser.GameObjects.Rectangle>();
  /** Target spots for obstacle placements: dim squares the player can click. */
  private readonly spots: Array<{ objectId: string; modId: string; tile: { x: number; y: number }; rect: Phaser.GameObjects.Rectangle }> = [];
  private signalLamp: Phaser.GameObjects.Arc | null = null;
  private crashMarker: Phaser.GameObjects.Text | null = null;
  private hovered: string | null = null;
  private sparks: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  /** Planned routes, drawn before a replay (plan view). */
  private planGfx: Phaser.GameObjects.Graphics | null = null;
  private planDrawnFor: unknown = null;
  private planVisible = true;
  private confetti: Phaser.GameObjects.Particles.ParticleEmitter | null = null;

  /** @param appearance sprite name per actor id (APPEARANCE_FRAMES); others use their kind's default. */
  constructor(
    private readonly timeline: TimelineController,
    private readonly hooks: SceneHooks,
    private readonly appearance: Readonly<Record<string, string>> = {},
  ) {
    super("game");
  }

  /** Shows or hides the planned route lines (plan view). */
  setPlanVisible(visible: boolean): void {
    this.planVisible = visible;
  }

  /** Highlights an object from outside the scene (e.g. hovering its DOM button). */
  setHovered(objectId: string | null): void {
    this.hovered = objectId;
  }

  preload(): void {
    this.load.spritesheet(SHEET_KEY, SHEET_URL, { frameWidth: TILE, frameHeight: TILE });
  }

  create(): void {
    const puzzle = this.timeline.puzzle;
    this.drawMap(puzzle.map);
    this.planGfx = this.add.graphics().setDepth(3);
    // Leaving the canvas while over an object never fires its pointerout: clear the highlight.
    this.input.on("gameout", () => this.hooks.onObjectHover(null));

    for (const obj of puzzle.objects) {
      const frame = OBJECT_FRAMES[obj.kind === "obstacle" ? obj.appearance : obj.kind] ?? 0;
      const highlight = this.add.rectangle(0, 0, TILE + 2, TILE + 2).setStrokeStyle(1, 0xffe066).setDepth(5);
      this.highlights.set(obj.id, highlight);

      const sprite = this.add.image(0, 0, SHEET_KEY, frame).setDepth(6).setInteractive({ useHandCursor: true });
      sprite.on("pointerdown", () => this.hooks.onObjectClicked(obj.id));
      sprite.on("pointerover", (pointer: Phaser.Input.Pointer) => {
        if (!pointer.wasTouch) this.hooks.onObjectHover(obj.id);
      });
      sprite.on("pointerout", () => this.hooks.onObjectHover(null));
      this.objectSprites.set(obj.id, sprite);

      if (obj.kind === "obstacle") {
        for (const mod of obj.modifications) {
          const rect = this.add
            .rectangle(center(mod.tile.x), center(mod.tile.y), TILE - 3, TILE - 3, 0xffe066, 0.16)
            .setStrokeStyle(1, 0xffe066, 0.7)
            .setDepth(4)
            .setInteractive({ useHandCursor: true });
          rect.on("pointerdown", () => this.hooks.onSpotClicked(obj.id, mod.id));
          rect.on("pointerover", (pointer: Phaser.Input.Pointer) => {
            if (!pointer.wasTouch) this.hooks.onObjectHover(obj.id);
          });
          rect.on("pointerout", () => this.hooks.onObjectHover(null));
          this.spots.push({ objectId: obj.id, modId: mod.id, tile: mod.tile, rect });
        }
      }
      if (obj.kind === "traffic_light") {
        this.signalLamp = this.add.circle(center(obj.tile.x) - 4, center(obj.tile.y) - 1, 2.5, 0x2ecc71).setDepth(7);
      }
    }

    for (const actor of puzzle.actors) {
      const frames = APPEARANCE_FRAMES[this.appearance[actor.id] ?? ""] ?? ACTOR_FRAMES[actor.kind];
      this.actorSprites.set(actor.id, this.makeActor(frames, false));
      this.ghostSprites.set(actor.id, this.makeActor(frames, true));
    }

    // Particle bursts (visual only): a 2x2 white pixel texture, tinted per emitter.
    const px = this.add.graphics();
    px.fillStyle(0xffffff).fillRect(0, 0, 2, 2).generateTexture("px", 2, 2).destroy();
    this.sparks = this.add
      .particles(0, 0, "px", {
        speed: { min: 25, max: 110 }, lifespan: 650, scale: { start: 1.3, end: 0 }, gravityY: 140,
        tint: [0xffffff, 0xffd166, 0xff6b4a, 0x9aa5b1], emitting: false,
      })
      .setDepth(30);
    this.confetti = this.add
      .particles(0, 0, "px", {
        speed: { min: 40, max: 130 }, angle: { min: 200, max: 340 }, lifespan: 1100, scale: { start: 1.4, end: 0.4 },
        gravityY: 160, rotate: { min: 0, max: 360 }, tint: [0x4cd964, 0xffe066, 0x6fd6ff, 0xff7ab6, 0xffffff], emitting: false,
      })
      .setDepth(30);

    this.crashMarker = this.add
      .text(0, 0, "!", { fontFamily: "monospace", fontSize: "12px", color: "#ff3b3b", stroke: "#000", strokeThickness: 3 })
      .setOrigin(0.5)
      .setDepth(20)
      .setVisible(false);

    this.refresh();
  }

  override update(_time: number, delta: number): void {
    const tl = this.timeline;
    const wasPlaying = tl.phase === "playing";
    const starting = wasPlaying && tl.playhead === 0;
    const fromTick = tl.tick;
    // Slow motion near the moment of truth: frame time is scaled, the result is untouched (D5).
    tl.update(delta * tl.timeScale());
    if (wasPlaying) {
      const events = tl.eventsBetween(starting ? -1 : fromTick, tl.tick);
      if (events.length > 0 || starting) {
        this.effects(events);
        this.hooks.onEvents(events, starting);
      }
      if (tl.tick > fromTick) this.hooks.onTick();
    }
    this.refresh();
    this.hooks.onFrame();
  }

  /** Each actor's planned route as a colored dotted line, before a replay. Intent only (plan.ts). */
  private drawPlan(): void {
    const tl = this.timeline;
    const gfx = this.planGfx;
    if (!gfx) return;
    gfx.setVisible(this.planVisible && tl.phase === "ready");
    if (this.planDrawnFor === tl.result) return;
    this.planDrawnFor = tl.result;
    gfx.clear();
    const puzzle = tl.puzzle;
    plannedRoutes(puzzle, tl.result).forEach((route, i) => {
      if (!route.nodes) return;
      const color = Phaser.Display.Color.HexStringToColor(actorColor(puzzle, route.actorId)).color;
      const shift = (i - (puzzle.actors.length - 1) / 2) * 2; // keep overlapping routes apart
      const points = route.nodes.map((id) => {
        const n = puzzle.nodes.find((node) => node.id === id)!;
        return { x: center(n.x) + shift, y: center(n.y) + shift };
      });
      gfx.lineStyle(1, color, 0.55);
      gfx.beginPath();
      points.forEach((p, k) => (k === 0 ? gfx.moveTo(p.x, p.y) : gfx.lineTo(p.x, p.y)));
      gfx.strokePath();
      gfx.fillStyle(color, 0.9);
      for (const p of points) gfx.fillCircle(p.x, p.y, 1.1);
      const end = points[points.length - 1]!;
      gfx.lineStyle(1, color, 0.95).strokeCircle(end.x, end.y, 3);
    });
  }

  /** Screen shake, flash, and particles for events the playhead just reached. */
  private effects(events: readonly SimEvent[]): void {
    const puzzle = this.timeline.puzzle;
    const nodeAt = (id: string) => puzzle.nodes.find((n) => n.id === id)!;
    for (const e of events) {
      if (e.type === "collision") {
        const node = nodeAt(e.nodeId);
        const deadly = events.some((d) => d.type === "died" && d.tick === e.tick);
        this.cameras.main.shake(deadly ? 340 : 200, deadly ? 0.014 : 0.007);
        if (deadly) this.cameras.main.flash(180, 255, 70, 60);
        this.sparks?.explode(deadly ? 30 : 16, center(node.x), center(node.y));
      } else if (e.type === "arrived" && e.actorId === puzzle.protagonist) {
        const node = nodeAt(puzzle.actors.find((a) => a.id === e.actorId)!.destination);
        this.confetti?.explode(40, center(node.x), center(node.y));
      }
    }
  }

  private refresh(): void {
    const tl = this.timeline;
    // One slow pulse shared by every outline and target square, so they breathe in sync.
    // Visual only (frame clock); never affects the simulation.
    const pulse = 0.7 + 0.25 * Math.sin((this.time.now / 1400) * Math.PI * 2);

    for (const obj of tl.puzzle.objects) {
      const tile = tl.objectTile(obj.id);
      const selected = tl.selectionFor(obj.id) !== null;
      this.objectSprites.get(obj.id)!.setPosition(center(tile.x), center(tile.y));
      const highlight = this.highlights.get(obj.id)!;
      highlight.setPosition(center(tile.x), center(tile.y));
      highlight.setVisible(tl.canEdit || selected);
      // Steady when hovered or chosen (a blinking outline under the cursor looked glitchy, B11);
      // otherwise the shared slow pulse that says "you can change this".
      highlight.setAlpha(selected || this.hovered === obj.id ? 1 : pulse);
      highlight.setStrokeStyle(selected ? 2 : 1, selected ? 0x4cd964 : this.hovered === obj.id ? 0xffffff : 0xffe066);
      if (obj.kind === "traffic_light" && this.signalLamp) {
        this.signalLamp.setFillStyle(tl.signalGreen(obj.id) ? 0x2ecc71 : 0xff3b30);
      }
    }

    this.drawPlan();

    for (const spot of this.spots) {
      const at = tl.objectTile(spot.objectId);
      const occupied = at.x === spot.tile.x && at.y === spot.tile.y;
      spot.rect.setVisible(tl.canEdit && !occupied);
      spot.rect.setFillStyle(0xffe066, this.hovered === spot.objectId ? 0.32 : 0.16);
      spot.rect.setAlpha(this.hovered === spot.objectId ? 1 : pulse);
    }

    for (const [id, sprite] of this.actorSprites) {
      const pose = tl.actorPose(id);
      sprite.setVisible(pose.status !== "arrived");
      this.place(sprite, pose, false, tl.heading(id));
    }
    for (const [id, sprite] of this.ghostSprites) {
      const pose = tl.ghostPose(id);
      sprite.setVisible(pose !== null && pose.status !== "arrived");
      if (pose) this.place(sprite, pose, true, tl.ghostHeading(id));
    }

    const crash = tl.visibleEvents().find((e) => e.type === "collision");
    if (this.crashMarker) {
      const node = crash?.type === "collision" ? tl.puzzle.nodes.find((n) => n.id === crash.nodeId) : undefined;
      this.crashMarker.setVisible(node !== undefined);
      if (node) this.crashMarker.setPosition(center(node.x), center(node.y) - TILE);
    }
  }

  /**
   * One actor's sprite. A ghost is a translucent cyan silhouette drawn under the real actors.
   * Depths: ghost vehicle 7, ghost character 8, vehicle 9, character 10.
   */
  private makeActor(frames: readonly number[], ghost: boolean): Phaser.GameObjects.Container {
    const container = this.add.container(0, 0).setDepth(ghost ? 8 : 10);
    if (frames.length === 2) {
      // 1x2 vehicle sprite (front view, front at the bottom): rotated per frame to its heading.
      container.add(this.add.image(0, -TILE / 2, SHEET_KEY, frames[0]));
      container.add(this.add.image(0, TILE / 2, SHEET_KEY, frames[1]));
      container.setDepth(ghost ? 7 : 9);
    } else {
      container.add(this.add.image(0, -2, SHEET_KEY, frames[0]));
    }
    if (ghost) {
      for (const part of container.list as Phaser.GameObjects.Image[]) part.setTintFill(GHOST_COLOR);
      container.setAlpha(0.6).setVisible(false);
    }
    return container;
  }

  private place(sprite: Phaser.GameObjects.Container, pose: ActorPose, ghost: boolean, heading: { dx: number; dy: number }): void {
    const vehicle = sprite.list.length === 2;
    if (vehicle) {
      // A vehicle is two tiles long and faces its heading (D7). Draw it so it covers its node's tile
      // and the tile behind it: centered on the node, its front half would stick into the next tile,
      // so a car waiting at the stop line looked as if it were already on the crosswalk.
      sprite.setAngle(heading.dx > 0 ? -90 : heading.dx < 0 ? 90 : heading.dy < 0 ? 180 : 0);
      sprite.setPosition(center(pose.x) - (heading.dx * TILE) / 2, center(pose.y) - (heading.dy * TILE) / 2);
      if (!ghost) for (const part of sprite.list as Phaser.GameObjects.Image[]) part.setTint(pose.status === "crashed" ? 0xb0b0b0 : 0xffffff);
      return;
    }
    // Characters: face the direction of travel; fall over when killed.
    sprite.setPosition(center(pose.x), center(pose.y));
    const body = sprite.list[0] as Phaser.GameObjects.Image;
    if (heading.dx !== 0) body.setFlipX(heading.dx < 0);
    sprite.setAngle(pose.status === "dead" ? 90 : 0);
    if (ghost) body.setTintFill(pose.status === "dead" ? GHOST_DEAD_COLOR : GHOST_COLOR);
    else body.setTint(pose.status === "dead" ? 0xff8080 : 0xffffff);
  }

  private drawMap(map: readonly string[]): void {
    map.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        this.add.image(center(x), center(y), SHEET_KEY, GROUND_FRAMES[ch] ?? 0).setDepth(0);
        const overlay = OVERLAY_FRAMES[ch];
        if (overlay !== undefined) this.add.image(center(x), center(y), SHEET_KEY, overlay).setDepth(1);
        if (ch === "b" && BIKE_SYMBOL_TILES.includes(`${x},${y}`)) this.add.image(center(x), center(y), SHEET_KEY, BIKE_SYMBOL_FRAME).setDepth(1);
      });
    });
  }
}
