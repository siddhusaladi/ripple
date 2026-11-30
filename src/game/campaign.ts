// The campaign: "One week in Ripple Town". Level order, story text, goals, hints, and scoring.
// Pure TS (game layer): it reads simulation results and never changes them.
import { PUZZLE_001, PUZZLE_002, PUZZLE_003, PUZZLE_004 } from "../puzzles";
import type { PuzzleDefinition, SimulationResult } from "../simulation/types";
import type { BarkOverrides } from "./barks";

export type GoalKind = "saved" | "nobody_hurt" | "everyone_arrives" | "no_crash";

export interface Level {
  readonly day: string;
  readonly puzzle: PuzzleDefinition;
  /** How many objects the player may change in one replay (D9). */
  readonly maxEdits: number;
  /** Three goals; stars are cumulative, so the first is always "saved". */
  readonly goals: readonly [GoalKind, GoalKind, GoalKind];
  /** Revealed one at a time by the Hint button. */
  readonly hints: readonly string[];
  /** Name tags on the map, keyed by map character. */
  readonly labels: Readonly<Record<string, string>>;
  /** Sprite per actor id (keys of APPEARANCE_FRAMES); others use their kind's default. */
  readonly appearance: Readonly<Record<string, string>>;
  readonly barks: BarkOverrides;
  /** Shown after a three-star run. */
  readonly perfect: string;
}

export const LEVELS: readonly Level[] = [
  {
    day: "Monday",
    puzzle: PUZZLE_001,
    maxEdits: 1,
    goals: ["saved", "nobody_hurt", "everyone_arrives"],
    hints: [
      "Watch the clock: Maya and the car reach the crossing in the same second (7:00:12).",
      "If either of them arrives even one second later, they never meet.",
      "The light controls the car. The trash can could block Maya's usual sidewalk.",
    ],
    labels: { H: "HOME", C: "CAFE" },
    appearance: {},
    barks: { pedestrian: { start: ["Coffee, then work.", "Can't be late today."], arrive: ["Coffee time!", "Made it!"] } },
    perfect: "Maya never even knew. That's how a good Ripple works.",
  },
  {
    day: "Tuesday",
    puzzle: PUZZLE_002,
    maxEdits: 1,
    goals: ["saved", "nobody_hurt", "no_crash"],
    hints: [
      "Two cars today. Dodging the taxi only helps if Leo doesn't walk into the van instead.",
      "In the original morning the van reaches the crossing at 7:00:16.",
      "A car stopped at a red light can get rear-ended by the car behind it. Short delays are safer.",
    ],
    labels: { H: "LEO'S", C: "SCHOOL" },
    appearance: { leo: "kid", van: "van" },
    barks: {
      leo: { start: ["Race you to school!", "Last one there is a slug!"], detour: ["A trash can? Parkour!"], arrive: ["Before the bell!"] },
      van: { start: ["Deliveries, deliveries..."], wait: ["Red. Of course."], bump: ["Did I just...? Oh no."] },
      taxi: { bump: ["My bumper!"], wait: ["Come ON."] },
    },
    perfect: "Not even a scratch. Leo is already bragging about it at recess.",
  },
  {
    day: "Wednesday",
    puzzle: PUZZLE_003,
    maxEdits: 1,
    goals: ["saved", "nobody_hurt", "everyone_arrives"],
    hints: [
      "The taxi reaches the crosswalk at 7:00:12, the same second as Rosa.",
      "Two cars that enter the junction in the same second bump into each other. A fender bender hurts nobody.",
      "For three stars, every car has to get where it's going too. Think about Rosa's walk instead of the traffic.",
    ],
    labels: { H: "ROSA'S", C: "BAKERY" },
    appearance: { rosa: "grandma", van: "van" },
    barks: {
      rosa: {
        start: ["Fresh bread waits for no one."],
        detour: ["A detour? My knees..."],
        arrive: ["Still warm!"],
        stuck: ["Who put that there? I'm staying in."],
      },
      van: { wait: ["Every corner, every light..."], bump: ["Insurance is going to love this."] },
      taxi: { bump: ["WHERE did you come from?!"], stuck: ["Road closed?! I'll be late!"] },
    },
    perfect: "Rosa got the first loaf of the day, and every car got where it was going.",
  },
  {
    day: "Thursday",
    puzzle: PUZZLE_004,
    maxEdits: 2,
    goals: ["saved", "nobody_hurt", "everyone_arrives"],
    hints: [
      "You can change two things today. Try one first and watch who else it affects.",
      "Holding the taxi at the light saves Maya, but it reaches the bike crossing at 7:00:19, exactly when the cyclist does.",
      "Slow the cyclist down a little, so the taxi passes first.",
    ],
    labels: { H: "HOME", C: "CAFE" },
    appearance: {},
    barks: {
      maya: { start: ["Late, late, late!"], arrive: ["Made it! Barely."] },
      cyclist: { start: ["Morning loop!"], detour: ["A crate? Around we go!"], stuck: ["The gate's blocked!"] },
    },
    perfect: "Rush hour, and nobody even noticed. Two small nudges, one quiet morning.",
  },
];

export const GOAL_TEXT: Readonly<Record<GoalKind, (hero: string) => string>> = {
  saved: (hero) => `Get ${hero} there safely`,
  nobody_hurt: () => "Nobody gets hurt",
  everyone_arrives: () => "Everyone gets where they're going",
  no_crash: () => "Not a single scratch: no collisions at all",
};

export function heroName(puzzle: PuzzleDefinition): string {
  return puzzle.actors.find((a) => a.id === puzzle.protagonist)?.label ?? "them";
}

export function goalMet(kind: GoalKind, result: SimulationResult): boolean {
  const last = result.snapshots[result.snapshots.length - 1]!;
  switch (kind) {
    case "saved":
      return result.success;
    case "nobody_hurt":
      return !result.events.some((e) => e.type === "died");
    case "everyone_arrives":
      return last.actors.every((a) => a.status === "arrived");
    case "no_crash":
      return !result.events.some((e) => e.type === "collision");
  }
}

export interface Score {
  /** Whether each of the level's goals was met in this run. */
  readonly met: readonly boolean[];
  /** Cumulative: a star counts only if every goal before it was met too. */
  readonly stars: number;
}

export function scoreRun(level: Level, result: SimulationResult): Score {
  const met = level.goals.map((g) => goalMet(g, result));
  const stars = met.findIndex((m) => !m);
  return { met, stars: stars === -1 ? met.length : stars };
}

export function starText(stars: number, of = 3): string {
  return "★".repeat(stars) + "☆".repeat(of - stars);
}

/** Levels the player may open: the first, plus each one after a level with at least one star. */
export function unlockedCount(best: Readonly<Record<string, number>>, levels: readonly Level[] = LEVELS): number {
  let n = 1;
  while (n < levels.length && (best[levels[n - 1]!.puzzle.id] ?? 0) >= 1) n++;
  return n;
}
