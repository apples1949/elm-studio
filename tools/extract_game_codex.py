#!/usr/bin/env python3
"""Extract the entity codex from a PvZ2 game-data dump (vanilla or a mod).

A game-data folder contains the JSON definition files the game loads:
`ZOMBIETYPES.json`, `PLANTTYPES.json`, `GRIDITEMTYPES.json`, `LEVELMODULES.json`,
`PRESENTTABLES.json`, `GAMEFEATURES.json`, `COLLECTABLETYPES.json`,
`POWERUPTYPES.json`, `PLANTFAMILYTYPES.json`, `LEVELSCORINGRULES.json`,
`WORLDMAPLIST.json` plus the `LEVELS/` and `WORLDS/` folders.

This script turns them into `web/src/data/gameCodex.json`, which the editor uses
for (a) the built-in game codex and (b) validating user imports.

Usage:
    python tools/extract_game_codex.py <game-data-dir> [out.json]
"""
from __future__ import annotations

import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DEFAULT_OUT = os.path.join(ROOT, "web", "src", "data", "gameCodex.json")

MODULE_FILE_GROUPS = {
    "LEVELMODULES.json": "levelModules",
    "LEVELMUTATORMODULES.json": "mutatorModules",
    "LEVELMODULESDIFFICULTY.json": "difficultyModules",
}


def load(path: str):
    try:
        with open(path, encoding="utf-8-sig") as fh:
            return json.load(fh)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None


def objects_of(path: str) -> list[dict]:
    data = load(path)
    if isinstance(data, dict):
        objs = data.get("objects")
        return [o for o in objs if isinstance(o, dict)] if isinstance(objs, list) else []
    if isinstance(data, list):
        return [o for o in data if isinstance(o, dict)]
    return []


def type_name(obj: dict) -> str:
    data = obj.get("objdata") or {}
    name = data.get("TypeName") or data.get("Type") or data.get("Feature") or data.get("FeatureType")
    if isinstance(name, str) and name:
        return name
    aliases = obj.get("aliases") or []
    for alias in aliases:
        if isinstance(alias, str) and alias:
            return alias
    return ""


def find_file(root: str, name: str) -> str | None:
    direct = os.path.join(root, name)
    if os.path.exists(direct):
        return direct
    for candidate in glob.glob(os.path.join(root, "**", name), recursive=True):
        return candidate
    return None


def classify(objects: list[dict]) -> dict[str, list[dict]]:
    buckets: dict[str, list[dict]] = {
        "zombies": [],
        "plants": [],
        "gridItems": [],
        "presentTables": [],
        "gameFeatures": [],
        "collectables": [],
        "powerups": [],
        "plantFamilies": [],
        "scoringRules": [],
    }
    for obj in objects:
        cls = str(obj.get("objclass") or "")
        name = type_name(obj)
        if not cls or "Template" in str(obj.get("#comment", "")):
            continue
        data = obj.get("objdata") or {}
        if cls.startswith("ZombieType"):
            buckets["zombies"].append({"code": name, "class": cls, "homeWorld": data.get("HomeWorld", "")})
        elif cls.startswith("PlantType"):
            buckets["plants"].append({"code": name, "class": cls, "framework": data.get("PlantFramework", "")})
        elif cls.startswith("GridItemType"):
            buckets["gridItems"].append({"code": name, "class": cls})
        elif cls == "PresentTable":
            buckets["presentTables"].append({"code": name})
        elif cls == "GameFeatureType":
            buckets["gameFeatures"].append(
                {"code": data.get("Feature") or name, "typeName": name, "visible": bool(data.get("VisibleInAlmanac"))}
            )
        elif cls.startswith("Collectable"):
            buckets["collectables"].append({"code": name, "class": cls})
        elif cls.startswith("Powerup"):
            buckets["powerups"].append({"code": name, "class": cls})
        elif cls == "PlantFamilyType":
            buckets["plantFamilies"].append({"code": name})
        elif cls == "LevelScoringRules":
            buckets["scoringRules"].append({"code": name})
    return buckets


