// TimelineController: playback of precomputed results. Also the integration check that what
// the browser draws (actorPose) is exactly the headless simulation's state at every tick.
import { describe, expect, it } from "vitest";
import { TimelineController } from "../../src/game/TimelineController";
import { InterventionError, runSimulation, type Intervention } from "../../src/simulation";
import { PUZZLE_001 } from "../../src/puzzles";

const TRASH: Intervention = { objectId: "trash_can", modificationId: "move_to_sidewalk" };
const LIGHT: Intervention = { objectId: "traffic_light", modificationId: "retime" };
const ALL: Array<Intervention | null> = [
  null,
  LIGHT,
  TRASH,
  { objectId: "delivery_crate", modificationId: "move_to_bike_path" },
];

function playToEnd(tl: TimelineController, stepMs = 16): void {
  tl.play();
  for (let i = 0; i < 100_000 && tl.phase === "playing"; i++) tl.update(stepMs);
}

describe("TimelineController", () => {
  it("starts ready at tick 0 with the original morning", () => {
    const tl = new TimelineController(PUZZLE_001);
    expect(tl.phase).toBe("ready");
    expect(tl.playhead).toBe(0);
    expect(tl.selected).toBeNull();
    expect(tl.result).toEqual(runSimulation(PUZZLE_001, null));
  });

  it("advances by elapsed time, clamps at endTick, and finishes", () => {
    const tl = new TimelineController(PUZZLE_001);
    tl.play();
    tl.update(1000); // 2 ticks per second by default
    expect(tl.playhead).toBe(2);
    tl.update(60_000);
    expect(tl.playhead).toBe(12);
    expect(tl.phase).toBe("finished");
  });

  it("pauses and resumes without moving the playhead", () => {
    const tl = new TimelineController(PUZZLE_001);
    tl.play();
    tl.update(1500);
    tl.pause();
    tl.update(5000);
    expect(tl.playhead).toBe(3);
    tl.play();
    tl.update(500);
    expect(tl.playhead).toBe(4);
  });

  it("interpolates halfway between two ticks", () => {
    const tl = new TimelineController(PUZZLE_001);
    tl.play();
    tl.update(250); // 0.5 tick: pedestrian halfway from s4_7 to s5_7
    expect(tl.actorPose("pedestrian")).toMatchObject({ x: 4.5, y: 7, dx: 1, dy: 0, status: "active" });
  });

  it("does not move an actor waiting at a red light", () => {
    const tl = new TimelineController(PUZZLE_001);
    tl.select(LIGHT);
    tl.play();
    tl.update(12.5 * 500); // playhead 12.5
    expect(tl.actorPose("car")).toMatchObject({ x: 13, y: 9, waiting: true, dx: 0 });
  });

  it("select runs the real simulation; selecting again clears the edit", () => {
    const tl = new TimelineController(PUZZLE_001);
    tl.select(TRASH);
    expect(tl.result).toEqual(runSimulation(PUZZLE_001, TRASH));
    expect(tl.objectTile("trash_can")).toEqual({ x: 10, y: 7 });
    tl.select(TRASH);
    expect(tl.selected).toBeNull();
    expect(tl.objectTile("trash_can")).toEqual({ x: 10, y: 6 });
  });

  it("only allows edits at tick 0 or after a run finishes", () => {
    const tl = new TimelineController(PUZZLE_001);
    tl.play();
    tl.update(1000);
    expect(() => tl.select(TRASH)).toThrow(/Rewind/);
    tl.update(60_000);
    tl.select(TRASH); // finished: allowed, rewinds
    expect(tl.phase).toBe("ready");
    expect(tl.playhead).toBe(0);
  });

  it("rejects invalid interventions without changing state", () => {
    const tl = new TimelineController(PUZZLE_001);
    tl.select(LIGHT);
    expect(() => tl.select({ objectId: "trash_can", modificationId: "retime" })).toThrow(InterventionError);
    expect(tl.selected).toEqual(LIGHT);
  });

  it("reset clears the edit; replay after reset matches a fresh original run", () => {
    const tl = new TimelineController(PUZZLE_001);
    tl.select(TRASH);
    playToEnd(tl);
    tl.reset();
    expect(tl.selected).toBeNull();
    expect(tl.phase).toBe("ready");
    expect(tl.objectTile("trash_can")).toEqual({ x: 10, y: 6 });
    playToEnd(tl);
    expect(tl.result).toEqual(runSimulation(PUZZLE_001, null));
    expect(tl.runsStarted).toBe(2);
  });

  it("playback speed and frame timing never change the outcome", () => {
    for (const i of ALL) {
      const outcomes = [5, 16, 33, 250].map((ms) => {
        const tl = new TimelineController(PUZZLE_001);
        tl.ticksPerSecond = ms === 250 ? 10 : 2;
        tl.select(i);
        playToEnd(tl, ms);
        return JSON.stringify(tl.result);
      });
      expect(new Set(outcomes).size).toBe(1);
    }
  });
});

