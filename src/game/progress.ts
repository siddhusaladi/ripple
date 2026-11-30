// Saved campaign progress (best stars per puzzle, last level played) in localStorage.
// Per-browser convenience only; the game works the same if storage is unavailable.
const BEST_KEY = "ripple.progress.v1";
const LAST_KEY = "ripple.lastLevel";

export function loadBest(): Record<string, number> {
  try {
    const raw = JSON.parse(window.localStorage.getItem(BEST_KEY) ?? "{}") as unknown;
    if (typeof raw !== "object" || raw === null) return {};
    return Object.fromEntries(Object.entries(raw).filter(([, v]) => typeof v === "number")) as Record<string, number>;
  } catch {
    return {};
  }
}

/** Records a run's stars, keeping the best per puzzle. Returns the updated table. */
export function saveBest(puzzleId: string, stars: number): Record<string, number> {
  const best = loadBest();
  if (stars > (best[puzzleId] ?? 0)) best[puzzleId] = stars;
  try {
    window.localStorage.setItem(BEST_KEY, JSON.stringify(best));
  } catch {
    // Storage unavailable: progress lasts for this page only.
  }
  return best;
}

export function loadLastLevel(): number | null {
  try {
    const n = Number(window.localStorage.getItem(LAST_KEY));
    return Number.isInteger(n) && n >= 1 ? n : null;
  } catch {
    return null;
  }
}

export function saveLastLevel(levelNumber: number): void {
  try {
    window.localStorage.setItem(LAST_KEY, String(levelNumber));
  } catch {
    // ignore
  }
}

const PLANNER_KEY = "ripple.planner.v1";

/** Puzzle ids where the player earned the 🧠 Planner badge (three stars within par replays). */
export function loadPlanner(): Set<string> {
  try {
    const raw = JSON.parse(window.localStorage.getItem(PLANNER_KEY) ?? "[]") as unknown;
    return new Set(Array.isArray(raw) ? raw.filter((v): v is string => typeof v === "string") : []);
  } catch {
    return new Set();
  }
}

export function savePlanner(puzzleId: string): Set<string> {
  const set = loadPlanner();
  set.add(puzzleId);
  try {
    window.localStorage.setItem(PLANNER_KEY, JSON.stringify([...set]));
  } catch {
    // ignore
  }
  return set;
}
