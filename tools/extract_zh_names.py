#!/usr/bin/env python3
"""Build the Chinese display-name table for the codex UI (web/src/data/zh.json).

Sources
-------
1. ``pvz2代码大全.json`` (community code compendium, UTF-8 plain text despite the
   ``.json`` extension) -- PRIMARY source.  Rows look like::

       向日葵                      (09)sunflower
       回旋花(回旋镖射手)                     (0A)bloomerang
       木乃伊普通僵尸                  (05)(05)mummy
       骆驼牌僵尸(2部分)         (0D)(0D)camel_segment
       (3部分)                      (0D)(0D)camel_onehump      <- name on previous line
       闪电薄荷filamint                                          <- name glued to code
       火鸡投手 chicken_pult 42                                  <- name/code/number table
       ra太阳神僵尸                                              <- code glued to name

   Sections are Chinese headings ending with ``：`` (``古埃及(神秘埃及)：``,
   ``植物：``, ``薄荷：`` ...).  See docs/zh-names.md for the full rule list.

2. ``上册2024.2.pdf`` / ``大百科6 下册 202506.pdf`` -- scanned page images wrapped in
   PDFs.  They DO carry a thin extractable text layer (pypdf reads ~0.2M chars,
   mostly almanac labels), but the pipeline deliberately does not parse them:
   they were only used for spot checks of the curated ``FALLBACK_ZH`` names
   (Ancient Rome / ZCorp / carnival rows below were verified against them).
   See docs/zh-names.md.

3. ``FALLBACK_ZH`` (bottom of this file) -- a clearly-marked, hand-curated table
   for codenames the compendium genuinely lacks (Ancient Rome / ZCorp / carnival
   / lunar / sportzball zombie families, newer plants, ...).  These go into the
   separate ``fallbacks`` map of zh.json and are never merged into the main maps.

Output: ``web/src/data/zh.json`` with the stable key set
``{source, zombies, plants, sections, stages, mowers, loot, features,
rewardParams, codexWorlds, fallbacks}``.

Usage::

    set PYTHONUTF8=1
    python tools/extract_zh_names.py "C:/Users/<you>/Downloads/pvz2代码大全.json"
"""
from __future__ import annotations

import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "web", "src", "data", "zh.json")
REF = os.path.join(ROOT, "web", "src", "data", "reference.json")

# --------------------------------------------------------------------------- #
# line grammar
# --------------------------------------------------------------------------- #
CJK = re.compile(r"[\u4e00-\u9fff]")
# A codename is the last token on the line (`mummy`, `camel_onehump`, `filamint`).
CODE_AT_END = re.compile(r"(?<![A-Za-z0-9_])(?P<code>[a-z][a-z0-9_]{1,})[ \t]*$")
# `(0D)`, `(05)`, `()` byte markers that precede the codename.
HEX_MARKER = re.compile(r"\(\s*[0-9A-Fa-f]{0,2}\s*\)[ \t]*$")
# Number-suffixed rows of the secondary name table (`火鸡投手 turkeypult 42`).
NUMBER_TAIL = re.compile(r"[ \t]+\d+[ \t]*$")
PAREN_GROUP = re.compile(r"[（(][^）)]*[)）]")
# `(3部分)` / `(2块)` / `(1冰块)` / `(带铁块)` -- a note, not an alias.
PART_NOTE_KEYS = ("部分", "块", "阶段", "形态")
# Recurring typos in the compendium that would show up verbatim in the codex UI.
TYPO_FIX = {"铁通": "铁桶"}
# Secondary table rows written as `code中文名` (`ra太阳神僵尸`).
CODE_AT_START = re.compile(
    r"^\s*\"?(?P<code>[a-z][a-z0-9_]{1,})\"?[ \t]*(?P<rest>[\u4e00-\u9fff].*)$"
)
HEADING = re.compile(r"^(?P<name>[^\"'：:]{2,40}?)[：:]\s*$")
# How-to chapters of the compendium that must not be reported as codex worlds.
EXCLUDE_HEADINGS = {"修改", "金手指代码", "无尽关卡直通", "追秒发射椰子炮", "修改关卡号"}


