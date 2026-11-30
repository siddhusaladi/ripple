// Campaign puzzles 002-004 (session 5). Every expected tick below was derived by hand from the
// rules in handoff/PROJECT_SPEC.md before these tests were run; the derivations are written out in
// docs/campaign-spec.md. One edge per tick; collisions when two actors end a tick on one node.
import { describe, expect, it } from "vitest";
import { runSimulation, type Intervention, type SimulationResult } from "../../src/simulation";
import { PUZZLE_002, PUZZLE_003, PUZZLE_004, PUZZLE_005 } from "../../src/puzzles";

const ticks = (r: SimulationResult, type: string, actorId: string): number[] =>
  r.events.filter((e) => e.type === type && "actorId" in e && e.actorId === actorId).map((e) => e.tick);
const collisions = (r: SimulationResult): Array<[number, string, string]> =>
  r.events.flatMap((e) => (e.type === "collision" ? [[e.tick, e.nodeId, e.actorIds.join("+")] as [number, string, string]] : []));
const finalStatus = (r: SimulationResult, actorId: string): string => r.snapshots[r.snapshots.length - 1]!.actors.find((a) => a.id === actorId)!.status;
const edit = (objectId: string, modificationId: string): Intervention => ({ objectId, modificationId });

describe("Puzzle 002 'The Second Car' (Leo, taxi, van)", () => {
  it("original: the taxi hits Leo at t=12; the van later bumps the wreck at t=16", () => {
    const r = runSimulation(PUZZLE_002, null);
    expect(ticks(r, "entered_landmark", "leo")).toEqual([12]);
    expect(ticks(r, "waited_at_signal", "van")).toEqual([14, 15]);
    // Hand derivation originally said "taxi+van" at 16. Wrong: PROJECT_SPEC counts every actor not
    // `arrived` as on the map, so Leo (dead at 12) is part of the group. Corrected to the written rule;
    // see docs/campaign-spec.md "Derivation errors".
    expect(collisions(r)).toEqual([[12, "x14_9", "leo+taxi"], [16, "x14_9", "leo+taxi+van"]]);
    expect(r.reason).toBe("killed");
  });

  it("quick red: taxi waits at 12 only and crosses at 13, the van at 14; nobody collides", () => {
    const r = runSimulation(PUZZLE_002, edit("traffic_light", "shift_3"));
    expect(ticks(r, "waited_at_signal", "taxi")).toEqual([12]);
    expect(ticks(r, "entered_landmark", "taxi")).toEqual([13]);
    expect(ticks(r, "entered_landmark", "van")).toEqual([14]);
    expect(collisions(r)).toEqual([]);
    expect(ticks(r, "arrived", "leo")).toEqual([16]);
    expect(r.endTick).toBe(23);
  });

  it("long red: the waiting taxi is rear-ended by the van at t=13; Leo is safe", () => {
    const r = runSimulation(PUZZLE_002, edit("traffic_light", "shift_1"));
    expect(collisions(r)).toEqual([[13, "r13_9", "taxi+van"]]);
    expect(r.events.some((e) => e.type === "died")).toBe(false);
    expect(ticks(r, "arrived", "leo")).toEqual([16]);
    expect(finalStatus(r, "taxi")).toBe("crashed");
  });

  it("trash can by the plaza: Leo detours +2, crosses at 14 while the van waits; clean", () => {
    const r = runSimulation(PUZZLE_002, edit("trash_can", "by_the_plaza"));
    expect(r.events.find((e) => e.type === "route_changed")).toMatchObject({ actorId: "leo", baselineSegments: 16, segments: 18 });
    expect(ticks(r, "entered_landmark", "leo")).toEqual([14]);
    expect(ticks(r, "entered_landmark", "van")).toEqual([16]);
    expect(collisions(r)).toEqual([]);
    expect(ticks(r, "arrived", "leo")).toEqual([18]);
    expect(r.endTick).toBe(25);
  });

  it("trash can by the flowers: Leo detours +4, dodges the taxi, and meets the van at t=16", () => {
    const r = runSimulation(PUZZLE_002, edit("trash_can", "by_the_flowers"));
    expect(ticks(r, "entered_landmark", "leo")).toEqual([16]);
    expect(collisions(r)).toEqual([[16, "x14_9", "leo+van"]]);
    expect(r.reason).toBe("killed");
  });
});

