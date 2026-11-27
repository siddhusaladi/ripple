// The decorative map must agree with the navigation graph, so what the player sees is
// where actors can actually go.
import { describe, expect, it } from "vitest";
import { GROUND_FRAMES, OBJECT_FRAMES, WALKABLE_TILES, labelAnchors } from "../../src/game/sprites";
import { KIND_TRAITS } from "../../src/simulation";
import { PUZZLE_001 } from "../../src/puzzles";

const charAt = (x: number, y: number): string => PUZZLE_001.map[y]![x]!;

describe("Puzzle 001 art", () => {
  it("has a frame for every map character", () => {
    const chars = new Set(PUZZLE_001.map.join(""));
    for (const ch of chars) expect(GROUND_FRAMES, `map char "${ch}"`).toHaveProperty(ch);
  });

  it("places every node on a tile its travel modes can use", () => {
    for (const chain of PUZZLE_001.edges) {
      for (const id of chain.chain) {
        const node = PUZZLE_001.nodes.find((n) => n.id === id)!;
        for (const mode of chain.modes) {
          expect(WALKABLE_TILES[mode], `${id} (${mode}) on "${charAt(node.x, node.y)}"`).toContain(charAt(node.x, node.y));
        }
      }
    }
  });

  it("has a frame for every object and starts actors on matching tiles", () => {
    for (const obj of PUZZLE_001.objects) {
      expect(OBJECT_FRAMES).toHaveProperty(obj.kind === "obstacle" ? obj.appearance : obj.kind);
    }
    for (const actor of PUZZLE_001.actors) {
      const node = PUZZLE_001.nodes.find((n) => n.id === actor.start)!;
      expect(WALKABLE_TILES[KIND_TRAITS[actor.kind].mode]).toContain(charAt(node.x, node.y));
    }
  });
});

describe("map name tags (session 4)", () => {
  it("labels Maya's house and the cafe on the row away from each door", () => {
    // House: H tiles x 0-6, y 4-6, door on row 6 -> tag on row 4. Cafe: C tiles x 16-18,
    // y 11-12, door on row 11 -> tag on row 12. Tags never cover a door or the sidewalk.
    expect(labelAnchors(PUZZLE_001.map)).toEqual([
      { text: "HOME", x: 3.5, y: 4 },
      { text: "CAFE", x: 17.5, y: 12 },
    ]);
  });

  it("skips labels whose map character is absent", () => {
    expect(labelAnchors(["...", "sss"])).toEqual([]);
  });
});