def strip_markers(text: str) -> str:
    """Strip trailing ``(0D)`` byte markers and stray separators from a row head."""
    while True:
        t = text.rstrip()
        m = HEX_MARKER.search(t)
        if m:
            text = t[: m.start()]
            continue
        t2 = t.rstrip(" \t,，、;；")
        if t2 != t:
            text = t2
            continue
        return t


def split_entry(line: str):
    """Return ``(code, head)`` if the line ends with a codename token, else None."""
    s = line.strip()
    m = CODE_AT_END.search(s)
    if not m:
        return None
    return m.group("code"), strip_markers(s[: m.start("code")])


def clean_name(head: str) -> tuple[str, str | None]:
    """Return ``(name, part_note)`` for the text that precedes a codename.

    * alias groups in parentheses are dropped (``回旋花(回旋镖射手)`` -> 回旋花)
    * a pure part/segment note is returned separately (``(3部分)``)
    * circled-number/``※`` noise is dropped
    * a leading latin word is dropped (``battlez僵尸鸡`` -> 僵尸鸡)
    * dot-separated single characters are joined (``阿.开.木.木.`` -> 阿开木木)
    """
    note = None
    for group in PAREN_GROUP.findall(head):
        inner = group[1:-1].strip()
        if inner and any(inner.endswith(k) for k in PART_NOTE_KEYS):
            note = inner
    name = PAREN_GROUP.sub("", head)
    name = re.sub(r"[①②③④⑤⑥⑦⑧⑨⑩※]", "", name)
    name = re.sub(r"\s+", "", name)
    name = re.sub(r"(?<=[\u4e00-\u9fff])[.·](?=[\u4e00-\u9fff])", "", name)
    name = name.strip(" .·-,，、")
    if CJK.search(name):
        had_latin_word = bool(re.search(r"[A-Za-z]{2,}", name))
        name = re.sub(r"[A-Za-z]{2,}", "", name)
        if had_latin_word:
            name = re.sub(r"^[A-Za-z][ \t]*", "", name)
        name = name.strip()
    for wrong, right in TYPO_FIX.items():
        name = name.replace(wrong, right)
    return name, note


def heading_name(line: str) -> str | None:
    """Return the Chinese section title of a heading row, if the row is one."""
    if '"' in line or "'" in line:
        return None
    m = HEADING.match(line.strip())
    if not m:
        return None
    title = re.split(r"[（(]", m.group("name"))[0].strip()
    title = re.sub(r"^\d+[.、]\s*", "", title)
    if not title or not CJK.search(title) or len(title) > 12:
        return None
    return title


def harvest(lines, zombie_codes, plant_codes):
    """Three-pass parse of the compendium. Returns zombies, plants, world titles."""
    zombies: dict[str, str] = {}
    plants: dict[str, str] = {}

    prev_name: str | None = None
    prev_is_row = False

    def assign(code: str, name: str) -> bool:
        if not name or not CJK.search(name):
            return False
        target = zombies if code in zombie_codes else plants if code in plant_codes else None
        if target is None:
            return False
        target.setdefault(code, name)
        return True

    # ---- pass 1: conventional rows (`name (XX)(XX)code`) -------------------- #
    for raw in lines:
        s = raw.strip()
        if not s:
            prev_is_row = False
            continue
        entry = split_entry(s)
        if entry is None:
            trimmed = NUMBER_TAIL.sub("", s)
            if trimmed != s:
                entry = split_entry(trimmed)
        if entry is not None:
            code, head = entry
            if code in zombie_codes or code in plant_codes:
                name, note = clean_name(head)
                if name and note:
                    name = f"{name}（{note}）"
                elif not name and note and prev_is_row and prev_name:
                    # `(3部分) ... camel_onehump`: the subject sits on the line above.
                    name = f"{prev_name}（{note}）"
                elif not name and prev_is_row and prev_name:
                    name = prev_name
                if assign(code, name):
                    prev_name = re.sub(r"（[^）]*）$", "", name)
                    prev_is_row = True
                    continue
            prev_is_row = False
            continue
        prev_is_row = False

    # Keep only headings that actually introduce a code table (a world/event/
    # category chapter); this drops the how-to chapters of the compendium.
    def is_row(text: str) -> bool:
        t = text.strip()
        if not t:
            return False
        if split_entry(t) or split_entry(NUMBER_TAIL.sub("", t)):
            return True
        m = CODE_AT_START.match(t)
        return bool(m and re.match(r"[a-z][a-z0-9_]{2,}", m.group("code")))

    kept: list[str] = []
    for idx, raw in enumerate(lines):
        title = heading_name(raw.strip()) if "：" in raw or ":" in raw else None
        if not title or title in EXCLUDE_HEADINGS:
            continue
        window = [w for w in (x.strip() for x in lines[idx + 1: idx + 14]) if w]
        if sum(1 for w in window if is_row(w)) >= 2 and title not in kept:
            kept.append(title)

    # ---- pass 2: reversed rows (`ra太阳神僵尸`) for anything still missing --- #
    for raw in lines:
        m = CODE_AT_START.match(raw)
        if not m:
            continue
        code = m.group("code")
        if code in zombies or code in plants:
            continue
        if code not in zombie_codes and code not in plant_codes:
            continue
        lead = re.match(r"[\u4e00-\u9fff0-9]+", m.group("rest"))
        if not lead:
            continue
        assign(code, re.sub(r"（[^）]*）", "", lead.group(0)))

    return zombies, plants, kept


