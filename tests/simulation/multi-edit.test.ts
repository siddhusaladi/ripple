// Several changes in one replay (session 5, DECISIONS D9). Expectations derived by hand from the
// rules before the engine supported it:
//   traffic light retimed: car reaches r13_9 at 11, red at 12-14 ((t+1) mod 8 >= 5), crossing at 15.
//   trash can on (10,7): Maya takes the +4 plaza loop, crossing at 16, cafe at 20.
//   Car leaves the crossing at 16 (r15_9) as Maya enters it: no collision. Car exits r23_9 at 24.
import { describe, expect, it } from "vitest";
import { InterventionError, runSimulation, type Intervention } from "../../src/simulation";
import { PUZZLE_001 } from "../../src/puzzles";

const LIGHT: Intervention = { objectId: "traffic_light", modificationId: "retime" };
const TRASH: Intervention = { objectId: "trash_can", modificationId: "move_to_sidewalk" };

describe("several interventions in one run", () => {
  it("applies both changes and the chains combine", () => {
    const r = runSimulation(PUZZLE_001, [LIGHT, TRASH]);
    const ticks = (type: string, actorId: string) => r.events.filter((e) => e.type === type && "actorId" in e && e.actorId === actorId).map((e) => e.tick);
    expect(r.events.filter((e) => e.type === "object_modified").map((e) => (e as { objectId: string }).objectId)).toEqual(["traffic_light", "trash_can"]);
    expect(ticks("waited_at_signal", "car")).toEqual([12, 13, 14]);
    expect(ticks("entered_landmark", "car")).toEqual([15]);
    expect(ticks("entered_landmark", "pedestrian")).toEqual([16]);
    expect(r.events.some((e) => e.type === "collision")).toBe(false);
    expect(ticks("arrived", "pedestrian")).toEqual([20]);
    expect(r.success).toBe(true);
    expect(r.endTick).toBe(24);
    expect(r.interventions).toEqual([LIGHT, TRASH]);
  });

  it("does not depend on the order the player chose the changes", () => {
    expect(runSimulation(PUZZLE_001, [TRASH, LIGHT])).toEqual(runSimulation(PUZZLE_001, [LIGHT, TRASH]));
  });

  it("a single intervention means the same as a list of one; null and [] are the original run", () => {
    expect(runSimulation(PUZZLE_001, TRASH)).toEqual(runSimulation(PUZZLE_001, [TRASH]));
    expect(runSimulation(PUZZLE_001, [])).toEqual(runSimulation(PUZZLE_001, null));
    expect(runSimulation(PUZZLE_001, TRASH).intervention).toEqual(TRASH);
  });

  it("rejects two changes to the same object", () => {
    expect(() => runSimulation(PUZZLE_001, [TRASH, { ...TRASH }])).toThrow(InterventionError);
  });
});
