#!/usr/bin/env python3
"""Extract structured catalogues from the community code libraries.

Inputs (defaults point at the user's Downloads folder):
  * `GriditemTypes(障碍物代码).txt` — grid item (obstacle) codes
  * `代码收录v4.1.txt`            — statuses / conditions / misc codes by section
  * `事件代码.txt`                — wave event templates (documented in TS, not parsed)
  * `Timesair Disorderly Flow V2.7.txt` — example levels / level definition keys
  * `天黑僵尸代码.json`           — custom ZombieType example (documented in TS)

Output: `web/src/data/libraries.json`

Usage:
    python tools/extract_code_libraries.py [downloads_dir]
"""
from __future__ import annotations

import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "web", "src", "data", "libraries.json")

DEFAULTS = os.path.join(os.path.expanduser("~"), "Downloads")

CJK = re.compile(r"[\u4e00-\u9fff]")
TRAILING_CODE = re.compile(r"(?P<code>[A-Za-z][A-Za-z0-9_]*)\s*$")
NOTE = re.compile(r"[\[(（【](?P<note>[^\])）】]*)[\])）】]")


def read_text(path: str) -> str:
    raw = open(path, "rb").read()
    for encoding in ("utf-8-sig", "utf-8", "gb18030"):
        try:
            return raw.decode(encoding)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", errors="replace")


def parse_grid_items(path: str) -> list[dict]:
    items: list[dict] = []
    for line in read_text(path).splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("《") or "RTID(" in stripped:
            continue
        match = TRAILING_CODE.search(stripped)
        if not match:
            continue
        code = match.group("code")
        head = stripped[: match.start("code")].rstrip()
        note = ""
        note_match = NOTE.search(head)
        if note_match:
            note = note_match.group("note").strip()
            head = (head[: note_match.start()] + head[note_match.end() :]).strip()
        head = head.strip(" :：\t")
        if not CJK.search(head):
            continue
        items.append(
            {
                "code": code,
                "name": head,
                "note": note,
                "unused": bool(re.search(r"未使用|已删除", note)),
            }
        )
    # De-duplicate by code, keeping the first name.
    seen: set[str] = set()
    unique: list[dict] = []
    for item in items:
        if item["code"] in seen:
            continue
        seen.add(item["code"])
        unique.append(item)
    return unique


def parse_sections(path: str) -> dict:
    """`代码收录v4.1.txt` is a list of sections whose entries are `中文名代码`."""
    sections: dict[str, list[dict]] = {}
    current = "通用"
    for line in read_text(path).splitlines():
        stripped = line.strip()
        if not stripped:
            continue
        has_cjk = bool(CJK.search(stripped))
        has_code = bool(TRAILING_CODE.search(stripped))
        if not has_code:
            # Section heading: Chinese only (no trailing latin code), reasonably short.
            if has_cjk and len(stripped) <= 24 and not stripped.endswith(("：", ":")):
                current = stripped.strip("：: ")
            elif has_cjk and len(stripped) <= 24:
                current = stripped.strip("：: ")
            continue
        match = TRAILING_CODE.search(stripped)
        assert match is not None
        code = match.group("code")
        head = stripped[: match.start("code")].rstrip(" :：\t")
        if not CJK.search(head):
            continue
        sections.setdefault(current, []).append({"code": code, "name": head.strip()})

    # De-duplicate inside each section.
    cleaned: dict[str, list[dict]] = {}
    for name, entries in sections.items():
        seen: set[str] = set()
        rows: list[dict] = []
        for entry in entries:
            if entry["code"] in seen:
                continue
            seen.add(entry["code"])
            rows.append(entry)
        if rows:
            cleaned[name] = rows
    return cleaned


# LevelDefinition keys worth exposing in the editor (verified from community levels).
LEVEL_KEYS = [
    "GameOverDialogShowBrain",
    "FirstIntroNarrative",
    "ReplayIntroNarrative",
    "FirstOutroNarrative",
    "ReplayOutroNarrative",
    "ForceNextLevel",
    "SuppressAwardScreen",
    "DisableSaveGame",
    "SuppressPlantfoodPurchase",
    "DisablePlantBoosts",
    "SuppressSunSpawn",
    "LevelPowerupSet",
    "NameMultiLanguage",
    "WrittenBy",
    "WritenBy",
    "LevelUUID",
    "MusicType",
    "LoadDefaultMusic",
    "AddBonusStartingSun",
    "GameFeaturesToUnlock",
    "ResourceGroupNames",
    "NormalPresentTable",
    "ShinyPresentTable",
    "Loot",
    "StageModule",
    "Modules",
    "LevelNumber",
    "PlantLevel",
    "ZombieLevel",
    "GridItemLevel",
    "StartingSun",
    "Description",
    "Name",
]


def parse_level_keys(path: str) -> list[str]:
    """Collect the keys that appear inside a `LevelDefinition.objdata` block."""
    text = read_text(path)
    found: set[str] = set()
    for key in LEVEL_KEYS:
        if re.search(rf'"{key}"\s*:', text):
            found.add(key)
    return sorted(found)


def main() -> None:
    base = sys.argv[1] if len(sys.argv) > 1 else DEFAULTS
    files = {
        "grid": os.path.join(base, "GriditemTypes(障碍物代码).txt"),
        "codes": os.path.join(base, "代码收录v4.1.txt"),
        "timesair": os.path.join(base, "Timesair Disorderly Flow V2.7.txt"),
    }
    data: dict = {
        "source": "社区代码库 (障碍物代码 / 代码收录v4.1 / Timesair Disorderly Flow V2.7)",
        "gridItems": [],
        "sections": {},
        "levelKeys": [],
    }
    if os.path.exists(files["grid"]):
        data["gridItems"] = parse_grid_items(files["grid"])
    if os.path.exists(files["codes"]):
        data["sections"] = parse_sections(files["codes"])
    if os.path.exists(files["timesair"]):
        data["levelKeys"] = parse_level_keys(files["timesair"])

    json.dump(data, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1, sort_keys=True)
    print(f"wrote {os.path.relpath(OUT, ROOT)}")
    print(f"  grid items : {len(data['gridItems'])}")
    print(f"  sections   : {len(data['sections'])} -> " + ", ".join(list(data["sections"])[:10]))
    print(f"  level keys : {len(data['levelKeys'])}")


if __name__ == "__main__":
    main()
