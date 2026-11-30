// Campaign scoring and unlocking (game layer). Star expectations follow from the hand-derived
// outcomes in tests/simulation/campaign-levels.test.ts and docs/campaign-spec.md.
import { describe, expect, it } from "vitest";
import { LEVELS, scoreRun, unlockedCount } from "../../src/game/campaign";
import { runSimulation, type Intervention } from "../../src/simulation";

const stars = (levelIndex: number, edits: Intervention[]): number => {
  const level = LEVELS[levelIndex]!;
  return scoreRun(level, runSimulation(level.puzzle, edits)).stars;
};
const e = (objectId: string, modificationId: string): Intervention => ({ objectId, modificationId });

describe("campaign scoring", () => {
  it("Monday: both savers are perfect, the crate and doing nothing score zero", () => {
    expect(stars(0, [])).toBe(0);
    expect(stars(0, [e("traffic_light", "retime")])).toBe(3);
    expect(stars(0, [e("trash_can", "move_to_sidewalk")])).toBe(3);
    expect(stars(0, [e("delivery_crate", "move_to_bike_path")])).toBe(0);
  });

  it("Tuesday: the rear-end is two stars, the clean options three, the long detour zero", () => {
    expect(stars(1, [e("traffic_light", "shift_3")])).toBe(3);
    expect(stars(1, [e("traffic_light", "shift_1")])).toBe(2);
    expect(stars(1, [e("trash_can", "by_the_plaza")])).toBe(3);
    expect(stars(1, [e("trash_can", "by_the_flowers")])).toBe(0);
  });

  it("Wednesday: the fender bender and the road closure are two stars; Rosa's detour is three", () => {
    expect(stars(2, [e("corner_light", "shift_2")])).toBe(2);
    expect(stars(2, [e("barrier", "on_the_road")])).toBe(2);
    expect(stars(2, [e("barrier", "on_the_sidewalk")])).toBe(3);
    expect(stars(2, [e("barrier", "on_her_path")])).toBe(0);
  });

  it("Thursday: the light alone costs the cyclist (one star); light + crate is perfect", () => {
    expect(stars(3, [e("traffic_light", "long_red")])).toBe(1);
    expect(stars(3, [e("traffic_light", "long_red"), e("crate", "on_the_loop")])).toBe(3);
    expect(stars(3, [e("barrier", "on_the_road")])).toBe(2);
  });

  it("every level has a three-star solution within its change limit", () => {
    for (const level of LEVELS) {
      const options = level.puzzle.objects.flatMap((o) => o.modifications.map((m) => e(o.id, m.id)));
      const combos: Intervention[][] = options.map((o) => [o]);
      if (level.maxEdits >= 2) {
        for (const a of options) for (const b of options) if (a.objectId < b.objectId) combos.push([a, b]);
      }
      expect(combos.some((c) => scoreRun(level, runSimulation(level.puzzle, c)).stars === 3), level.day).toBe(true);
    }
  });
});

describe("unlocking", () => {
  it("opens the next day after at least one star", () => {
    expect(unlockedCount({})).toBe(1);
    expect(unlockedCount({ "puzzle-001": 1 })).toBe(2);
    expect(unlockedCount({ "puzzle-001": 3, "puzzle-002": 0 })).toBe(2);
    expect(unlockedCount({ "puzzle-001": 3, "puzzle-002": 2, "puzzle-003": 1 })).toBe(4); // Thursday open, Friday not
    expect(unlockedCount({ "puzzle-001": 3, "puzzle-002": 2, "puzzle-003": 1, "puzzle-004": 3 })).toBe(5);
  });
});

describe("Friday: needs two changes and some thought", () => {
  const friday = LEVELS[4]!;
  const options = friday.puzzle.objects.flatMap((o) => o.modifications.map((m) => e(o.id, m.id)));

  it("no single change earns more than one star", () => {
    for (const o of options) expect(scoreRun(friday, runSimulation(friday.puzzle, [o])).stars, `${o.objectId}/${o.modificationId}`).toBeLessThanOrEqual(1);
  });

  it("exactly 12 of the two-change combinations are perfect (derived in docs/campaign-spec.md)", () => {
    let perfect = 0;
    let combos = 0;
    for (const a of options) {
      for (const b of options) {
        if (a.objectId >= b.objectId) continue;
        combos++;
        if (scoreRun(friday, runSimulation(friday.puzzle, [a, b])).stars === 3) perfect++;
      }
    }
    expect(combos).toBe(105); // 7 x 7 (two lights) + 7 x 4 + 7 x 4 (a light and the barrier)
    expect(perfect).toBe(12);
  });
});