# --------------------------------------------------------------------------- #
# hand-maintained label maps (worlds / stages / generators / rewards)
# --------------------------------------------------------------------------- #
SECTION_ZH = {
    "Ancient Egypt": "神秘埃及",
    "Pirate Seas": "海盗港湾",
    "Wild West": "狂野西部",
    "Frostbite Caves": "冰霜洞穴",
    "Lost City": "失落之城",
    "Far Future": "遥远未来",
    "Dark Ages": "黑暗时代",
    "Neon Mixtape Tour": "霓虹混音游",
    "Jurassic Marsh": "侏罗纪沼泽",
    "Big Wave Beach": "巨浪沙滩",
    "Modern Day": "现代年华",
    "Ancient Rome": "古罗马",
    "ZCorp": "Z公司",
    "Special Zombies": "特殊僵尸",
    "Zomboids": "僵尸豆荚",
    "Luck 'O the Zombie": "幸运僵尸节",
    "The Springening": "复活节",
    "Valenbrainz": "情人节",
    "Summer Nights": "仲夏夜",
    "Birthdayz": "生日派对",
    "Lawn of Doom": "草坪与厄运",
    "Food Fight": "食物大战",
    "Big Brainz": "大脑事件",
    "Feastivus": "感恩节",
    "Lunar Zoo Year": "农历新年",
    "Backyard Big Top": "后院马戏团",
    "Big Beach Brawl": "沙滩乱斗",
    "Lawnbowl": "草坪碗",
    "Beghouled Zombies": "宝石迷阵僵尸",
    "Misc": "其他",
    "Generals": "将军",
    "PvZH Event": "英雄事件",
}

STAGE_ZH = {
    "TutorialStage": "教程关",
    "FrontLawnStage": "前院",
    "FrontLawnNightsStage": "前院夜色",
    "EventLawnStage": "节日前院",
    "EgyptStage": "神秘埃及",
    "EgyptNightStage": "神秘埃及（夜晚）",
    "PirateStage": "海盗港湾",
    "PirateNightStage": "海盗港湾（夜晚）",
    "WestStage": "狂野西部",
    "WestNightStage": "狂野西部（夜晚）",
    "IceageStage": "冰霜洞穴",
    "IceageNightStage": "冰霜洞穴（夜晚）",
    "LostCityStage": "失落之城",
    "LostCityNightStage": "失落之城（夜晚）",
    "LostCityNightsStage": "失落之城夜色",
    "LostCityNightsVeteranStage": "失落之城夜色（精英）",
    "LostCityVolcanoStage": "失落之城火山",
    "FutureStage": "遥远未来",
    "FutureNightStage": "遥远未来（夜晚）",
    "DarkStage": "黑暗时代",
    "DarkDayStage": "黑暗时代（白天）",
    "EightiesStage": "霓虹混音游",
    "DinoStage": "侏罗纪沼泽",
    "DinoNightStage": "侏罗纪沼泽（夜晚）",
    "BeachStage": "巨浪沙滩",
    "BeachNightStage": "巨浪沙滩（夜晚）",
    "ModernStage": "现代年华",
    "ModernNightStage": "现代年华（夜晚）",
    "ModernTempStage": "现代年华（活动）",
    "JoustStage": "骑士比武",
    "RiftStage": "时空裂缝",
    "RiftStageZcorp": "时空裂缝（Z公司）",
    "HeroesStage": "英雄关卡",
    "HeroesCrossoverStage": "英雄联动关卡",
    "FoodfightStage": "食物大战",
    "FeastivusStage": "感恩节",
    "FeastivusNightStage": "感恩节（夜晚）",
    "SpringStage": "复活节",
    "BirthdayStage": "生日派对",
    "ValentinesStage": "情人节",
    "HarvestStage": "收获节",
    "SummerNightsStage": "仲夏夜",
    "SummerDayStage": "盛夏白昼",
    "SummerDayzStage": "盛夏白昼（活动）",
    "MashupJamStage": "混搭舞台",
    "StPaddysStage": "圣帕特里克节",
    "HalloweenStage": "万圣节",
    "CarnivalStage": "狂欢节",
    "LunarStage": "农历新年",
    "LunarDayStage": "农历新年（白天）",
    "RomanStage": "古罗马",
    "ChildrenStage": "儿童节",
    "SteamStage": "蒸汽时代",
    "XmasNightStage": "圣诞节（夜晚）",
}