describe("Puzzle 003 'Fender Bender' (Rosa, taxi, van)", () => {
  it("original: the van waits at its corner (6-7); the taxi hits Rosa at the crosswalk at t=12", () => {
    const r = runSimulation(PUZZLE_003, null);
    expect(ticks(r, "waited_at_signal", "van")).toEqual([6, 7]);
    expect(ticks(r, "entered_landmark", "taxi")).toEqual([6, 12]); // junction, then crosswalk
    expect(collisions(r)).toEqual([[12, "x16_9", "rosa+taxi"]]);
    expect(ticks(r, "arrived", "van")).toEqual([11]);
  });

  it("shorter red for the van: van and taxi meet at the junction at t=6; Rosa is safe", () => {
    const r = runSimulation(PUZZLE_003, edit("corner_light", "shift_2"));
    expect(collisions(r)).toEqual([[6, "j10_9", "taxi+van"]]);
    expect(r.events.some((e) => e.type === "died")).toBe(false);
    expect(ticks(r, "arrived", "rosa")).toEqual([15]);
    expect(r.endTick).toBe(15);
  });

  it("longer red for the van changes nothing for Rosa", () => {
    const r = runSimulation(PUZZLE_003, edit("corner_light", "shift_6"));
    expect(ticks(r, "waited_at_signal", "van")).toEqual([6, 7, 8, 9]);
    expect(collisions(r)).toEqual([[12, "x16_9", "rosa+taxi"]]);
  });

  it("barrier on Rosa's sidewalk: she detours +2 through the garden and crosses at 14", () => {
    const r = runSimulation(PUZZLE_003, edit("barrier", "on_the_sidewalk"));
    expect(ticks(r, "entered_landmark", "rosa")).toEqual([14]);
    expect(collisions(r)).toEqual([]);
    expect(ticks(r, "arrived", "rosa")).toEqual([17]);
    for (const id of ["rosa", "taxi", "van"]) expect(finalStatus(r, id)).toBe("arrived");
  });

  it("barrier on her garden path: Rosa has no route and stays home", () => {
    const r = runSimulation(PUZZLE_003, edit("barrier", "on_her_path"));
    expect(ticks(r, "no_route", "rosa")).toEqual([0]);
    expect(r.reason).toBe("no_route");
  });

  it("barrier on the road: the taxi has no route; Rosa crosses at 12 and arrives at 15", () => {
    const r = runSimulation(PUZZLE_003, edit("barrier", "on_the_road"));
    expect(ticks(r, "no_route", "taxi")).toEqual([0]);
    expect(ticks(r, "arrived", "rosa")).toEqual([15]);
    expect(r.success).toBe(true);
  });
});