describe("browser display matches the headless simulation", () => {
  for (const i of ALL) {
    it(`draws headless positions at every tick: ${i?.objectId ?? "no intervention"}`, () => {
      const headless = runSimulation(PUZZLE_001, i);
      const tl = new TimelineController(PUZZLE_001);
      tl.select(i);
      tl.play();
      for (const snap of headless.snapshots) {
        for (const actor of snap.actors) {
          const node = PUZZLE_001.nodes.find((n) => n.id === actor.node)!;
          expect(tl.actorPose(actor.id)).toMatchObject({ x: node.x, y: node.y, status: actor.status, waiting: actor.waiting });
        }
        expect(tl.snapshot().signals).toEqual(snap.signals);
        tl.update(1000 / tl.ticksPerSecond); // exactly one tick
      }
      expect(tl.phase).toBe("finished");
      expect(tl.result.success).toBe(headless.success);
    });
  }
});

// Session 4 (Akshay): scrubbing/stepping the timeline and the "ghost" of the original morning.
const CRATE: Intervention = { objectId: "delivery_crate", modificationId: "move_to_bike_path" };

function nodeTile(nodeId: string): { x: number; y: number } {
  const node = PUZZLE_001.nodes.find((n) => n.id === nodeId)!;
  return { x: node.x, y: node.y };
}

describe("TimelineController seek and step", () => {
  it("cannot scrub before the run has started (the outcome stays hidden)", () => {
    const tl = new TimelineController(PUZZLE_001);
    expect(tl.canSeek).toBe(false);
    expect(() => tl.seek(5)).toThrow(/Play/);
    expect(tl.playhead).toBe(0);
  });

  it("seeks to a whole tick, pauses there, and shows that tick's headless state", () => {
    const tl = new TimelineController(PUZZLE_001);
    tl.select(TRASH);
    playToEnd(tl);
    const before = tl.result;
    tl.seek(8.4); // pointer position between ticks: snaps to the nearest whole tick
    expect(tl.playhead).toBe(8);
    expect(tl.phase).toBe("paused");
    expect(tl.result).toBe(before); // a view change only: nothing is recomputed
    const headless = runSimulation(PUZZLE_001, TRASH).snapshots[8]!;
    for (const actor of headless.actors) expect(tl.actorPose(actor.id)).toMatchObject({ ...nodeTile(actor.node), status: actor.status });
  });

  it("clamps to the run, and seeking to the last tick finishes it", () => {
    const tl = new TimelineController(PUZZLE_001);
    tl.play();
    tl.seek(-3);
    expect(tl.playhead).toBe(0);
    expect(tl.phase).toBe("paused");
    tl.seek(999);
    expect(tl.playhead).toBe(12);
    expect(tl.phase).toBe("finished");
  });

  it("steps one tick at a time and resumes playback from the new position", () => {
    const tl = new TimelineController(PUZZLE_001);
    tl.play();
    tl.update(2600); // playhead 5.2
    tl.step(-1);
    expect(tl.playhead).toBe(5); // back to the start of the current tick first
    tl.step(-1);
    expect(tl.playhead).toBe(4);
    tl.step(1);
    tl.step(1);
    expect(tl.playhead).toBe(6);
    tl.play(); // resume, not restart
    expect(tl.runsStarted).toBe(1);
    tl.update(500);
    expect(tl.playhead).toBe(7);
  });

  it("never changes the outcome, however the player scrubs", () => {
    for (const i of ALL) {
      const tl = new TimelineController(PUZZLE_001);
      tl.select(i);
      tl.play();
      for (const t of [3, 0, 11, 7, 1, 99]) tl.seek(t);
      tl.seek(0);
      tl.play();
      for (let n = 0; n < 100_000 && tl.phase === "playing"; n++) tl.update(16);
      expect(tl.result).toEqual(runSimulation(PUZZLE_001, i));
    }
  });
});

