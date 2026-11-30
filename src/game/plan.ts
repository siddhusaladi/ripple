// The plan view: what the player can know before a replay, so puzzles are solved by reasoning
// rather than guessing. Everything here is *intent* fixed at tick 0 (routes, when each actor would
// reach a place if nothing stopped them, light schedules). It never runs the morning forward, so it
// cannot reveal an outcome: waits, crashes, and who survives are for the player to work out.
import { KIND_TRAITS, NavGraph } from "../simulation";
import type { Intervention, PuzzleDefinition, SignalCycle, SimulationResult } from "../simulation/types";

export interface PlannedRoute {
  readonly actorId: string;
  /** Planned nodes from start to destination, or null when the actor has no way through. */
  readonly nodes: readonly string[] | null;
}

export interface Meeting {
  readonly nodeId: string;
  /** Route index = the tick the actor would be here if nobody waited. Ordered by actor declaration. */
  readonly etas: ReadonlyArray<{ readonly actorId: string; readonly tick: number }>;
}

export interface StopLine {
  readonly actorId: string;
  /** Node in front of the light; the actor first tries to cross at `arrives + 1`. */
  readonly nodeId: string;
  readonly signalId: string;
  readonly arrives: number;
}

/** Routes as planned at tick 0 of this result (route_planned / no_route events only). */
export function plannedRoutes(puzzle: PuzzleDefinition, result: SimulationResult): PlannedRoute[] {
  return puzzle.actors.map((actor) => {
    const planned = result.events.find((e) => e.tick === 0 && e.type === "route_planned" && e.actorId === actor.id);
    return { actorId: actor.id, nodes: planned?.type === "route_planned" ? planned.nodes : null };
  });
}

/**
 * Places where routes cross and someone could get hurt: nodes on a person's route that a vehicle
 * also uses, and nodes two vehicles reach from different directions. Vehicles following each other
 * down the same road are not listed (that would mark every tile).
 */
export function meetings(puzzle: PuzzleDefinition, routes: readonly PlannedRoute[]): Meeting[] {
  const visits = new Map<string, Array<{ actorId: string; tick: number; from: string | null }>>();
  for (const route of routes) {
    if (!route.nodes) continue;
    route.nodes.forEach((node, tick) => {
      if (tick === 0) return; // starting positions are not meeting points
      const list = visits.get(node) ?? [];
      list.push({ actorId: route.actorId, tick, from: route.nodes![tick - 1] ?? null });
      visits.set(node, list);
    });
  }
  const isVehicle = (id: string): boolean => !KIND_TRAITS[puzzle.actors.find((a) => a.id === id)!.kind].vulnerable;
  const out: Meeting[] = [];
  for (const node of puzzle.nodes) {
    const list = visits.get(node.id);
    if (!list || list.length < 2) continue;
    const vehicles = list.filter((v) => isVehicle(v.actorId));
    const people = list.filter((v) => !isVehicle(v.actorId));
    const crossingVehicles = new Set(vehicles.map((v) => v.from)).size > 1;
    if ((vehicles.length > 0 && people.length > 0) || crossingVehicles) {
      out.push({ nodeId: node.id, etas: list.map(({ actorId, tick }) => ({ actorId, tick })) });
    }
  }
  return out;
}

/** Every planned entry into a signalled edge by an actor that obeys lights. */
export function stopLines(puzzle: PuzzleDefinition, routes: readonly PlannedRoute[]): StopLine[] {
  const graph = new NavGraph(puzzle.nodes, puzzle.edges);
  const out: StopLine[] = [];
  for (const route of routes) {
    const actor = puzzle.actors.find((a) => a.id === route.actorId)!;
    const traits = KIND_TRAITS[actor.kind];
    if (!route.nodes || !traits.obeysSignals) continue;
    for (let i = 0; i + 1 < route.nodes.length; i++) {
      const signal = graph.edge(route.nodes[i]!, route.nodes[i + 1]!, traits.mode)?.signal;
      if (signal) out.push({ actorId: actor.id, nodeId: route.nodes[i]!, signalId: signal, arrives: i });
    }
  }
  return out;
}

/** The cycle a light will run with the player's chosen changes. */
export function cycleOf(puzzle: PuzzleDefinition, lightId: string, selections: readonly Intervention[]): SignalCycle {
  const light = puzzle.objects.find((o) => o.id === lightId);
  if (!light || light.kind !== "traffic_light") throw new Error(`"${lightId}" is not a traffic light`);
  const chosen = selections.find((s) => s.objectId === lightId);
  return light.modifications.find((m) => m.id === chosen?.modificationId)?.cycle ?? light.cycle;
}

/** Same rule as the simulation (PROJECT_SPEC §Traffic light): green iff (t + offset) mod period < greenTicks. */
export function greenAt(cycle: SignalCycle, tick: number): boolean {
  const m = (((tick + cycle.offset) % cycle.period) + cycle.period) % cycle.period;
  return m < cycle.greenTicks;
}

/** Plan-view color per actor (CSS hex): the hero yellow, other people violet, vehicles orange. */
export function actorColor(puzzle: PuzzleDefinition, actorId: string): string {
  if (actorId === puzzle.protagonist) return "#ffe066";
  const actor = puzzle.actors.find((a) => a.id === actorId);
  return actor && KIND_TRAITS[actor.kind].vulnerable ? "#d59bff" : "#ff9f43";
}
