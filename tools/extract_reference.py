#!/usr/bin/env python3
"""Extract editorial reference data from the ELM (Easy Level Maker) workbook.

The ELM spreadsheet is the authoritative source for PvZ2 zombie codenames, their
wave-point costs, the plant pool, the stage module property objects and the
misc enumerations used by the editor.  This script converts the spreadsheet into
`web/src/data/reference.json`, which the editor bundles on every platform.

The sheet is a live Google-Sheets export: several cells contain pretty-printed
JSON followed by junk, so JSON is parsed with `raw_decode` (first value wins).

Usage:
    python tools/extract_reference.py "C:/path/to/ELM _ Ver-10.3.xlsx"
"""
from __future__ import annotations

import json
import os
import re
import sys
from typing import Any

try:
    import openpyxl
except ImportError:  # pragma: no cover
    sys.exit("openpyxl is required: pip install openpyxl")

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT_DIR = os.path.join(ROOT, "web", "src", "data")
OUT_FILE = os.path.join(OUT_DIR, "reference.json")

CODEX = re.compile(r"^[a-z][a-z0-9_]*$")


def val(ws, coord: str) -> Any:
    return ws[coord].value


def text(v: Any) -> str:
    if v is None:
        return ""
    return str(v).strip()


def code(v: Any) -> str:
    s = text(v)
    return s if CODEX.match(s) else ""


def lenient_json(blob: str):
    """Parse the first JSON value in a cell that may have trailing junk."""
    try:
        return json.JSONDecoder().raw_decode(blob.lstrip())[0]
    except json.JSONDecodeError:
        return None


def col_letter(i: int) -> str:
    return openpyxl.utils.get_column_letter(i)


def read_run(ws, row: int, start_col: int, end_col: int, pattern=None) -> list[str]:
    """Read a horizontal list of codenames, skipping blanks, keeping order.

    Section captions ("Present Tables", "Collectables", ...) are single cells in
    the same row; they contain spaces, which no game codename does.
    """
    out: list[str] = []
    for c in range(start_col, end_col + 1):
        v = text(val(ws, f"{col_letter(c)}{row}"))
        if not v or " " in v:
            continue
        if pattern is not None:
            if not re.fullmatch(pattern, v):
                continue
        if v not in out:
            out.append(v)
    return out


def parse_zombies(wb) -> list[dict]:
    """Codenames sheet: three (label, codename, cost) blocks per band.

    A label cell that is not a codename starts a new section (world/category).
    Only entries carrying a wave-point cost are playable, so they are the pool.
    """
    ws = wb["Codenames"]
    zombies: dict[str, dict] = {}
    order: list[str] = []
    blocks = [("A", "B", "C"), ("D", "E", "F"), ("G", "H", "I")]
    section = {0: "Ancient Egypt", 1: "Pirate Seas", 2: "Wild West"}
    section_order: list[str] = []

    def note_section(name: str):
        if name and name not in section_order:
            section_order.append(name)

    for r in range(1, ws.max_row + 1):
        for blk, (lc, cc, kc) in enumerate(blocks):
            label = text(val(ws, f"{lc}{r}"))
            zombie_code = code(val(ws, f"{cc}{r}"))
            if not zombie_code:
                if label and not CODEX.match(label) and len(label) < 48 and not label.isdigit():
                    if not label.startswith("Versions stated"):
                        section[blk] = label
                        note_section(label)
                continue
            if zombie_code in zombies:
                continue
            raw_cost = val(ws, f"{kc}{r}")
            try:
                cost = float(str(raw_cost).strip())
            except (TypeError, ValueError):
                cost = None
            if cost is None:
                # codenames without a cost are duplicates of costed entries or
                # non-playable dev zombies; they are not offered in the editor.
                continue
            zombies[zombie_code] = {
                "code": zombie_code,
                "name": label if label and not CODEX.match(label) else zombie_code,
                "cost": cost,
                "world": section[blk],
            }
            order.append(zombie_code)

    note_section(section[0])
    sections = [s for s in section_order if any(z["world"] == s for z in zombies.values())]
    return [zombies[c] for c in order], sections


def parse_plants(wb) -> list[str]:
    """Dictionary row 10 right of HV holds the plant codename reference."""
    ws = wb["Dictionary"]
    start = 230  # HV
    plants = read_run(ws, 10, start, ws.max_column, r"[a-z][a-z0-9_]*")
    return plants