def collect_modules(root: str) -> dict[str, list[dict]]:
    out: dict[str, list[dict]] = {}
    for filename, key in MODULE_FILE_GROUPS.items():
        path = find_file(root, filename)
        if not path:
            continue
        modules: list[dict] = []
        for obj in objects_of(path):
            aliases = [a for a in (obj.get("aliases") or []) if isinstance(a, str)]
            if not aliases:
                continue
            modules.append(
                {
                    "alias": aliases[0],
                    "aliases": aliases,
                    "objclass": str(obj.get("objclass") or ""),
                    "fields": sorted((obj.get("objdata") or {}).keys())[:24],
                }
            )
        out[key] = modules
    return out


def collect_worlds(root: str) -> list[dict]:
    worlds: list[dict] = []
    seen: set[str] = set()
    candidates: list[str] = []
    for pattern in ("WORLDS/**/*.json", "worlds/**/*.json"):
        candidates.extend(glob.glob(os.path.join(root, pattern), recursive=True))
    for path in sorted(set(candidates)):
        for obj in objects_of(path):
            data = obj.get("objdata") or {}
            # World files are named after their folder (WORLDS/BEACH/WORLDMAP.json).
            folder = os.path.basename(os.path.dirname(path))
            name = type_name(obj) or folder.lower()
            if not name or name in seen:
                continue
            seen.add(name)
            worlds.append(
                {
                    "code": name,
                    "class": str(obj.get("objclass") or ""),
                    "file": os.path.relpath(path, root).replace("\\", "/"),
                }
            )
    # compact list of worlds (one per file) is enough for a picker
    return worlds


def collect_level_stats(root: str) -> dict:
    levels_dir = os.path.join(root, "LEVELS")
    if not os.path.isdir(levels_dir):
        # some dumps use a lower-case folder
        for candidate in glob.glob(os.path.join(root, "*", "levels")):
            if os.path.isdir(candidate):
                levels_dir = candidate
                break
    if not os.path.isdir(levels_dir):
        return {"levels": 0}
    count = 0
    stages: dict[str, int] = {}
    for path in glob.glob(os.path.join(levels_dir, "**", "*.json"), recursive=True):
        data = load(path)
        if not isinstance(data, dict):
            continue
        count += 1
        for obj in data.get("objects") or []:
            if isinstance(obj, dict) and obj.get("objclass") == "LevelDefinition":
                stage = (obj.get("objdata") or {}).get("StageModule")
                if isinstance(stage, str):
                    match = re.match(r"RTID\((.+?)@", stage)
                    if match:
                        stages[match.group(1)] = stages.get(match.group(1), 0) + 1
    return {"levels": count, "stages": dict(sorted(stages.items(), key=lambda kv: -kv[1]))}


def main() -> None:
    src = sys.argv[1]
    out = sys.argv[2] if len(sys.argv) > 2 else DEFAULT_OUT
    if not os.path.isdir(src):
        sys.exit(f"not a folder: {src}")

    # All root-level definition files (the mod dumps have the same layout).
    objects: list[dict] = []
    for path in sorted(glob.glob(os.path.join(src, "*.json"))):
        objects.extend(objects_of(path))

    buckets = classify(objects)
    modules = collect_modules(src)
    data = {
        "source": os.path.basename(src.rstrip("/\\")),
        "counts": {key: len(value) for key, value in buckets.items()},
        **{key: value for key, value in buckets.items()},
        **modules,
        "worlds": collect_worlds(src),
        "levelStats": collect_level_stats(src),
    }
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=1, sort_keys=False)
    print(f"wrote {out}")
    for key, count in data["counts"].items():
        if count:
            print(f"  {key:16s} {count}")
    for key in MODULE_FILE_GROUPS.values():
        if key in data:
            print(f"  {key:16s} {len(data[key])}")
    print(f"  worlds           {len(data['worlds'])}")
    print(f"  levels           {data['levelStats'].get('levels', 0)}")
    print(f"  stages           {len(data['levelStats'].get('stages', {}))}")


if __name__ == "__main__":
    main()
