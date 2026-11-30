// The plan view: what a player can know before a replay (routes fixed at tick 0, where they cross,
// when each actor would get there if nothing stopped them, light schedules). Expected values come
// from docs/puzzle-spec.md and docs/campaign-spec.md.
import { describe, expect, it } from "vitest";
import { cycleOf, greenAt, meetings, plannedRoutes, stopLines } from "../../src/game/plan";
import { runSimulation, type Intervention } from "../../src/simulation";
import { PUZZLE_001, PUZZLE_002, PUZZLE_003 } from "../../src/puzzles";

const TRASH: Intervention = { objectId: "trash_can", modificationId: "move_to_sidewalk" };
const LIGHT: Intervention = { objectId: "traffic_light", modificationId: "retime" };

describe("plan view", () => {
  it("Monday: Maya and the car both plan to be at the crossing at 12", () => {
    const routes = plannedRoutes(PUZZLE_001, runSimulation(PUZZLE_001, null));
    const crossing = meetings(PUZZLE_001, routes).find((m) => m.nodeId === "x14_9")!;
    expect(crossing.etas).toEqual([
      { actorId: "pedestrian", tick: 12 },
      { actorId: "car", tick: 12 },
    ]);
  });

  it("only shows meetings that involve a person, or vehicles arriving from different directions", () => {
    const routes = plannedRoutes(PUZZLE_002, runSimulation(PUZZLE_002, null));
    const nodes = meetings(PUZZLE_002, routes).map((m) => m.nodeId);
    expect(nodes).toEqual(["x14_9"]); // taxi and van share the whole road, but only meet Leo at the crossing
    const junction = meetings(PUZZLE_003, plannedRoutes(PUZZLE_003, runSimulation(PUZZLE_003, null))).find((m) => m.nodeId === "j10_9");
    expect(junction?.etas).toEqual([
      { actorId: "taxi", tick: 6 },
      { actorId: "van", tick: 6 },
    ]); // planned times ignore the van's red light: that is for the player to work out
  });

  it("a change updates the plan (the trash can moves Maya's crossing time to 16)", () => {
    const routes = plannedRoutes(PUZZLE_001, runSimulation(PUZZLE_001, TRASH));
    expect(routes.find((r) => r.actorId === "pedestrian")!.nodes!.indexOf("x14_9")).toBe(16);
    expect(meetings(PUZZLE_001, routes).find((m) => m.nodeId === "x14_9")!.etas).toContainEqual({ actorId: "pedestrian", tick: 16 });
  });

  it("an actor with no route has a null plan", () => {
    const routes = plannedRoutes(PUZZLE_003, runSimulation(PUZZLE_003, { objectId: "barrier", modificationId: "on_her_path" }));
    expect(routes.find((r) => r.actorId === "rosa")!.nodes).toBeNull();
  });

  it("stop lines: the car reaches the light's stop line at 11 and first tries to cross at 12", () => {
    const routes = plannedRoutes(PUZZLE_001, runSimulation(PUZZLE_001, null));
    expect(stopLines(PUZZLE_001, routes)).toEqual([{ actorId: "car", nodeId: "r13_9", signalId: "traffic_light", arrives: 11 }]);
  });

  it("light schedules follow the chosen option", () => {
    const strip = (cycle: ReturnType<typeof cycleOf>) => [10, 11, 12, 13, 14, 15, 16].map((t) => (greenAt(cycle, t) ? "G" : "R")).join("");
    expect(strip(cycleOf(PUZZLE_001, "traffic_light", []))).toBe("GGGRRRG");
    expect(strip(cycleOf(PUZZLE_001, "traffic_light", [LIGHT]))).toBe("GGRRRGG");
  });
});

describe("plan view agrees with the simulation", () => {
  it("every light schedule shown equals the simulation's signal state at every tick, for every option", async () => {
    const { CATALOG } = await import("../../src/puzzles");
    for (const puzzle of CATALOG) {
      for (const light of puzzle.objects.filter((o) => o.kind === "traffic_light")) {
        for (const choice of [null, ...light.modifications.map((m) => ({ objectId: light.id, modificationId: m.id }))]) {
          const selections = choice ? [choice] : [];
          const run = runSimulation(puzzle, selections);
          const cycle = cycleOf(puzzle, light.id, selections);
          for (const snap of run.snapshots) {
            expect(greenAt(cycle, snap.tick), `${puzzle.id} ${light.id} ${choice?.modificationId ?? "default"} t=${snap.tick}`).toBe(
              snap.signals.find((s) => s.id === light.id)!.green,
            );
          }
        }
      }
    }
  });
});