MOWER_ZH = {
    "ModernMowers": "现代小推车",
    "FrontLawnMowers": "前院小推车",
    "EgyptMowers": "埃及小推车",
    "PirateMowers": "海盗小推车",
    "WestMowers": "西部小推车",
    "IceageMowers": "冰霜小推车",
    "LostCityMowers": "失落之城小推车",
    "FutureMowers": "未来小推车",
    "DarkMowers": "黑暗小推车",
    "EightiesMowers": "霓虹小推车",
    "EightiesZombossMowers": "霓虹僵王小推车",
    "DinoMowers": "侏罗纪小推车",
    "BeachMowers": "沙滩小推车",
    "CarnivalMowers": "狂欢节小推车",
}

LOOT_ZH = {
    "DefaultLoot": "默认掉落",
    "NoLoot": "无掉落",
    "DangerRoomLoot": "危险室掉落",
    "WhackLoot": "敲击掉落",
    "normal": "普通",
    "shiny": "闪光",
}

FEATURE_ZH = {
    "feature_shovel": "铲子",
    "feature_coins": "金币",
    "feature_worldmap": "世界地图",
    "feature_plantfood": "能量豆",
    "feature_plantfood_purchase": "购买能量豆",
    "feature_worldkeys": "世界钥匙",
    "feature_powerup_wizardfinger": "魔法手指",
    "feature_powerup_flick_zombie": "弹飞僵尸",
    "feature_powerup_pinch": "捏僵尸",
    "feature_powerup_snowball": "雪球",
    "feature_powerup_flamethrower": "火焰喷射器",
    "feature_powerup_vasebreaker_move": "移瓶器",
    "feature_powerup_vasebreaker_butter": "黄油",
    "feature_powerup_vasebreaker_reveal": "透视",
    "feature_powerup_beghouled_shuffle": "宝石迷阵洗牌",
    "feature_powerup_beghouled_shovel": "宝石迷阵铲子",
    "feature_powerup_beghouled_wizardfinger": "宝石迷阵魔法手指",
    "feature_quest_pinata_hunt_slot_1": "彩陶狩猎槽位 1",
    "feature_quest_pinata_hunt_slot_2": "彩陶狩猎槽位 2",
    "feature_collectable_bacon": "培根",
    "calendar_unlock": "日历解锁",
    "manual_mowers_1": "手动小推车",
}

# Short world keys used inside reward-parameter names (`pinata_egypt`, ...).
WORLD_KEY_ZH = {
    "egypt": "埃及",
    "pirate": "海盗",
    "cowboy": "西部",
    "iceage": "冰霜洞穴",
    "lostcity": "失落之城",
    "future": "遥远未来",
    "dark": "黑暗时代",
    "eighties": "霓虹混音游",
    "dino": "侏罗纪沼泽",
    "beach": "巨浪沙滩",
    "modern": "现代年华",
}

