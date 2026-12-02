#!/usr/bin/env python3
"""Build the module library from the community code references.

Turns the plain-text code collections into a structured catalogue that the
editor renders as *typed settings* (one form per module) instead of raw JSON.

Inputs (defaults = ~/Downloads):
  * `pvz2代码大全.json` — `关卡模式:` / `关卡设置:` blocks (main source)

Wave events are authored in TypeScript (`web/src/core/waveEvents.ts`) because
their reference uses placeholder text inside JSON; obstacles/conditions come
from `tools/extract_code_libraries.py`.

Output: `web/src/data/modules.json`
"""
from __future__ import annotations

import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "web", "src", "data", "modules.json")
DEFAULTS = os.path.join(os.path.expanduser("~"), "Downloads")

CJK = re.compile(r"[\u4e00-\u9fff]")
RTID_RE = re.compile(r"RTID\(\s*([^@()]+?)\s*@\s*([^()]+?)\s*\)")
HEADING = re.compile(r"^\s*(关卡模式|关卡设置)\s*[:：]\s*(.*)$")

# Friendly Chinese labels for the most common objdata keys.
KEY_LABELS = {
    "ColumnStart": "起始列",
    "ColumnEnd": "结束列",
    "Row": "行",
    "GroupSize": "每组数量",
    "TimeBetweenGroups": "组间间隔(秒)",
    "AdditionalPlantfood": "额外能量豆",
    "AdditionalSun": "额外阳光",
    "ZombieCount": "僵尸数量",
    "ZombieName": "僵尸代号",
    "SwashbucklerCount": "飞索僵尸数",
    "SpiderCount": "小鬼数量",
    "SpiderZombieName": "小鬼代号",
    "ZombieFallTime": "降落时间",
    "TimeBeforeFullSpawn": "完全出现前时间",
    "WaveStartMessage": "波次提示语",
    "ZombieSpawnWaitTime": "僵尸出现等待",
    "GravestonePool": "障碍物池",
    "ExtraGridItems": "额外障碍物",
    "SpawnPositionsPool": "生成位置",
    "RandomPlacement": "随机放置",
    "DisplacePlants": "挤飞植物",
    "GridClassesToDestroy": "摧毁的障碍物类",
    "SpawnEffectAnimID": "出现动画",
    "SpawnSoundID": "出现音效",
    "Type": "类型",
    "Group": "组",
    "Location": "位置",
    "PropagationDelay": "传导延迟",
    "PlankRows": "甲板行",
    "RailcartType": "矿车类型",
    "Railcarts": "矿车",
    "Rails": "轨道",
    "ZombieWinPositionX": "僵尸获胜位置X",
    "Speedy": "加速",
    "Overrides": "掉落覆盖",
    "ZombieType": "僵尸类型",
    "LootOverride": "掉落覆盖",
    "InitialPotionCount": "初始药水数",
    "MaxPotionCount": "药水上限",
    "PotionSpawnTimer": "药水生成间隔",
    "PotionTypes": "药水类型",
    "DinoRow": "恐龙行",
    "DinoType": "恐龙类型",
    "DinoWaveDuration": "持续波数",
    "HoldoutSeconds": "持续秒数",
    "MaximumSun": "阳光上限",
    "TargetSun": "目标阳光",
    "TargetScore": "目标分数",
    "MaximumPlants": "植物上限",
    "MaximumPlantsLost": "植物损失上限",
    "NumZombiesToKill": "击杀数量",
    "ZombiesToKill": "击杀数量",
    "Time": "时间",
    "MustProtectCount": "保护数量",
    "Plants": "植物",
    "TargetDistance": "目标距离",
    "Description": "描述",
    "DescriptiveName": "显示名",
    "ChallengeDescription": "挑战描述",
    "GridItemType": "障碍物类型",
    "GridItemsToDestroy": "摧毁数量",
    "StartingPlantfood": "初始能量豆",
    "StartingSun": "初始阳光",
    "PlantBonusMultiplier": "植物加成倍率",
    "ScoringRulesType": "计分规则",
    "DifficultyRulesType": "难度规则",
    "SunAmountToDrop": "掉落阳光",
    "PortalColumn": "传送门列",
    "PortalRow": "传送门行",
    "PortalType": "传送门类型",
    "Winds": "风",
    "Direction": "方向",
    "TidalChange": "潮汐变化",
    "ChangeAmount": "变化量",
    "ChangeType": "变化类型",
    "CondtionToInflict": "施加条件",
    "NumZombieConditionsToApply": "施加次数",
    "IncludeBurnedToAsh": "包含烧成灰",
    "IncludeElectrified": "包含电击",
    "Zombies": "僵尸",
}


