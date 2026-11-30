// The campaign: "One week in Ripple Town". Level order, story text, goals, hints, and scoring.
// Pure TS (game layer): it reads simulation results and never changes them.
import { PUZZLE_001, PUZZLE_002, PUZZLE_003, PUZZLE_004, PUZZLE_005 } from "../puzzles";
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
  /** "?" signposts on the map: facts the player can use to reason (tile coordinates). */
  readonly clues: ReadonlyArray<{ readonly x: number; readonly y: number; readonly text: string }>;
  /** Replays with changes allowed for the 🧠 Planner badge (three stars within par). */
  readonly par: number;
}

export const LEVELS: readonly Level[] = [
  {
    day: "Monday",
    puzzle: PUZZLE_001,
    maxEdits: 1,
    goals: ["saved", "nobody_hurt", "everyone_arrives"],
    hints: [
      "Read the plan view: the badge at the crossing says Maya and the car both get there at :12.",
      "The car obeys the light; Maya ignores it. Look at the light's strip: what color is it at :12?",
      "Hover an option to preview it: the strip, or Maya's new route, updates before you replay.",
    ],
    labels: { H: "HOME", C: "CAFE" },
    appearance: {},
    barks: { pedestrian: { start: ["Coffee, then work.", "Can't be late today."], arrive: ["Coffee time!", "Made it!"] } },
    perfect: "Maya never even knew. That's how a good Ripple works.",
    clues: [
      { x: 12, y: 10, text: "Cars stop at a red light and wait for green. Pedestrians here never look at the light." },
      { x: 9, y: 6, text: "Maya always takes the shortest way to the cafe. Block it, and she takes the next shortest." },
      { x: 21, y: 3, text: "The cyclist only rides the bike paths. Nothing on them crosses Main Street." },
    ],
    par: 1,
  },
  {
    day: "Tuesday",
    puzzle: PUZZLE_002,
    maxEdits: 1,
    goals: ["saved", "nobody_hurt", "no_crash"],
    hints: [
      "The light strip has two ▲: the taxi first tries to cross at :12, the van at :14.",
      "The van reaches the stop line at :13. If the taxi is still waiting there, the van hits it from behind.",
      "So the light must be red at :12 and green again at :13. Which shift does exactly that?",
    ],
    labels: { H: "LEO'S", C: "SCHOOL" },
    appearance: { leo: "kid", van: "van" },
    barks: {
      leo: { start: ["Race you to school!", "Last one there is a slug!"], detour: ["A trash can? Parkour!"], arrive: ["Before the bell!"] },
      van: { start: ["Deliveries, deliveries..."], wait: ["Red. Of course."], bump: ["Did I just...? Oh no."] },
      taxi: { bump: ["My bumper!"], wait: ["Come ON."] },
    },
    perfect: "Not even a scratch. Leo is already bragging about it at recess.",
    clues: [
      { x: 1, y: 8, text: "The van always leaves the depot two seconds behind the taxi, on the same road." },
      { x: 12, y: 10, text: "Cars don't brake for the car in front. One stopped at a red light gets rear-ended by the next." },
      { x: 9, y: 4, text: "Leo walks around anything in his way, by the shortest detour he can find." },
    ],
    par: 2,
  },
  {
    day: "Wednesday",
    puzzle: PUZZLE_003,
    maxEdits: 1,
    goals: ["saved", "nobody_hurt", "everyone_arrives"],
    hints: [
      "The junction badge says the taxi and the van would both be there at :06, but the van's light is red then.",
      "Two cars in the junction in the same second bump. Nobody is hurt in a fender bender.",
      "For the third star every car must arrive too. Rosa's crosswalk time is :12; what if she were a little later?",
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
    clues: [
      { x: 9, y: 8, text: "The van stops at every red light. The taxi has no light before the crosswalk." },
      { x: 18, y: 5, text: "If her sidewalk is blocked, Rosa cuts through the little garden. It's a few steps longer." },
      { x: 21, y: 4, text: "Rosa's garden path is the only way out of her house." },
    ],
    par: 2,
  },
  {
    day: "Thursday",
    puzzle: PUZZLE_004,
    maxEdits: 2,
    goals: ["saved", "nobody_hurt", "everyone_arrives"],
    hints: [
      "Two changes today. Plan both before you replay: who reaches the bike crossing, and when?",
      "If the light holds the taxi for 3 s, its bike-crossing time moves from :16 to :19. Check the cyclist's badge.",
      "The crate can make the cyclist later. How much later is safe?",
    ],
    labels: { H: "HOME", C: "CAFE" },
    appearance: {},
    barks: {
      maya: { start: ["Late, late, late!"], arrive: ["Made it! Barely."] },
      cyclist: { start: ["Morning loop!"], detour: ["A crate? Around we go!"], stuck: ["The gate's blocked!"] },
    },
    perfect: "Rush hour, and nobody even noticed. Two small nudges, one quiet morning.",

    clues: [
      { x: 19, y: 7, text: "The cyclist obeys no light here: the bike crossing over Main Street has none." },
      { x: 16, y: 7, text: "The bike loop has a little bypass east of the gate. It's a couple of seconds longer." },
      { x: 12, y: 10, text: "A car held at the crosswalk light reaches the bike crossing exactly as late as it waited." },
    ],
    par: 2,
  },
  {
    day: "Friday",
    puzzle: PUZZLE_005,
    maxEdits: 2,
    goals: ["saved", "nobody_hurt", "everyone_arrives"],
    hints: [
      "Two dangers: the taxi meets Leo at crosswalk A (:07), the van meets Maya at B (:15). One change can't fix both.",
      "A light only helps if it is red at the second the car first tries to cross. Read the ▲ on each strip.",
      "A car held at light B can be rear-ended by the next car. Work out when the taxi reaches B's stop line.",
    ],
    labels: { H: "LEO'S", M: "MAYA'S", C: "SCHOOL", Q: "CAFE" },
    appearance: { leo: "kid", van: "van" },
    barks: {
      maya: { start: ["Friday! Almost the weekend."], detour: ["Through the garden, then."], arrive: ["Made it! Happy Friday."] },
      leo: { start: ["Last day of the week!"], detour: ["Shortcut through the plaza!"], arrive: ["Made it!"] },
      van: { wait: ["Red again..."], bump: ["Not again!"], stuck: ["Road closed? I'll wait."] },
      taxi: { wait: ["Hurry up, light."], bump: ["Seriously?!"], stuck: ["Closed?! Fine."] },
    },
    perfect: "Two neighbors, two near misses, and nobody saw a thing. That's a perfect week.",
    clues: [
      { x: 5, y: 10, text: "Light A only stops cars going into Leo's crosswalk. Light B only stops cars going into Maya's." },
      { x: 12, y: 6, text: "The van turns onto Main Street at the corner below, two seconds ahead of the taxi." },
      { x: 15, y: 8, text: "Cars don't brake for the car in front: a car waiting at light B gets hit by the next one." },
      { x: 21, y: 6, text: "Maya's and Leo's sidewalks each have a short detour, if something blocks them." },
    ],
    par: 2,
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
