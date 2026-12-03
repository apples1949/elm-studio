#!/usr/bin/env python3
"""Analyze a PvZ2 game data dump: LEVELS/*.json key & module coverage.

Reports which LevelDefinition keys, object classes, module registrations and
wave-action classes appear in real levels, and which ones this editor does not
model yet.  Also lists a few representative values per key.

Usage:
    python tools/analyze_levels.py "C:/path/to/game-dump" [report.md]
"""
from __future__ import annotations

import collections
import json
import os
import re
import sys

DEFAULTS = os.path.join(os.path.expanduser("~"), "Downloads")


def load_level(path: str) -> dict | None:
    try:
        with open(path, encoding="utf-8") as fh:
            return json.load(fh)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None


def main() -> None:
    base = sys.argv[1] if len(sys.argv) > 1 else os.path.join(DEFAULTS, "2 (1)")
    out_path = sys.argv[2] if len(sys.argv) > 2 else None
    levels_dir = os.path.join(base, "LEVELS")
    if not os.path.isdir(levels_dir):
        # allow pointing directly at the unpacked LEVELS folder
        levels_dir = base

    files: list[str] = []
    for root, _dirs, names in os.walk(levels_dir):
        for name in names:
            if name.lower().endswith(".json"):
                files.append(os.path.join(root, name))

    key_counter: collections.Counter[str] = collections.Counter()
    key_samples: dict[str, list[str]] = {}
    class_counter: collections.Counter[str] = collections.Counter()
    class_samples: dict[str, list[dict]] = {}
    module_counter: collections.Counter[str] = collections.Counter()
    wave_classes: collections.Counter[str] = collections.Counter()
    stages: collections.Counter[str] = collections.Counter()
    totals = {"levels": 0, "objects": 0, "waves": 0}

    for path in files:
        data = load_level(path)
        if not isinstance(data, dict):
            continue
        objects = data.get("objects")
        if not isinstance(objects, list):
            continue
        totals["levels"] += 1
        rel = os.path.relpath(path, levels_dir).replace("\\", "/")
        for obj in objects:
            if not isinstance(obj, dict):
                continue
            totals["objects"] += 1
            cls = str(obj.get("objclass") or "")
            if cls:
                class_counter[cls] += 1
                class_samples.setdefault(cls, [])
                if len(class_samples[cls]) < 2:
                    class_samples[cls].append(
                        {
                            "level": rel,
                            "aliases": obj.get("aliases"),
                            "keys": list((obj.get("objdata") or {}).keys())[:12],
                        }
                    )
            if cls == "LevelDefinition":
                data_obj = obj.get("objdata") or {}
                for key in data_obj:
                    key_counter[key] += 1
                    if key not in key_samples:
                        key_samples[key] = []
                    value = data_obj[key]
                    if len(key_samples[key]) < 3:
                        key_samples[key].append(json.dumps(value, ensure_ascii=False)[:120])
                for module in data_obj.get("Modules") or []:
                    if isinstance(module, str):
                        module_counter[module] += 1
                stage = data_obj.get("StageModule")
                if isinstance(stage, str):
                    stages[stage] += 1
            if cls == "WaveManagerProperties":
                waves = (obj.get("objdata") or {}).get("Waves")
                if isinstance(waves, list):
                    totals["waves"] += len(waves)
                    for wave in waves:
                        for action in wave if isinstance(wave, list) else []:
                            if isinstance(action, str):
                                match = re.match(r"RTID\((.+?)@(.+?)\)", action)
                                if match:
                                    wave_classes[match.group(1)] += 1

    lines: list[str] = []
    add = lines.append
    add("# PvZ2 关卡数据覆盖分析")
    add("")
    add(f"- 关卡文件：{totals['levels']}")
    add(f"- 关卡对象：{totals['objects']}")
    add(f"- 波次条目：{totals['waves']}")
    add(f"- 不同 objclass：{len(class_counter)}")
    add("")
    add("## LevelDefinition 键（按出现次数）")
    add("")
    add("| 键 | 次数 | 示例值 |")
    add("| --- | ---: | --- |")
    for key, count in key_counter.most_common():
        sample = (key_samples.get(key) or [""])[0].replace("|", "\\|")
        add(f"| `{key}` | {count} | {sample} |")
    add("")
    add("## 模块注册（Modules，按出现次数）")
    add("")
    add("| RTID | 次数 |")
    add("| --- | ---: |")
    for module, count in module_counter.most_common(80):
        add(f"| `{module}` | {count} |")
    add("")
    add("## 舞台（StageModule）")
    add("")
    for stage, count in stages.most_common(40):
        add(f"- `{stage}` × {count}")
    add("")
    add("## objclass（按出现次数）")
    add("")
    add("| objclass | 次数 | 示例 level | 示例 keys |")
    add("| --- | ---: | --- | --- |")
    for cls, count in class_counter.most_common():
        sample = (class_samples.get(cls) or [{}])[0]
        keys = ", ".join(sample.get("keys") or [])
        add(f"| `{cls}` | {count} | {sample.get('level', '')} | {keys} |")
    add("")
    add("## 波次动作 alias（按出现次数）")
    add("")
    for alias, count in wave_classes.most_common(60):
        add(f"- `{alias}` × {count}")

    report = "\n".join(lines)
    if out_path:
        with open(out_path, "w", encoding="utf-8") as fh:
            fh.write(report)
        print(f"wrote {out_path}")
    else:
        print(report)
    print(f"\nlevels={totals['levels']} objects={totals['objects']} classes={len(class_counter)}")


if __name__ == "__main__":
    main()