describe("Puzzle 004 'Rush Hour' (Maya, taxi, cyclist; two changes)", () => {
  const LIGHT = edit("traffic_light", "long_red");
  const LOOP = edit("crate", "on_the_loop");

  it("original: the taxi hits Maya at t=12; the cyclist crosses the road at 19 behind the wreck", () => {
    const r = runSimulation(PUZZLE_004, null);
    expect(collisions(r)).toEqual([[12, "x14_9", "maya+taxi"]]);
    expect(ticks(r, "entered_landmark", "cyclist")).toEqual([19]);
    expect(ticks(r, "arrived", "cyclist")).toEqual([22]);
  });

  it("light only: Maya is saved, but the delayed taxi reaches the bike crossing with the cyclist at t=19", () => {
    const r = runSimulation(PUZZLE_004, LIGHT);
    expect(ticks(r, "waited_at_signal", "taxi")).toEqual([12, 13, 14]);
    expect(ticks(r, "arrived", "maya")).toEqual([15]);
    expect(collisions(r)).toEqual([[19, "k18_9", "cyclist+taxi"]]);
    expect(ticks(r, "died", "cyclist")).toEqual([19]);
    expect(r.success).toBe(true); // the protagonist made it; the stars will say what it cost
  });

  it("light + crate on the loop: the cyclist rides +2 and crosses at 21, after the taxi; everyone arrives", () => {
    const r = runSimulation(PUZZLE_004, [LIGHT, LOOP]);
    expect(ticks(r, "entered_landmark", "cyclist")).toEqual([21]);
    expect(collisions(r)).toEqual([]);
    expect(ticks(r, "arrived", "cyclist")).toEqual([24]);
    expect(ticks(r, "arrived", "taxi")).toEqual([24]);
    expect(r.endTick).toBe(24);
  });

  it("closing Main Street strands the taxi: Maya and the cyclist both arrive", () => {
    const r = runSimulation(PUZZLE_004, edit("barrier", "on_the_road"));
    expect(ticks(r, "no_route", "taxi")).toEqual([0]);
    expect(ticks(r, "arrived", "maya")).toEqual([15]);
    expect(ticks(r, "arrived", "cyclist")).toEqual([22]);
  });

  it("crate at the gate strands the cyclist", () => {
    const r = runSimulation(PUZZLE_004, [LIGHT, edit("crate", "at_the_gate")]);
    expect(ticks(r, "no_route", "cyclist")).toEqual([0]);
    expect(collisions(r)).toEqual([]);
  });
});

// Session 6: light dials (+1..+7 s) and Friday. Derivations in docs/campaign-spec.md.

describe("Tuesday's light dial", () => {
  // Taxi first tries the light at 12, the van at 14 (it reaches the stop line at 13).
  // green iff (t + k) mod 8 < 5. Taxi enters at T = first green >= 12; a taxi still waiting at 13
  // is rear-ended by the arriving van.
  it.each([
    ["shift_1", 15, [[13, "r13_9", "taxi+van"]], true],
    ["shift_2", 14, [[13, "r13_9", "taxi+van"]], true],
    ["shift_3", 13, [], true],
    ["shift_4", 12, [[12, "x14_9", "leo+taxi"]], false],
    ["shift_5", 12, [[12, "x14_9", "leo+taxi"]], false],
    ["shift_6", 12, [[12, "x14_9", "leo+taxi"]], false],
    ["shift_7", 12, [[12, "x14_9", "leo+taxi"]], false],
  ] as const)("%s: taxi would cross at %i", (mod, taxiCross, firstCollisions, leoSafe) => {
    const r = runSimulation(PUZZLE_002, edit("traffic_light", mod));
    const crashes = collisions(r);
    expect(crashes.slice(0, firstCollisions.length)).toEqual(firstCollisions);
    expect(r.success).toBe(leoSafe);
    if (crashes.length === 0) expect(ticks(r, "entered_landmark", "taxi")).toEqual([taxiCross]);
  });
});

describe("Wednesday's corner light dial", () => {
  // The van first tries to enter the junction at 6, the tick the taxi is there.
  // green iff (t + k) mod 8 < 4: k = 2..5 are green at 6 (bump); 1 -> 7, 6 -> 10, 7 -> 9.
  it.each([
    ["shift_1", 7, false],
    ["shift_2", 6, true],
    ["shift_3", 6, true],
    ["shift_4", 6, true],
    ["shift_5", 6, true],
    ["shift_6", 10, false],
    ["shift_7", 9, false],
  ] as const)("%s: the van enters the junction at %i", (mod, vanJunction, bump) => {
    const r = runSimulation(PUZZLE_003, edit("corner_light", mod));
    expect(ticks(r, "entered_landmark", "van")[0]).toBe(vanJunction);
    expect(collisions(r)[0]).toEqual(bump ? [6, "j10_9", "taxi+van"] : [12, "x16_9", "rosa+taxi"]);
    expect(r.success).toBe(bump);
  });
});

