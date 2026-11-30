// What characters say in speech bubbles, chosen from simulation events. Pure TS, game layer only:
// the words never affect what happens.
import type { ActorKind, PuzzleDefinition, SimEvent } from "../simulation/types";

export type BarkMoment = "start" | "detour" | "wait" | "arrive" | "bump" | "stuck";

/** Lines per actor kind. A level can override them per actor (see campaign.ts). */
export const DEFAULT_BARKS: Readonly<Record<ActorKind, Partial<Record<BarkMoment, readonly string[]>>>> = {
  pedestrian: {
    start: ["Can't be late today.", "Coffee first!", "Lovely morning."],
    detour: ["Who left that there?", "Blocked? Fine, the long way.", "Ugh. Detour."],
    arrive: ["Made it!", "Phew!", "Right on time."],
    stuck: ["I guess I'm staying home."],
  },
  car: {
    start: ["Running late!", "Green lights all the way..."],
    detour: ["Road's blocked. Great."],
    wait: ["Red?! Come on...", "Every. Single. Light.", "Tap tap tap..."],
    bump: ["HEY! My bumper!", "Oof! You okay?"],
    stuck: ["No way through. I'll park."],
  },
  cyclist: {
    start: ["Ding ding!"],
    detour: ["A crate? On MY path?", "Scenic route it is."],
    wait: ["Red light. Deep breath."],
    arrive: ["Wheee!"],
    stuck: ["Can't get through!"],
  },
};

export type BarkOverrides = Readonly<Record<string, Partial<Record<BarkMoment, readonly string[]>>>>;

export interface Bark {
  readonly actorId: string;
  readonly text: string;
}

/**
 * Bubbles to show for a batch of newly reached events. `starting` adds each protagonist's opening
 * line. Line choice is deterministic (by tick and actor), so replays say the same things.
 */
export function barksFor(
  puzzle: PuzzleDefinition,
  events: readonly SimEvent[],
  starting: boolean,
  overrides: BarkOverrides = {},
): Bark[] {
  const out: Bark[] = [];
  const said = new Set<string>();
  const say = (actorId: string, moment: BarkMoment, tick: number): void => {
    const actor = puzzle.actors.find((a) => a.id === actorId);
    if (!actor || said.has(actorId)) return;
    const lines = overrides[actorId]?.[moment] ?? DEFAULT_BARKS[actor.kind][moment];
    if (!lines || lines.length === 0) return;
    const index = (tick + puzzle.actors.indexOf(actor)) % lines.length;
    out.push({ actorId, text: lines[index]! });
    said.add(actorId);
  };
  const waitedBefore = new Set<string>();
  for (const e of events) {
    if (e.type === "route_changed") say(e.actorId, "detour", e.tick);
    else if (e.type === "no_route") say(e.actorId, "stuck", e.tick);
    else if (e.type === "waited_at_signal" && !waitedBefore.has(e.actorId)) {
      waitedBefore.add(e.actorId);
      say(e.actorId, "wait", e.tick);
    } else if (e.type === "arrived" && e.actorId === puzzle.protagonist) say(e.actorId, "arrive", e.tick);
    else if (e.type === "collision" && !events.some((d) => d.type === "died" && d.tick === e.tick)) {
      for (const id of e.actorIds) say(id, "bump", e.tick);
    }
  }
  if (starting) say(puzzle.protagonist, "start", 0);
  return out;
}
