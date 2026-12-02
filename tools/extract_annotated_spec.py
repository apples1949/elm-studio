#!/usr/bin/env python3
"""Extract the annotated spec: Chinese names for RTID modules and JSON keys.

`pvz代码（已完整）.txt` is an annotated JSON tutorial: every line has the JSON
fragment followed by a Chinese explanation, e.g.

    "LevelNumber": 1, 关卡编号
    "RTID(Gravestones@CurrentLevel)", 墓碑障碍物

This script harvests those pairs so the editor can show Chinese names for
module registrations and auto-generated parameter fields.

Output: `web/src/data/annotatedSpec.json`
    {
      "moduleNames": { "RTID(SeedBank@CurrentLevel)": "植物卡片…", "SeedBank": "…" },
      "fieldDocs":   { "LevelNumber": "关卡编号", … },
      "sections":    [ "冰风设置格式", … ]
    }
"""
from __future__ import annotations

import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "web", "src", "data", "annotatedSpec.json")
DEFAULTS = os.path.join(os.path.expanduser("~"), "Downloads")

CJK = re.compile(r"[\u4e00-\u9fff]")
# "RTID(Alias@Group)", 说明  /  "RTID(...)"说明
RTID_LINE = re.compile(r'"RTID\(\s*([^@()]+?)\s*@\s*([^()]+?)\s*\)"\s*[,，]?\s*(?P<desc>[^\n]{0,80})')
# "Key": value, 说明   (value may be a number/string/array/object start)
KEY_LINE = re.compile(r'^\s*"(?P<key>[A-Za-z_][A-Za-z0-9_]*)"\s*:\s*(?P<value>[^,，\n]{0,60})[,，]?\s*(?P<desc>[\u4e00-\u9fff][^\n]{0,60})')
# Section-ish lines: 冰风设置格式 / 墓碑设置格式（…）
SECTION_LINE = re.compile(r"^\s*(?P<title>[\u4e00-\u9fff][^\n]{0,30}?(设置格式|设置用法|用法|格式))\s*$")


def read_text(path: str) -> str:
    raw = open(path, "rb").read()
    for encoding in ("utf-8-sig", "utf-8", "gb18030"):
        try:
            return raw.decode(encoding)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", errors="replace")


def clean_desc(text: str) -> str:
    desc = text.strip()
    desc = desc.strip(" ,，。;；:：")
    # Drop trailing English notes such as "(unknown)" mixed into the Chinese.
    desc = re.sub(r"\s+", " ", desc)
    return desc[:60]


def main() -> None:
    base = sys.argv[1] if len(sys.argv) > 1 else DEFAULTS
    src = os.path.join(base, "pvz代码（已完整）.txt")
    if not os.path.exists(src):
        sys.exit(f"annotated spec not found: {src}")
    text = read_text(src)

    module_names: dict[str, str] = {}
    field_docs: dict[str, str] = {}
    sections: list[str] = []

    for line in text.splitlines():
        stripped = line.strip()
        if not stripped:
            continue

        section = SECTION_LINE.match(stripped)
        if section:
            title = section.group("title").strip()
            if title not in sections:
                sections.append(title)

        for match in RTID_LINE.finditer(stripped):
            alias, group, desc = match.group(1), match.group(2), clean_desc(match.group("desc"))
            if not desc or not CJK.search(desc):
                continue
            module_names.setdefault(f"RTID({alias}@{group})", desc)
            # Also allow lookup by alias alone (used for generated registrations).
            module_names.setdefault(alias, desc)

        key_match = KEY_LINE.match(stripped)
        if key_match:
            key, desc = key_match.group("key"), clean_desc(key_match.group("desc"))
            junk = {"必填项", "未知", "块", "必填", "未知的", "无", "可不填"}
            low_quality = ("未知" in desc) or ("必填" in desc)
            if desc and CJK.search(desc) and len(key) <= 40 and desc not in junk and len(desc) >= 2 and not low_quality:
                # Prefer the most descriptive variant we have seen.
                if len(desc) > len(field_docs.get(key, "")):
                    field_docs[key] = desc

    data = {
        "source": os.path.basename(src),
        "moduleNames": dict(sorted(module_names.items())),
        "fieldDocs": dict(sorted(field_docs.items())),
        "sections": sections,
    }
    json.dump(data, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1, sort_keys=True)
    print(f"wrote {os.path.relpath(OUT, ROOT)}")
    print(f"  module names : {len(module_names)}")
    print(f"  field docs   : {len(field_docs)}")
    print(f"  sections     : {len(sections)}")
    for sample in list(field_docs.items())[:8]:
        print("   ", sample)


if __name__ == "__main__":
    main()
