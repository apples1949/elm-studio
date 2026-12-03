#!/usr/bin/env python3
"""Derive the authoritative module alias registry from a PvZ2 level dump.

For every level object we record which alias the level registers in
`LevelDefinition.Modules` and which object class it resolves to.  That gives the
exact alias names the game expects (e.g. `FrozenPlantPlacement` →
`InitialPlantProperties`), which the editor uses when writing levels.

Usage: python tools/extract_module_alias_map.py <game-dump> [out.json]
"""
from __future__ import annotations

import collections
import json
import os
import re
import sys

DEFAULTS = os.path.join(os.path.expanduser("~"), "Downloads")


def main() -> None:
    base = sys.argv[1] if len(sys.argv) > 1 else os.path.join(DEFAULTS, "2 (1)")
    out = sys.argv[2] if len(sys.argv) > 2 else None
    levels_dir = os.path.join(base, "LEVELS")
    if not os.path.isdir(levels_dir):
        levels_dir = base

    # alias -> {objclass: count}
    alias_classes: dict[str, collections.Counter[str]] = {}
    # module registration RTID alias -> group -> count
    registrations: collections.Counter[str] = collections.Counter()
    # wave action alias patterns
    wave_aliases: collections.Counter[str] = collections.Counter()
    # stage module alias -> objclass
    stage_classes: dict[str, str] = {}

    for root, _dirs, names in os.walk(levels_dir):
        for name in names:
            if not name.lower().endswith(".json"):
                continue
            try:
                data = json.load(open(os.path.join(root, name), encoding="utf-8"))
            except (json.JSONDecodeError, UnicodeDecodeError):
                continue
            objects = data.get("objects") if isinstance(data, dict) else None
            if not isinstance(objects, list):
                continue
            for obj in objects:
                if not isinstance(obj, dict):
                    continue
                cls = str(obj.get("objclass") or "")
                aliases = obj.get("aliases") or []
                if not isinstance(aliases, list):
                    continue
                for alias in aliases:
                    if not isinstance(alias, str):
                        continue
                    alias_classes.setdefault(alias, collections.Counter())[cls] += 1
                    if re.match(r"^Wave\d+", alias):
                        wave_aliases[re.sub(r"Wave\d+", "WaveN", alias)] += 1
                if cls == "LevelDefinition":
                    payload = obj.get("objdata") or {}
                    stage = payload.get("StageModule")
                    if isinstance(stage, str):
                        match = re.match(r"RTID\((.+?)@(.+?)\)", stage)
                        if match:
                            stage_classes[match.group(1)] = stage_classes.get(match.group(1), "")
                    for module in payload.get("Modules") or []:
                        if not isinstance(module, str):
                            continue
                        match = re.match(r"RTID\((.+?)@(.+?)\)", module)
                        if match:
                            registrations[match.group(1)] += 1
                            if match.group(2) == "LevelModules":
                                stage_classes.setdefault(match.group(1), "")

    mapping = {
        alias: cls.most_common(1)[0][0]
        for alias, cls in alias_classes.items()
        if cls
    }
    # Only keep aliases that are actually registrations (module table entries).
    registry = {
        alias: mapping[alias]
        for alias in registrations
        if alias in mapping
    }
    result = {
        "source": os.path.basename(base.rstrip("/\\")),
        "registrations": dict(registrations.most_common()),
        "aliasToClass": dict(sorted(mapping.items())),
        "moduleRegistry": dict(sorted(registry.items())),
        "waveAliasPatterns": dict(wave_aliases.most_common()),
    }
    text = json.dumps(result, ensure_ascii=False, indent=1, sort_keys=False)
    if out:
        open(out, "w", encoding="utf-8").write(text)
        print(f"wrote {out}")
    else:
        print(text[:4000])
    print(f"aliases={len(mapping)} registrations={len(registrations)} wave patterns={len(wave_aliases)}")


if __name__ == "__main__":
    main()
