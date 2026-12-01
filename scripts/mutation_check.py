"""Mutation check behind DECISIONS D4 (does the suite catch broken rules?).

    python3 scripts/mutation_check.py > docs/evidence/mutation-checks-2026-12-01.txt

Needs `npm ci` done (uses node_modules/.bin/vitest). Works in a temporary git worktree of HEAD, so
the checkout you run it from is never modified. For each mutation it breaks one core simulation
rule, runs the full test suite, and reports how many tests fail, which files they are in, and how
many of the *consistency* tests fail (determinism, browser pose = headless, plan view = simulation).
"""
import os, re, subprocess, sys, tempfile
from collections import Counter
from datetime import datetime

ROOT = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True, check=True).stdout.strip()
MUTATIONS = [
    ("M1: cars ignore traffic lights (KIND_TRAITS.car.obeysSignals = false)", "src/simulation/Actor.ts",
     'car: { mode: "car", obeysSignals: true, vulnerable: false }', 'car: { mode: "car", obeysSignals: false, vulnerable: false }'),
    ("M2: obstacles never block (World.blockedNodes returns an empty set)", "src/simulation/World.ts",
     "blockedNodes(): Set<string> {", "blockedNodes(): Set<string> { return new Set();"),
    ("M3: collisions ignored (Simulation.resolveCollisions does nothing)", "src/simulation/Simulation.ts",
     "private resolveCollisions(t: number, movers: ReadonlySet<Actor>): void {",
     "private resolveCollisions(t: number, movers: ReadonlySet<Actor>): void { return;"),
]
CONSISTENCY = re.compile(r"determinism\.test|draws headless positions|agrees with the simulation")


def run_suite(cwd: str) -> str:
    vitest = os.path.join(cwd, "node_modules", ".bin", "vitest")
    # Vitest prints the summary on stdout and each failing test on stderr: keep both.
    done = subprocess.run([vitest, "run"], cwd=cwd, capture_output=True, text=True)
    return done.stdout + "\n" + done.stderr


def summarize(out: str) -> None:
    clean = re.sub(r"\x1b\[[0-9;]*m", "", out)
    for line in clean.splitlines():
        if re.match(r"\s*(Test Files|Tests)\s", line):
            print(line.rstrip())
    fails = [l for l in clean.splitlines() if l.startswith(" FAIL ")]
    if fails:
        print("failing tests by file:")
        for f, n in sorted(Counter(re.sub(r"^ FAIL +(\S+) .*", r"\1", l) for l in fails).items()):
            print(f"  {n:4} {f}")
    print("consistency tests failing:", sum(1 for l in fails if CONSISTENCY.search(l)))


def main() -> None:
    head = subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=ROOT, capture_output=True, text=True, check=True).stdout.strip()
    print(f"Mutation checks (DECISIONS D4), {datetime.now():%Y-%m-%d %H:%M}, commit {head}, by scripts/mutation_check.py.")
    print("Each mutation breaks one core rule in a temporary worktree (never committed), then runs the full suite.")
    with tempfile.TemporaryDirectory() as tmp:
        wt = os.path.join(tmp, "wt")
        subprocess.run(["git", "worktree", "add", "-q", "--detach", wt, "HEAD"], cwd=ROOT, check=True)
        try:
            os.symlink(os.path.join(ROOT, "node_modules"), os.path.join(wt, "node_modules"))
            print("\n== Baseline (no mutation)"); summarize(run_suite(wt))
            for name, path, old, new in MUTATIONS:
                subprocess.run(["git", "checkout", "-q", "--", "src"], cwd=wt, check=True)
                file = os.path.join(wt, path)
                src = open(file).read()
                if src.count(old) != 1:
                    sys.exit(f"{name}: pattern not found in {path}")
                open(file, "w").write(src.replace(old, new))
                print(f"\n== {name}\npatch: {path}"); summarize(run_suite(wt))
            subprocess.run(["git", "checkout", "-q", "--", "src"], cwd=wt, check=True)
            print("\n== Restored"); summarize(run_suite(wt))
        finally:
            subprocess.run(["git", "worktree", "remove", "--force", wt], cwd=ROOT)


if __name__ == "__main__":
    main()
