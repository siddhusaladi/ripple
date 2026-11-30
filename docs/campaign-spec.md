# Campaign Puzzles 002–004: Specification and Hand Derivations

Session 5 (2026-11-29, Akshay's session; agent-designed under his "free rein"
instruction). Data: `src/puzzles/puzzle-00{2,3,4}.json`. Level metadata (goals,
hints, change limits): `src/game/campaign.ts`. Tests:
`tests/simulation/campaign-levels.test.ts` (ticks) and
`tests/game/campaign.test.ts` (stars).

Rules are unchanged (`handoff/PROJECT_SPEC.md`). The only engine change in this
session is D9 (several changes per run, one per object), which Thursday uses.
Each actor moves one edge per tick, so an actor reaches route index *k* at tick
*k* unless it waits. Two actors collide when they end a tick on the same node
and at least one of them entered it that tick. **Every actor that has not
`arrived` stays on the map, including dead pedestrians and crashed vehicles.**

Signal shorthand: `(period, green, offset)`; green at tick t iff
`(t + offset) mod period < green`.

## Stars

Stars are cumulative: ★ the protagonist arrives; ★★ also nobody dies; ★★★ also
the level's third goal ("everyone arrives" on Monday, Wednesday and Thursday;
"no collisions at all" on Tuesday). `tests/game/campaign.test.ts` checks that
every level has a three-star solution within its change limit.

## Puzzle 002 "The Second Car" (Tuesday, 1 change)

Leo `s4_7 → s17_10`: 10 segments along y=7, crosswalk `x14_8`, `x14_9`
(**t=12**), then `s14_10…s17_10` (arrives 16). Bypass A (`s7_7 s7_6 s8_6 s9_6
s9_7`) adds +2; bypass B (`s10_7 s10_6 s10_5 s11_5 s12_5 s12_6 s12_7`) adds +4.

Taxi `r2_9`: at `r13_9` at 11, signalled edge into `x14_9` at 12. Van `r0_9`:
two ticks behind, at `r13_9` at 13. Default light (8,5,0): green t mod 8 < 5.

| Edit | Derivation | Result | Stars |
|---|---|---|---|
| none | t=12 green: taxi and Leo both enter `x14_9` → Leo dies. Van red at 14 (6), 15 (7), green 16 → enters `x14_9` where the wreck and Leo's body are | killed at 12; bump at 16 (`leo+taxi+van`) | 0 |
| quick red (8,5,3) | t=12: (15) mod 8 = 7 red, taxi waits; t=13: 0 green, taxi enters as Leo leaves. Van reaches `r13_9` at 13 as the taxi leaves it; t=14: 1 green → crosswalk at 14 | no collisions; Leo 16, end 23 | ★★★ |
| long red (8,5,1) | taxi red at 12, 13, 14. The van enters `r13_9` at 13 while the taxi waits there | rear-end at `r13_9` t=13; Leo safe at 16 | ★★ |
| trash can at (8,7) | Leo +2: crosswalk at 14. Taxi crossed at 12; van waiting at 14–15, crosses at 16 | no collisions; Leo 18, end 25 | ★★★ |
| trash can at (11,7) | Leo +4: crosswalk at 16, exactly when the van enters | Leo killed by the van at 16 | 0 |

## Puzzle 003 "Fender Bender" (Wednesday, 1 change)

Rosa `s22_3 → s14_10`: down her path (4), west along y=7 to `s16_7` (10),
`x16_8` (11), `x16_9` (**12**), `s16_10` (13), `s15_10`, `s14_10` (15).
Garden bypass `s20_7 s20_6 s19_6 s18_6 s18_7` adds +2.

Taxi `r4_9` east: `j10_9` at 6, `x16_9` at 12, `r23_9` at 19. Van `v10_3`
south: `v10_8` at 5, then the signalled edge into `j10_9`. Corner light
(8,4,0): green t mod 8 < 4.

| Edit | Derivation | Result | Stars |
|---|---|---|---|
| none | van red at 6, 7; green at 8 → junction at 8 (taxi passed at 6); van exits 11. Taxi and Rosa enter `x16_9` at 12 | Rosa killed at 12 | 0 |
| shorter red (8,4,2) | t=6: (8) mod 8 = 0 green → van enters `j10_9` at 6, same tick as the taxi | bump at `j10_9` t=6; Rosa arrives 15 | ★★ |
| longer red (8,4,6) | van red 6–9, green at 10. Taxi unaffected | Rosa killed at 12 | 0 |
| barrier at (19,7) | Rosa +2: `x16_9` at 14, taxi passed at 12 (at `r18_9` by 14) | everyone arrives; Rosa 17, end 19 | ★★★ |
| barrier at (22,5) | Rosa's only path is blocked | `no_route`: she stays home | 0 |
| barrier at (7,9) | the taxi's only road is blocked | taxi `no_route`; Rosa arrives 15 | ★★ |

## Puzzle 004 "Rush Hour" (Thursday, up to 2 changes)

Maya `s4_7 → s16_10`: `x14_9` at **12**, arrives 15. Taxi `r2_9`: `x14_9` at
12 under the default light (8,5,0), then `r15…r17`, bike crossing `k18_9` at 16.
Cyclist `b21_3`: west along y=3 to `b13_3` (8), `b13_4`, `b13_5` (10), east
along y=5 to `b18_5` (15), `b18_6`, `b18_7` (17), `k18_8` (18), **`k18_9` (19)**,
`b18_10…b18_12` (22). Loop bypass `b14_5 b14_6 b15_6 b16_6 b16_5` adds +2.