REWARD_PARAM_ZH = {
    "Collectables": "收集品",
    "sun": "阳光",
    "sun_small": "小阳光",
    "sun_medium": "中阳光",
    "sun_large": "大阳光",
    "sun_bomb": "阳光炸弹",
    "plantfood": "能量豆",
    "coin_silver": "银币",
    "coin_gold": "金币",
    "coin_gold_fake": "假金币",
    "moneybag": "钱袋",
    "big_moneybag": "大钱袋",
    "coin_treasure_chest": "宝箱金币",
    "gem_diamond": "钻石",
    "sprout": "幼苗",
    "endlevelreward": "通关奖励",
    "pinata": "彩陶",
    "taco": "玉米卷",
    "mapgadget": "地图道具",
    "seed_packet": "种子包",
    "vasebreaker_packet": "砸罐子种子包",
    "seed_packet_xp": "种子包经验",
    "present": "礼物",
    "giftbox": "礼盒",
    "present_shiny": "闪光礼物",
    "powerupgadget": "金手指道具",
    "powerupvasebreakerreveal": "透视指",
    "powerupvasebreakerbutter": "黄油指",
    "powerupvasebreakermove": "移罐指",
    "powerupwizardfinger": "电击指",
    "powerupflickzombie": "浮空指",
    "poweruppinchzombie": "捏僵尸指",
    "powerupsnowball": "雪球指",
    "powerupflamethrower": "火焰喷射指",
    "powerupbeghouledwizardfinger": "宝石迷阵电击指",
    "powerupbeghouledshovel": "宝石迷阵铲子",
    "powerupbeghouledshuffle": "宝石迷阵洗牌",
    "lawn_mower": "小推车",
    "upgrade_7_slots": "第 7 个种子槽位",
    "upgrade_8_slots": "第 8 个种子槽位",
    "upgrade_sunshovel_lvl1": "阳光铲升级（1 级）",
    "upgrade_sunshovel_lvl2": "阳光铲升级（2 级）",
    "upgrade_pf_refresh": "能量豆刷新",
    "upgrade_pf_slots_lvl1": "能量豆槽位升级（1 级）",
    "upgrade_pf_slots_lvl2": "能量豆槽位升级（2 级）",
    "upgrade_starting_sun_lvl1": "初始阳光提升（1 级）",
    "upgrade_starting_sun_lvl2": "初始阳光提升（2 级）",
    "upgrade_wallnut_firstaid": "坚果急救",
    "upgrade_valuable_mowers": "珍贵小推车",
    "upgrade_manual_mowers_1": "手动小推车",
    "pinata_hunt_slot_1": "彩陶狩猎槽位 1",
    "pinata_hunt_slot_2": "彩陶狩猎槽位 2",
    "worldkey": "世界钥匙",
    "collectable_bacon": "培根",
    "star": "星星",
}


def build_reward_params() -> dict[str, str]:
    """Complete all 109 reward-parameter keys (pattern families included)."""
    out = dict(REWARD_PARAM_ZH)
    for key, zh in WORLD_KEY_ZH.items():
        out.setdefault(f"pinata_{key}", f"{zh}彩陶")
        out.setdefault(f"note_{key}", f"{zh}笔记")
        out.setdefault(f"worldtrophy_{key}", f"{zh}奖杯")
        out.setdefault(f"worldkey_{key}", f"{zh}世界钥匙")
        out.setdefault(f"dangerroom_{key}", f"{zh}无尽关卡")
    return out