describe("ghost of the original morning", () => {
  it("shows no ghosts without an edit", () => {
    const tl = new TimelineController(PUZZLE_001);
    tl.play();
    for (let t = 0; t <= 12; t++) {
      tl.seek(t);
      for (const a of PUZZLE_001.actors) expect(tl.ghostPose(a.id)).toBeNull();
    }
  });

  it("shows Maya's original route only where the trash can made her diverge", () => {
    const tl = new TimelineController(PUZZLE_001);
    tl.select(TRASH);
    tl.play();
    tl.seek(3);
    expect(tl.ghostPose("pedestrian")).toBeNull(); // same sidewalk tile as the original morning
    tl.seek(5);
    expect(tl.actorPose("pedestrian")).toMatchObject({ x: 8, y: 6 }); // detour through the plaza
    expect(tl.ghostPose("pedestrian")).toMatchObject({ x: 9, y: 7, status: "active" }); // original sidewalk route
    expect(tl.ghostPose("car")).toBeNull(); // the car's morning is unchanged
  });

  it("shows the cyclist's original route when the crate forces a detour", () => {
    const tl = new TimelineController(PUZZLE_001);
    tl.select(CRATE);
    tl.play();
    tl.seek(5);
    expect(tl.actorPose("cyclist")).toMatchObject({ x: 19, y: 4 });
    expect(tl.ghostPose("cyclist")).toMatchObject({ x: 17, y: 2 });
  });

  it("keeps the original accident visible after the original morning has ended", () => {
    const tl = new TimelineController(PUZZLE_001);
    tl.select(LIGHT);
    playToEnd(tl); // 24 ticks; the original morning ended at 12
    expect(tl.ghostPose("pedestrian")).toMatchObject({ x: 14, y: 9, status: "dead" });
  });

  it("every ghost is the headless original run's state at that tick", () => {
    const original = runSimulation(PUZZLE_001, null);
    for (const i of ALL.slice(1)) {
      const tl = new TimelineController(PUZZLE_001);
      tl.select(i);
      tl.play();
      for (let t = 0; t <= tl.result.endTick; t++) {
        tl.seek(t);
        const snap = original.snapshots[Math.min(t, original.endTick)]!;
        for (const actor of snap.actors) {
          const ghost = tl.ghostPose(actor.id);
          if (ghost) expect(ghost).toMatchObject({ ...nodeTile(actor.node), status: actor.status });
        }
      }
    }
  });
});

// Session 5: pacing and cue helpers for sound/effects. Visual only: they read the result.
describe("TimelineController cues and pacing", () => {
  it("lists the events in a tick window, for firing sounds and effects once", () => {
    const tl = new TimelineController(PUZZLE_001);
    const types = (after: number, upTo: number): string[] => tl.eventsBetween(after, upTo).map((e) => e.type);
    expect(types(-1, 0)).toEqual(["route_planned", "route_planned", "route_planned"]);
    expect(types(11, 12)).toEqual(["entered_landmark", "entered_landmark", "collision", "died", "completed"]);
    expect(types(0, 7)).toEqual([]);
  });

  it("slows down just before a collision or the protagonist reaching a landmark", () => {
    const tl = new TimelineController(PUZZLE_001);
    tl.play();
    tl.update(5000); // playhead 10
    expect(tl.timeScale()).toBe(1);
    tl.update(1000); // 11.0: within 1.25 ticks of the crash at 12
    expect(tl.timeScale()).toBeLessThan(1);
  });

  it("slow motion never changes the outcome", () => {
    for (const i of ALL) {
      const tl = new TimelineController(PUZZLE_001);
      tl.select(i);
      tl.play();
      for (let n = 0; n < 100_000 && tl.phase === "playing"; n++) tl.update(16 * tl.timeScale());
      expect(tl.result).toEqual(runSimulation(PUZZLE_001, i));
      expect(tl.playhead).toBe(tl.result.endTick);
    }
  });
});

describe("TimelineController with several changes allowed", () => {
  it("keeps up to maxEdits changes, one per object, dropping the oldest beyond the limit", () => {
    const tl = new TimelineController(PUZZLE_001, 2);
    tl.select(LIGHT);
    tl.select(TRASH);
    expect(tl.selections).toEqual([LIGHT, TRASH]);
    expect(tl.result).toEqual(runSimulation(PUZZLE_001, [LIGHT, TRASH]));
    tl.select(CRATE); // a third change: the oldest (light) goes
    expect(tl.selections).toEqual([TRASH, CRATE]);
    tl.select(TRASH); // choosing a selected change again removes it
    expect(tl.selections).toEqual([CRATE]);
    expect(tl.selectionFor("delivery_crate")).toEqual(CRATE);
    expect(tl.selectionFor("trash_can")).toBeNull();
  });

  it("with the default limit of one, a new choice replaces the old one (as before)", () => {
    const tl = new TimelineController(PUZZLE_001);
    tl.select(LIGHT);
    tl.select(TRASH);
    expect(tl.selections).toEqual([TRASH]);
  });
});

describe("heading (which way sprites face)", () => {
  it("cars face east on Main Street; the Wednesday van faces south, even while waiting", async () => {
    const { PUZZLE_003 } = await import("../../src/puzzles");
    const tl = new TimelineController(PUZZLE_003);
    expect(tl.heading("taxi")).toEqual({ dx: 1, dy: 0 });
    expect(tl.heading("van")).toEqual({ dx: 0, dy: 1 });
    tl.play();
    tl.seek(7); // the van is waiting at its red light
    expect(tl.actorPose("van").waiting).toBe(true);
    expect(tl.heading("van")).toEqual({ dx: 0, dy: 1 });
  });

  it("a pedestrian walking west faces west", async () => {
    const { PUZZLE_003 } = await import("../../src/puzzles");
    const tl = new TimelineController(PUZZLE_003);
    tl.play();
    tl.seek(6); // Rosa on the sidewalk heading west
    expect(tl.heading("rosa")).toEqual({ dx: -1, dy: 0 });
  });
});