describe("Puzzle 005 'Double Trouble' (Maya and Leo; taxi and van; two lights; two changes)", () => {
  const A = (k: number) => edit("light_a", `shift_${k}`);
  const B = (k: number) => edit("light_b", `shift_${k}`);

  it("original: the taxi hits Leo at A (t=7) and the van hits Maya at B (t=15)", () => {
    const r = runSimulation(PUZZLE_005, null);
    expect(collisions(r)).toEqual([[7, "x7_9", "leo+taxi"], [15, "x17_9", "maya+van"]]);
    expect(ticks(r, "entered_landmark", "van")).toEqual([9, 15]); // corner, then crosswalk B
  });

  it("light A: only +5, +6, +7 are red at 7; the taxi then crosses A at 10, 9, 8", () => {
    for (const [k, cross] of [[5, 10], [6, 9], [7, 8]] as const) {
      const r = runSimulation(PUZZLE_005, [A(k), B(7)]);
      expect(ticks(r, "entered_landmark", "taxi")[0]).toBe(cross);
    }
    for (const k of [1, 2, 3, 4]) expect(collisions(runSimulation(PUZZLE_005, A(k)))[0]).toEqual([7, "x7_9", "leo+taxi"]);
  });

  it("light B: only +5, +6, +7 are red at 15; the van then crosses B at 18, 17, 16", () => {
    for (const [k, cross] of [[5, 18], [6, 17], [7, 16]] as const) {
      const r = runSimulation(PUZZLE_005, [A(6), B(k)]);
      expect(ticks(r, "entered_landmark", "van")).toEqual([9, cross]);
    }
  });

  it("A +7 with B +5: the taxi reaches the stop line at 17 while the van still waits there: rear-end", () => {
    const r = runSimulation(PUZZLE_005, [A(7), B(5)]);
    expect(collisions(r)).toEqual([[17, "r16_9", "taxi+van"]]);
    expect(r.success).toBe(true);
  });

  it("A +6 with B +6: both lights hold the right car for just long enough; no collisions", () => {
    const r = runSimulation(PUZZLE_005, [A(6), B(6)]);
    expect(collisions(r)).toEqual([]);
    expect(ticks(r, "arrived", "maya")).toEqual([18]);
    expect(ticks(r, "arrived", "leo")).toEqual([10]);
  });

  it("barrier on Leo's sidewalk (+2: Leo crosses at 9) with B +7: the taxi follows the van out as it leaves", () => {
    const r = runSimulation(PUZZLE_005, [edit("barrier", "leo_sidewalk"), B(7)]);
    expect(ticks(r, "entered_landmark", "leo")).toEqual([9]);
    expect(collisions(r)).toEqual([]);
    expect(ticks(r, "entered_landmark", "taxi")).toEqual([7, 11, 17]);
  });

  it("barrier on Leo's sidewalk with B +6: the van is still waiting when the taxi arrives at 16", () => {
    expect(collisions(runSimulation(PUZZLE_005, [edit("barrier", "leo_sidewalk"), B(6)]))).toEqual([[16, "r16_9", "taxi+van"]]);
  });

  it("barrier on Maya's sidewalk (+2: Maya crosses at 17) with A +5: the taxi crosses B at 23 after waiting", () => {
    const r = runSimulation(PUZZLE_005, [edit("barrier", "maya_sidewalk"), A(5)]);
    expect(ticks(r, "entered_landmark", "maya")).toEqual([17]);
    expect(collisions(r)).toEqual([]);
    expect(ticks(r, "waited_at_signal", "taxi")).toEqual([7, 8, 9, 20, 21, 22]);
  });

  it("closing Main Street or the van's road strands that car", () => {
    expect(ticks(runSimulation(PUZZLE_005, [edit("barrier", "main_street"), B(7)]), "no_route", "taxi")).toEqual([0]);
    expect(ticks(runSimulation(PUZZLE_005, [edit("barrier", "van_road"), A(7)]), "no_route", "van")).toEqual([0]);
  });
});