def read_text(path: str) -> str:
    raw = open(path, "rb").read()
    for encoding in ("utf-8-sig", "utf-8", "gb18030"):
        try:
            return raw.decode(encoding)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", errors="replace")


def strip_annotations(text: str) -> str:
    out: list[str] = []
    i = 0
    in_string = False
    escape = False
    while i < len(text):
        ch = text[i]
        if in_string:
            out.append(ch)
            if escape:
                escape = False
            elif ch == "\\":
                escape = True
            elif ch == '"':
                in_string = False
            i += 1
            continue
        if ch == '"':
            in_string = True
            out.append(ch)
            i += 1
            continue
        if ch == "#":
            while i < len(text) and text[i] != "\n":
                i += 1
            continue
        if ch == "/" and i + 1 < len(text) and text[i + 1] == "/":
            while i < len(text) and text[i] != "\n":
                i += 1
            continue
        out.append(ch)
        i += 1
    cleaned = "".join(out).replace("ture", "true").replace("flase", "false")
    cleaned = re.sub(r":(\s*)([,}\]])", r": null\1\2", cleaned)
    cleaned = re.sub(r",(\s*[}\]])", r"\1", cleaned)
    return cleaned


def balanced_json(text: str, start: int) -> tuple[str, int] | None:
    depth = 0
    in_string = False
    escape = False
    for i in range(start, len(text)):
        ch = text[i]
        if in_string:
            if escape:
                escape = False
            elif ch == "\\":
                escape = True
            elif ch == '"':
                in_string = False
            continue
        if ch == '"':
            in_string = True
        elif ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                return text[start : i + 1], i + 1
    return None


def first_object_after(lines: list[str], start: int) -> dict | None:
    for index in range(start, min(start + 8, len(lines))):
        brace = lines[index].find("{")
        if brace < 0:
            continue
        blob, _ = balanced_json("\n".join(lines[index : index + 120]), brace) or (None, 0)
        if not blob:
            return None
        try:
            value = json.loads(strip_annotations(blob))
        except json.JSONDecodeError:
            return None
        return value if isinstance(value, dict) and "objclass" in value else None
    return None


def first_rtids_after(lines: list[str], start: int) -> list[str]:
    for index in range(start, min(start + 6, len(lines))):
        rtids = RTID_RE.findall(lines[index])
        if rtids:
            return [f"{alias}@{group}" for alias, group in rtids]
    return []


def field_label(key: str) -> str:
    return KEY_LABELS.get(key, key)


def field_type(value) -> str:
    if isinstance(value, bool):
        return "boolean"
    if isinstance(value, (int, float)):
        return "number"
    if isinstance(value, list):
        return "array"
    if isinstance(value, dict):
        return "object"
    return "string"


def build_fields(objdata: dict) -> list[dict]:
    fields: list[dict] = []
    for key, value in objdata.items():
        field = {
            "key": key,
            "label": field_label(key),
            "type": field_type(value),
            "default": value,
        }
        if isinstance(value, list) and value and isinstance(value[0], dict):
            field["itemKeys"] = sorted({k for item in value[:3] for k in item})
        fields.append(field)
    return fields


