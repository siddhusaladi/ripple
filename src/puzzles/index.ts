import type { PuzzleDefinition } from "../simulation/types";
import { loadPuzzle } from "./loadPuzzle";
import puzzle001 from "./puzzle-001.json";
import puzzle002 from "./puzzle-002.json";
import puzzle003 from "./puzzle-003.json";
import puzzle004 from "./puzzle-004.json";
import puzzle005 from "./puzzle-005.json";

export { loadPuzzle, PuzzleValidationError } from "./loadPuzzle";

/** Puzzle 001 "The Intersection", validated and deeply frozen at import time. */
export const PUZZLE_001: PuzzleDefinition = loadPuzzle(puzzle001);
/** Campaign puzzles (session 5); derivations in docs/campaign-spec.md. */
export const PUZZLE_002: PuzzleDefinition = loadPuzzle(puzzle002);
export const PUZZLE_003: PuzzleDefinition = loadPuzzle(puzzle003);
export const PUZZLE_004: PuzzleDefinition = loadPuzzle(puzzle004);
export const PUZZLE_005: PuzzleDefinition = loadPuzzle(puzzle005);

/** Every shipped puzzle, in campaign order. */
export const CATALOG: readonly PuzzleDefinition[] = [PUZZLE_001, PUZZLE_002, PUZZLE_003, PUZZLE_004, PUZZLE_005];
