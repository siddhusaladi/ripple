// Speech-bubble lines are chosen from simulation events (presentation only).
import { describe, expect, it } from "vitest";
import { barksFor } from "../../src/game/barks";
import { runSimulation } from "../../src/simulation";
import { PUZZLE_001 } from "../../src/puzzles";

describe("barks", () => {
  it("the protagonist speaks at the start; detours and waits get a line", () => {
    const trash = runSimulation(PUZZLE_001, { objectId: "trash_can", modificationId: "move_to_sidewalk" });
    const start = barksFor(PUZZLE_001, trash.events.filter((e) => e.tick === 0), true);
    expect(start.map((b) => b.actorId)).toEqual(["pedestrian"]); // detour line wins over the start line
    const light = runSimulation(PUZZLE_001, { objectId: "traffic_light", modificationId: "retime" });
    const waits = barksFor(PUZZLE_001, light.events.filter((e) => e.tick >= 12 && e.tick <= 14), false);
    expect(waits).toHaveLength(1);
    expect(waits[0]!.actorId).toBe("car");
  });

  it("is deterministic and uses level overrides", () => {
    const events = runSimulation(PUZZLE_001, null).events.filter((e) => e.tick === 0);
    expect(barksFor(PUZZLE_001, events, true)).toEqual(barksFor(PUZZLE_001, events, true));
    expect(barksFor(PUZZLE_001, events, true, { pedestrian: { start: ["Hi!"] } })).toEqual([{ actorId: "pedestrian", text: "Hi!" }]);
  });

  it("no bump lines when someone died", () => {
    const original = runSimulation(PUZZLE_001, null);
    expect(barksFor(PUZZLE_001, original.events.filter((e) => e.tick === 12), false)).toEqual([]);
  });
});