GROUP_RULES = [
    ("挑战与目标", ("Challenge", "StarChallenge")),
    ("波次事件", ("WaveAction", "SpawnerProps", "SpawnZombiesFrom")),
    ("棋盘与地面", ("PowerTile", "PiratePlank", "Railcart", "Tide", "Trap", "GridItem")),
    ("卡槽与植物", ("SeedBank", "Conveyor", "Plant", "SunDropper", "Mower")),
    ("波次与升级", ("WaveManager", "Escalation", "Difficulty", "Scoring")),
    ("僵尸与药水", ("Zombie", "Potion", "Mech")),
    ("关卡与舞台", ("Level", "Stage", "Music", "Loot", "Present", "Minigame")),
]


def group_of(objclass: str) -> str:
    for name, needles in GROUP_RULES:
        if any(needle in objclass for needle in needles):
            return name
    return "其他"


def parse_codex(path: str) -> list[dict]:
    text = read_text(path)
    lines = text.splitlines()
    entries: list[dict] = []

    for index, line in enumerate(lines):
        heading = HEADING.match(line)
        if not heading:
            continue
        kind, title = heading.group(1), heading.group(2).strip()
        if not title:
            # The human name can sit on the next non-empty line.
            for probe in range(index + 1, min(index + 4, len(lines))):
                candidate = lines[probe].strip()
                if candidate and CJK.search(candidate) and len(candidate) <= 24:
                    title = candidate
                    break

        if kind == "关卡模式":
            aliases = first_rtids_after(lines, index + 1)
            if not aliases or not title:
                continue
            entries.append(
                {
                    "kind": "mode",
                    "nameZh": title,
                    "aliases": aliases,
                    "arrays": [],
                }
            )
        else:
            obj = first_object_after(lines, index + 1)
            if not obj or not title:
                continue
            entries.append(
                {
                    "kind": "setting",
                    "nameZh": title,
                    "objclass": str(obj.get("objclass", "")),
                    "aliases": obj.get("aliases", []) if isinstance(obj.get("aliases"), list) else [],
                    "objdata": obj.get("objdata", {}) if isinstance(obj.get("objdata"), dict) else {},
                }
            )
    return entries


def main() -> None:
    base = sys.argv[1] if len(sys.argv) > 1 else DEFAULTS
    codex = os.path.join(base, "pvz2代码大全.json")
    if not os.path.exists(codex):
        sys.exit(f"codex not found: {codex}")

    raw = parse_codex(codex)
    seen: set[str] = set()
    modules: list[dict] = []
    for entry in raw:
        objclass = entry.get("objclass", "")
        key = f"{entry['kind']}|{entry['nameZh']}|{objclass}|{json.dumps(entry.get('aliases', []), sort_keys=True)}"
        if key in seen:
            continue
        seen.add(key)
        modules.append(
            {
                "id": f"m{len(modules):03d}",
                **entry,
                "group": "关卡模式" if entry["kind"] == "mode" else group_of(objclass),
                "fields": build_fields(entry.get("objdata") or {}),
            }
        )

    json.dump(
        {"source": "社区代码库 pvz2代码大全（关卡模式 / 关卡设置）", "modules": modules},
        open(OUT, "w", encoding="utf-8"),
        ensure_ascii=False,
        indent=1,
        sort_keys=True,
    )
    modes = sum(1 for m in modules if m["kind"] == "mode")
    settings = len(modules) - modes
    groups: dict[str, int] = {}
    for module in modules:
        groups[module["group"]] = groups.get(module["group"], 0) + 1
    print(f"wrote {os.path.relpath(OUT, ROOT)}")
    print(f"  modules: {len(modules)} (mode {modes} / setting {settings})")
    print("  groups : " + ", ".join(f"{k}={v}" for k, v in sorted(groups.items())))


if __name__ == "__main__":
    main()
