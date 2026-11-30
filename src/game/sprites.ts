// Rendering-only mapping from puzzle data to frames of the Kenney RPG Urban Pack sheet
// (public/assets/kenney-rpg-urban/tilemap_packed.png, 27 x 18 tiles of 16 px, CC0).
// Frame index = row * 27 + column. Nothing here affects simulation rules.
import type { ActorKind } from "../simulation/types";

export const TILE = 16;
export const SHEET_KEY = "urban";
export const SHEET_URL = "assets/kenney-rpg-urban/tilemap_packed.png";

/** Base ground frame for each map character. */
export const GROUND_FRAMES: Readonly<Record<string, number>> = {
  "#": 99, // red roof (generic buildings)
  H: 207, // orange roof (Maya's house)
  M: 207, // orange roof (a second house on the same map)
  C: 180, // orange roof (cafe)
  Q: 180, // orange roof (a second shop on the same map)
  d: 283, // door
  ".": 28, // grass
  t: 28, // grass under a tree
  s: 36, // sidewalk
  "=": 406, // asphalt
  z: 405, // crosswalk stripes
  p: 109, // plaza paving
  b: 460, // bike path (dark asphalt)
  v: 441, // plain asphalt (north-south road)
  k: 460, // bike crossing over the road (bike-path asphalt)
};

/** Frames drawn on top of the ground. */
export const OVERLAY_FRAMES: Readonly<Record<string, number>> = {
  t: 292, // small tree
};

/** Bike symbol painted on these tiles (keys "x,y") when the map has bike path ("b") there. */
export const BIKE_SYMBOL_FRAME = 469;
export const BIKE_SYMBOL_TILES: readonly string[] = ["19,2", "18,4", "20,3", "17,5"];

export const ACTOR_FRAMES: Readonly<Record<ActorKind, readonly number[]>> = {
  pedestrian: [104], // orange-haired character
  cyclist: [428], // dark-haired character with headband
  car: [395, 422], // 1x2 taxi, drawn rotated to face east
};

/** Alternative looks for individual actors (campaign `appearance`); vehicles are 1x2 front views. */
export const APPEARANCE_FRAMES: Readonly<Record<string, readonly number[]>> = {
  kid: [23], // brown hair, green shirt
  grandma: [185], // grey hair
  van: [399, 426], // green delivery van
};

/** Frames for editable objects, keyed by object kind / obstacle appearance. */
export const OBJECT_FRAMES: Readonly<Record<string, number>> = {
  traffic_light: 408,
  trash_can: 280,
  crate: 273,
  barrier: 248, // striped road barrier
};

/** Which map characters each travel mode may stand on (used to validate art against the graph). */
export const WALKABLE_TILES: Readonly<Record<"foot" | "car" | "bike", string>> = {
  foot: "spz",
  car: "=zvk",
  bike: "bk",
};

/** On-map name tags, keyed by the map character whose tiles they name. Rendering only. */
export const MAP_LABELS: Readonly<Record<string, string>> = {
  H: "HOME",
  C: "CAFE",
};

export interface LabelAnchor {
  readonly text: string;
  /** Horizontal center of the labelled tiles, in tile units. */
  readonly x: number;
  /** Row to put the tag on: the labelled block's row farthest from its door ("d"). */
  readonly y: number;
}

/** Where to draw each name tag: centered over its block of tiles, on the row away from the door. */
export function labelAnchors(map: readonly string[], labels: Readonly<Record<string, string>> = MAP_LABELS): LabelAnchor[] {
  const anchors: LabelAnchor[] = [];
  for (const [ch, text] of Object.entries(labels)) {
    const tiles = map.flatMap((row, y) => [...row].flatMap((c, x) => (c === ch ? [{ x, y }] : [])));
    if (tiles.length === 0) continue;
    const xs = tiles.map((t) => t.x);
    const ys = tiles.map((t) => t.y);
    const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const doorRow = map.findIndex((row, y) => y >= minY && y <= maxY && row.slice(minX, maxX + 1).includes("d"));
    const y = doorRow === -1 || doorRow - minY >= maxY - doorRow ? minY : maxY;
    anchors.push({ text, x: (minX + maxX + 1) / 2, y });
  }
  return anchors;
}
