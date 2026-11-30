// Prints, as JSON, what the browser must show for every single option on every campaign day
// (plus every two-change combination on two-change days): hero, success, end tick, stars.
// Used by scripts/campaign_sweep.py to check the browser against the headless simulation.
import { LEVELS, scoreRun } from "../src/game/campaign";
import { runSimulation, type Intervention } from "../src/simulation";

const runs = LEVELS.flatMap((level, i) => {
  const options: Intervention[] = level.puzzle.objects.flatMap((o) => o.modifications.map((m) => ({ objectId: o.id, modificationId: m.id })));
  const combos: Intervention[][] = [[], ...options.map((o) => [o])];
  if (level.maxEdits >= 2) {
    for (const a of options) for (const b of options) if (a.objectId < b.objectId) combos.push([a, b]);
  }
  const hero = level.puzzle.actors.find((a) => a.id === level.puzzle.protagonist)!.label;
  return combos.map((edits) => {
    const result = runSimulation(level.puzzle, edits);
    return { level: i + 1, edits, hero, success: result.success, endTick: result.endTick, stars: scoreRun(level, result).stars };
  });
});
console.log(JSON.stringify(runs));