| Edit(s) | Derivation | Result | Stars |
|---|---|---|---|
| none | taxi hits Maya at 12; the cyclist crosses at 19 behind the wreck | Maya killed | 0 |
| long red (8,5,1) | taxi waits 12–14, `x14_9` at 15, `k18_9` at 19 = the cyclist | Maya arrives 15; cyclist killed at 19 | ★ |
| long red + crate on the loop (15,5) | cyclist +2 → `k18_9` at 21; the taxi was there at 19 | no collisions; everyone arrives at 24 | ★★★ |
| long red + crate at the gate (13,4) | cyclist has no route | Maya safe; cyclist stays | ★★ |
| barrier on the road (6,9) | taxi has no route | Maya 15, cyclist 22; taxi stays | ★★ |
| barrier on the sidewalk (11,7) | Maya has no route | `no_route` | 0 |

## Derivation errors found by the tests

The tests were written from the tables above before they were run. 15 of 16
matched on the first run. One did not: for Tuesday's original morning I had
written the second collision as `taxi+van`. The engine reported
`leo+taxi+van`. PROJECT_SPEC says collisions involve every actor "still on the
map (status other than `arrived`)", and a killed pedestrian has status `dead`,
so Leo is part of the group. The engine follows the written rule; my
derivation forgot it. The expectation was corrected to the rule (the test has a
comment saying so), not to make failing code pass.

---

# Session 6 additions: light dials and Friday

Light options are now **dials**: `+k s` sets the cycle's offset to
`(default offset + k) mod period`, for k = 1..7. Option text describes the
action only; the plan view (routes, crossing badges, light strips) gives the
player the facts to work out the effect.

## Tuesday's dial (default (8,5,0); taxi first tries at 12, van at 14)

The taxi must not enter at 12 (Leo) and must have left the stop line by 13
(the van arrives there at 13). Green iff `(t + k) mod 8 < 5`.

| k | t=12 | t=13 | taxi enters | result | stars |
|---|---|---|---|---|---|
| 1 | R | R | 15 | rear-end at 13 | ★★ |
| 2 | R | R | 14 | rear-end at 13 | ★★ |
| 3 | R | G | 13 | van enters at 14 (G); clean | ★★★ |
| 4–7 | G | – | 12 | Leo killed | 0 |

## Wednesday's dial (default (8,4,0); the van first tries the junction at 6)

The taxi is in the junction at 6. Green iff `(t + k) mod 8 < 4`; k = 2, 3, 4, 5
are green at 6 → bump (★★); k = 1 → van enters at 7, k = 6 → 10, k = 7 → 9;
Rosa is killed at 12 (0).

## Puzzle 005 "Double Trouble" (Friday, up to 2 changes)

Leo `s2_7`: crosswalk A `x7_9` at **7** (detour via the plaza: +2 → 9), school
at 10. Maya `s23_0`: down her path and west, crosswalk B `x17_9` at **15**
(detour through the garden: +2 → 17), cafe at 18. Taxi `r0_9`: A at 7, corner
`j11_9` at 11, B's stop line `r16_9` at 16, tries B at 17. Van `v11_0`: corner
at 9, `r16_9` at 14, tries B at 15. Both lights default (8,5,1): green iff
`(t+1) mod 8 < 5`, so green at 7 (A) and at 15 and 17 (B).

Original: taxi kills Leo at A (7); van kills Maya at B (15).

Light A (taxi tries at 7), green iff `(t + 1 + k) mod 8 < 5`:
k = 1–4 green at 7 (Leo killed); **k = 5 → enters 10, k = 6 → 9, k = 7 → 8**.
The taxi then reaches `r16_9` at `T_A + 9` and tries B at `T_A + 10`.

Light B (van tries at 15): k = 1–4 green at 15 (Maya killed);
**k = 5 → 18, k = 6 → 17, k = 7 → 16**. The van waits on `r16_9` until it
leaves at `V_B`. A taxi entering `r16_9` before then rear-ends it.

| Combination | Reasoning | Stars |
|---|---|---|
| A k∈{5,6,7} + B k∈{5,6,7} | taxi enters `r16_9` at 19, 18, 17; rear-end only if it arrives before the van leaves: A+7 (17) with B+5 (van leaves 18) | 8 × ★★★, 1 × ★★ |
| barrier on Leo's sidewalk + B+7 | Leo crosses A at 9 after the taxi (7); taxi enters `r16_9` at 16 as the van leaves at 16 | ★★★ |
| barrier on Leo's sidewalk + B+6 / B+5 | the van is still waiting at 16 | ★★ (rear-end) |
| barrier on Maya's sidewalk + A k∈{5,6,7} | Maya crosses B at 17; van crossed at 15; taxi tries B at 18/19/20 (default B), crosses at 18, 19, or 23 after waiting | 3 × ★★★ |
| barrier on Main Street + B k∈{5,6,7} / barrier on the van's road + A k∈{5,6,7} | one car never leaves | ★★ |
| any single change | at most one of Leo and Maya is saved | ≤ ★ |

Total: 105 two-change combinations (7×7 + 7×4 + 7×4), exactly **12** perfect.
`tests/game/campaign.test.ts` enumerates all 105 and checks both counts. The
39 tick-level tests and the count of 12 matched the derivation on the first run.