def parse_stages(wb) -> list[dict]:
    """Clipboard-Events!AF lists stage names, AG holds the matching module JSON."""
    ws = wb["Clipboard-Events"]
    stages: list[dict] = []
    seen = set()
    for r in range(60, ws.max_row + 1):
        label = text(val(ws, f"AF{r}"))
        blob = text(val(ws, f"AG{r}"))
        if not label or not blob.startswith("{"):
            continue
        obj = lenient_json(blob)
        if not isinstance(obj, dict):
            continue
        aliases = obj.get("aliases") or []
        if not aliases:
            continue
        name = str(aliases[0])
        if not name.endswith("Stage"):
            continue
        if name in seen:
            continue
        seen.add(name)
        objdata = obj.get("objdata") or {}
        stages.append(
            {
                "name": name,
                "label": label,
                "objclass": obj.get("objclass", "StageModuleProperties"),
                "resourceGroups": objdata.get("ResourceGroupNames", []),
                "module": obj,
            }
        )
    stages.sort(key=lambda s: s["name"])
    return stages


def parse_enums(wb) -> dict:
    """Misc enumerations kept in the Dictionary reference block."""
    ws = wb["Dictionary"]
    mowers = read_run(ws, 34, 88, 120)                      # CJ34 → row of mower modules
    worlds = [
        "egypt", "pirate", "cowboy", "future", "dark", "beach", "iceage",
        "lostcity", "eighties", "dino", "modern",
    ]
    normal = read_run(ws, 25, 70, 200) or []
    shiny = read_run(ws, 26, 70, 200) or []
    for w in worlds:
        for target, suffix in ((normal, "normal"), (shiny, "shiny")):
            name = f"{w}_{suffix}_01"
            if name not in target:
                target.append(name)
    features = [f for f in read_run(ws, 15, 70, 200) if f.startswith("feature_")]
    reward_params = read_run(ws, 3, 70, 200)
    return {
        "mowers": mowers,
        "presentTables": {"normal": normal, "shiny": shiny},
        "gameFeatures": features,
        "rewardParams": reward_params,
    }


def parse_wave_modules(wb) -> list[dict]:
    """Wave-level extra modules exposed by ELM (gravestones, ambushes, ...)."""
    return [
        {"id": "none", "label": "None"},
        {"id": "gravestones", "label": "SpawnGravestonesWaveActionProps",
         "objclass": "SpawnGravestonesWaveActionProps"},
        {"id": "portal", "label": "SpawnZombiesFromGridItemSpawnerProps",
         "objclass": "SpawnZombiesFromGridItemSpawnerProps"},
    ]


def main() -> None:
    src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(
        os.path.expanduser("~"), "Downloads", "ELM _ Ver-10.3（副本）.xlsx"
    )
    if not os.path.exists(src):
        sys.exit(f"workbook not found: {src}")
    wb = openpyxl.load_workbook(src, data_only=True)

    zombies, sections = parse_zombies(wb)
    enums = parse_enums(wb)
    data = {
        "source": {
            "workbook": os.path.basename(src),
            "version": "ELM Ver-10.3 / VNL v11.5",
            "sheets": ["Codenames", "Dictionary", "Clipboard-Events"],
        },
        "sections": sections,
        "zombies": zombies,
        "plants": parse_plants(wb),
        "stages": parse_stages(wb),
        "waveModules": parse_wave_modules(wb),
        **enums,
    }

    os.makedirs(OUT_DIR, exist_ok=True)
    with open(OUT_FILE, "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=1, sort_keys=False)

    print(f"wrote {os.path.relpath(OUT_FILE, ROOT)}")
    print(f"  zombies       : {len(zombies)}  sections={len(sections)}")
    print(f"  plants        : {len(data['plants'])}")
    print(f"  stages        : {len(data['stages'])}")
    print(f"  mowers        : {len(data['mowers'])} {data['mowers'][:5]}")
    print(f"  present tables: {len(data['presentTables']['normal'])}/{len(data['presentTables']['shiny'])}")
    print(f"  game features : {len(data['gameFeatures'])}")
    print(f"  reward params : {len(data['rewardParams'])}")


if __name__ == "__main__":
    main()
