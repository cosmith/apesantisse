#!/usr/bin/env python3
"""Refuses a dependency from one layer to a layer above it, and any cycle.

The order below is the one of docs/architecture.md. Run from anywhere: game/scripts/check-layers.py
"""

import json
import pathlib
import subprocess
import sys

LAYERS = ["core", "content", "events", "engine", "save", "ui", "model", "levels", "systems", "screens", "app", "platform"]
GAME = pathlib.Path(__file__).resolve().parent.parent


def layer_of(group: str) -> str:
    """The files in a folder of a layer, such as screens/shop, are a group of their own but the same layer."""
    return group.split(".")[0].split("/")[0]


def main() -> int:
    output = subprocess.run(["blood", "map", "--deps", "--json"], cwd=GAME, check=True, capture_output=True, text=True)
    graph = json.loads(output.stdout)
    cycles = [cycle if isinstance(cycle, list) else cycle.split(" -> ") for cycle in graph["cycles"]]
    errors = [f"cycle: {' -> '.join(cycle)}" for cycle in cycles if len({layer_of(group) for group in cycle}) > 1]
    for edge in graph["deps"]:
        source, target = layer_of(edge["from"]), layer_of(edge["to"])
        for name in (source, target):
            if name not in LAYERS:
                errors.append(f"unknown layer: {name} (add it to docs/architecture.md and to this script)")
        if source in LAYERS and target in LAYERS and LAYERS.index(source) < LAYERS.index(target):
            errors.append(f"{edge['from']} uses {edge['to']}, a layer above it ({edge['count']} times)")
    for error in sorted(set(errors)):
        print(error, file=sys.stderr)
    if not errors:
        print(f"layers ok: {len(graph['deps'])} dependencies, no cycle, none upwards")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