# --------------------------------------------------------------------------- #
# CURATED FALLBACKS -- entries the compendium genuinely lacks.
#
# Kept out of the main maps on purpose: zh.json carries them under "fallbacks"
# so consumers can tell parsed names from hand-written ones.
#
# Provenance (see docs/zh-names.md):
#   * zombies -- official international almanac translations, cross-checked on
#     百度百科 "植物大战僵尸2僵尸图鉴" and 萌娘百科 "建议译名表";
#   * plants  -- 哔哩哔哩 wiki "植物大战僵尸2国际版：所有植物" (图鉴, 2026-09).
# Rows are only added here when the compendium has no Chinese name for the code.
# --------------------------------------------------------------------------- #
FALLBACK_ZH: dict[str, dict[str, str]] = {
    "zombies": {
        # --- Ancient Rome (v8.0) -------------------------------------------
        "roman": "罗马僵尸",
        "roman_armor1": "罗马路障僵尸",
        "roman_armor2": "罗马铁桶僵尸",
        "roman_armor3": "百夫长僵尸",
        "roman_armor4": "石像头僵尸",
        "roman_flag": "罗马旗帜僵尸",
        "roman_healer": "医师僵尸",
        "roman_segment": "罗马盾牌僵尸（分段）",
        "roman_shield_top": "罗马盾牌僵尸（顶部）",
        "roman_shield_pair": "罗马盾牌二人组",
        "roman_shield_triad": "罗马盾牌三人组",
        "roman_ballista": "罗马弩炮",
        "roman_medusa": "僵尸美杜莎",
        "roman_gargantuar": "角斗士巨人僵尸",
        "roman_imp": "罗马小鬼",
        # --- ZCorp (v8.5) ---------------------------------------------------
        "zcorp": "Z公司新雇员",
        "zcorp_armor1": "Z公司路障僵尸",
        "zcorp_armor2": "Z公司铁桶僵尸",
        "zcorp_fem": "Z公司合同工",
        "zcorp_fem_armor1": "Z公司合同工路障僵尸",
        "zcorp_fem_armor2": "Z公司合同工铁桶僵尸",
        "zcorp_flag": "Z公司旗帜僵尸",
        "zcorp_consultant": "Z公司顾问",
        "zcorp_helpdesk": "Z公司服务台",
        "zcorp_racer": "飞椅赛车手僵尸",
        "zcorp_racer_chair": "飞椅赛车手僵尸（椅子）",
        "zcorp_gargantuar": "总部巨小鬼僵尸",
        "zcorp_imp": "小巨人法务",
        # --- Backyard Big Top / carnival (v9.4) ----------------------------
        "carnie": "巡演团僵尸",
        "carnie_armor1": "巡演团路障僵尸",
        "carnie_armor2": "巡演团铁桶僵尸",
        "carnie_armor4": "研磨机僵尸",
        "carnie_flag": "巡演团旗帜僵尸",
        "carnie_monkey": "僵尸猴",
        "carnie_magician": "魔术师僵尸",
        "carnie_stiltwalker": "踩高跷僵尸",
        "carnie_firebreather": "喷火僵尸",
        "carnie_cannon": "巡演团加农炮",
        "carnie_gargantuar": "大力士巨人僵尸",
        "carnie_imp": "巡演团小鬼",
        "carnie_imp_twins": "巡演团小鬼双子",
        "carnie_imp_split": "巡演团分裂小鬼",
        # --- Lunar Zoo Year (v9.4) -----------------------------------------
        "lunar": "农历僵尸",
        "lunar_armor1": "农历路障僵尸",
        "lunar_armor2": "农历铁桶僵尸",
        "lunar_flag": "农历旗子僵尸",
        "lunar_superfanimp": "农历粉丝小鬼僵尸",
        "lunar_camel_segment": "农历骆驼牌僵尸（2部分）",
        "lunar_camel_onehump": "农历骆驼牌僵尸（3部分）",
        "lunar_camel_twohump": "农历骆驼牌僵尸（4部分）",
        "lunar_camel_manyhump": "农历骆驼牌僵尸（6部分）",
        # --- Lawnbowl / Big Beach Brawl / Sportzball ------------------------
        "sportzball_balloon": "运动球气球僵尸",
        "sportzball_buckethead": "运动球铁桶僵尸",
        "sportzball_gargantuar": "运动球巨人僵尸",
        "sportzball_imp": "运动球小鬼僵尸",
        "sportzball_wizard": "运动球巫师僵尸",
        "duckytube": "游泳圈僵尸",
        "duckytube_armor1": "游泳圈路障僵尸",
        "duckytube_armor2": "游泳圈铁桶僵尸",
        # --- Misc / special / event leftovers ------------------------------
        "catapult": "投石车僵尸",
        "zomboni": "冰车僵尸",
        "raincoat": "雨衣僵尸",
        "nutcracker": "胡桃夹子僵尸",
        "holiday_gargantuar": "节日巨人僵尸",
        "holiday_imp": "节日小鬼僵尸",
        "caketankfeastivus": "节日蛋糕坦克",
        "bighead_barrel": "大头木桶",
        "pvza_barrel": "PvZA 木桶",
        "hero_barrel": "英雄木桶",
        "foodfight_turkey_boss": "火鸡王",
        "zombie_bobsled_team": "雪橇车队",
        "zombie_bobsled_crew": "雪橇队员",
        "turkeypult_basic": "素火鸡",
        "turkeypult_turkzilla": "火鸡斯拉",
        "general_caesar_phase1": "凯撒将军（第一阶段）",
        "general_caesar_phase2": "凯撒将军（第二阶段）",
        "general_caesar_phase3": "凯撒将军（第三阶段）",
        "easter_troglobite": "复活节穴居僵尸（3冰块）",
        "easter_troglobite_1block": "复活节穴居僵尸（1冰块）",
        "easter_troglobite_2block": "复活节穴居僵尸（2冰块）",
        "feastivus_troglobite": "圣诞节穴居僵尸（3冰块）",
        "feastivus_troglobite_1block": "圣诞节穴居僵尸（1冰块）",
        "feastivus_troglobite_2block": "圣诞节穴居僵尸（2冰块）",
    },
    "plants": {
        # --- Power Mints (only the ones the compendium spells out) ----------
        # (all 14 mints are present in the compendium; nothing here)
        # --- Seed-packet / gemium additions from v8-v11 ---------------------
        "strawburst": "爆炸草莓",
        "slingpea": "豌豆迫击炮",
        "pokra": "尖刺秋葵",
        "pumpkin": "南瓜头",
        "pyrevine": "柴堆藤蔓",
        "icebloom": "寒冰蓓蕾",
        "dartichoke": "飞镖洋蓟",
        "ultomato": "终极番茄",
        "gumnut": "粘液桉果",
        "shinevine": "闪耀藤蔓",
        "tumbleweed": "风滚草",
        "puffball": "马勃",
        "olivepit": "油橄榄",
        "murkadamia": "夏威夷果",
        "turkeypult": "火鸡投手",
        "headbutter": "奶油生菜",
        "boingsetta": "一品红",
        "stickybombrice": "黏弹糯米",
        "hocus": "魔法番红花",
        "boomberry": "爆炸莓果",
        "maybee": "蜜蜂铃兰",
        "buzzbutton": "电纽菊",
        "explodeovine": "爆炸藤蔓",
        "gloomvine": "忧郁藤蔓",
        "pvine": "豌豆藤蔓",
        "powervine": "电能藤蔓",
        "teleportatomine": "传送土豆雷",
        "tigergrass": "老虎草",
        "seashroom": "海蘑菇",
        "scaredyshroom": "胆小菇",
        "aquavine": "水生藤蔓",
        "mangofier": "变焦芒果",
        "blockoli": "西兰花",
        "buttercup": "黄油毛茛",
        "bramblebush": "树莓灌木",
        "rhubarbarian": "蛮族大黄",
        "megagatling": "超级机枪豌豆",
        "levitater": "悬浮洋芋",
        "tombtangler": "墓穴纠缠者",
        "vamporcini": "吸血牛肝菌",
        "meteorflower": "流星花",
        "chillypepper": "寒冰辣椒",
        "bamboospartan": "斯巴达竹",
        "sundewtangler": "阳光茅膏菜",
        "beansprout": "豆芽",
        "nightcap": "暗夜菇",
        "cranjelly": "蔓越莓果冻",
        "buduhboom": "爆浆玉露",
        "dragonbruit": "暴君火龙果",
        "electricpeel": "电能香蕉",
        "guardshroom": "守卫菇",
        "heathseeker": "石楠探索者",
        "iceweed": "寒冰地刺",
        "inferno": "烈焰火蕨",
        "solarsage": "阳光鼠尾草",
        "noctarine": "暗影油桃",
        "boomflower": "爆炸桔梗",
        "draftodil": "气流水仙花",
        "solartomato": "阳光番茄",
        "waterrabbit": "兔极",
    },
}


# --------------------------------------------------------------------------- #
def main() -> None:
    src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(
        os.path.expanduser("~"), "Downloads", "pvz2代码大全.json"
    )
    if not os.path.exists(src):
        sys.exit(f"codex not found: {src}")
    if not os.path.exists(REF):
        sys.exit(f"reference not found: {REF}")

    ref = json.load(open(REF, encoding="utf-8"))
    zombie_codes = {z["code"] for z in ref["zombies"]}
    plant_codes = set(ref["plants"])

    text = open(src, "r", encoding="utf-8", errors="replace").read()
    zombies, plants, worlds = harvest(text.splitlines(), zombie_codes, plant_codes)

    # Curated fallbacks: only codenames that exist in reference AND that the
    # compendium did not resolve.  Nothing is merged into the main maps.
    raw_fallback_z = {k: v for k, v in FALLBACK_ZH["zombies"].items() if k in zombie_codes}
    raw_fallback_p = {k: v for k, v in FALLBACK_ZH["plants"].items() if k in plant_codes}
    fallback_z = {k: v for k, v in raw_fallback_z.items() if k not in zombies}
    fallback_p = {k: v for k, v in raw_fallback_p.items() if k not in plants}
    bogus = sorted(set(FALLBACK_ZH["zombies"]) - zombie_codes
                   | (set(FALLBACK_ZH["plants"]) - plant_codes))
    pruned = sorted(set(raw_fallback_z) - set(fallback_z)) + sorted(
        set(raw_fallback_p) - set(fallback_p)
    )

    stages = {k: STAGE_ZH.get(k, k) for k in (s["name"] for s in ref["stages"])}
    for key, value in STAGE_ZH.items():  # keep legacy stage keys addressable
        stages.setdefault(key, value)
    mowers = {k: MOWER_ZH.get(k, k) for k in list(ref["mowers"])}
    for key, value in MOWER_ZH.items():
        mowers.setdefault(key, value)
    sections = {k: SECTION_ZH.get(k, k) for k in ref["sections"]}
    for key, value in SECTION_ZH.items():
        sections.setdefault(key, value)
    features = {k: FEATURE_ZH.get(k, k) for k in ref["gameFeatures"]}
    for key, value in FEATURE_ZH.items():
        features.setdefault(key, value)
    reward_all = build_reward_params()
    reward = {k: reward_all.get(k, k) for k in ref["rewardParams"]}
    for key, value in reward_all.items():
        reward.setdefault(key, value)
    loot = {k: LOOT_ZH.get(k, k) for k in ref["presentTables"]}
    for key, value in LOOT_ZH.items():
        loot.setdefault(key, value)

    data = {
        "source": "pvz2代码大全 (community code compendium) + curated FALLBACK_ZH",
        "zombies": zombies,
        "plants": plants,
        "sections": sections,
        "stages": stages,
        "mowers": mowers,
        "loot": loot,
        "features": features,
        "rewardParams": reward,
        "codexWorlds": worlds,
        "fallbacks": {"zombies": fallback_z, "plants": fallback_p},
    }
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=1, sort_keys=True)
        fh.write("\n")

    z_total = len(zombie_codes)
    p_total = len(plant_codes)
    z_have = {c for c in zombie_codes if c in zombies or c in fallback_z}
    p_have = {c for c in plant_codes if c in plants or c in fallback_p}
    z_missing = sorted(zombie_codes - z_have)
    p_missing = sorted(plant_codes - p_have)

    def pct(n: int, d: int) -> str:
        return f"{100.0 * n / d:.1f}%"

    print(f"wrote {os.path.relpath(OUT, ROOT)}")
    print("  zombies : parsed %3d + fallback %3d = %3d/%3d (%s)"
          % (len(zombies), len(fallback_z), len(z_have), z_total, pct(len(z_have), z_total)))
    print("  plants  : parsed %3d + fallback %3d = %3d/%3d (%s)"
          % (len(plants), len(fallback_p), len(p_have), p_total, pct(len(p_have), p_total)))
    print(f"  fallbacks in use : {len(fallback_z) + len(fallback_p)}"
          f" (zombies {len(fallback_z)}, plants {len(fallback_p)})")
    if pruned:
        print(f"  fallback rows pruned (compendium already had them): {pruned}")
    print(f"  codex sections   : {len(worlds)};  stages {len(stages)};"
          f"  mowers {len(mowers)};  features {len(features)};"
          f"  rewardParams {len(reward)}")
    if bogus:
        print(f"  WARNING: fallback keys not in reference: {bogus}")
    if z_missing:
        print(f"  zombie gaps ({len(z_missing)}): {z_missing}")
    if p_missing:
        print(f"  plant gaps ({len(p_missing)}): {p_missing}")
    json.load(open(OUT, encoding="utf-8"))  # assert valid JSON


if __name__ == "__main__":
    main()
