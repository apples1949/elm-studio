# 真实关卡数据键值分析 / Real level key audit

数据来源：完整游戏数据包（`LEVELS/` 2613 个关卡、65604 个对象、31834 个波次条目、110 种 objclass），
并用 ECLISE 改版（`gt2.2` 等 33 个版本，最多 10282 关 / 777 僵尸 / 316 模块）验证解析器。

生成脚本：

```bash
python tools/analyze_levels.py <游戏数据目录> docs/level-keys.md
python tools/extract_module_alias_map.py <游戏数据目录> alias-map.json
python tools/extract_game_codex.py <游戏数据目录> web/src/data/gameCodex.json
```

## 1. LevelDefinition 高频键（节选）

| 键 | 出现次数 | 说明 | 编辑器支持 |
| --- | ---: | --- | --- |
| `Modules` / `Name` / `StageModule` / `Loot` | 2600+ | 基础结构 | ✅ |
| `Description` / `NormalPresentTable` / `ShinyPresentTable` | 2320+ | 描述与礼盒 | ✅ |
| `VictoryModule` | 1284 | 胜利结算模块 | ✅ 1.4.0 新增 |
| `LevelMutator` | 612 | 变体模块注册 | ✅ 1.4.0 新增 |
| `PerksDisabledInLevel` / `PerksDisabledPerDifficulty` | 609 / 597 | 禁用强化 | ✅（前者） |
| `IsLevelOfTheDay` | 400 | 每日关卡 | ✅ 1.4.0 新增 |
| `SuppressAccountUpgrades` | 393 | 禁用账号升级 | ✅ 1.4.0 新增 |
| `SuppressDynamicTutorial` | 343 | 禁用动态教程 | ✅ 1.4.0 新增 |
| `LossModule` | 280 | 失败结算模块 | ✅ 1.4.0 新增 |
| `CompletionAchievement` | 84 | 完成成就 | ✅ 1.4.0 新增 |
| `IsVasebreaker` / `IsDangerRoom` | 50 / 11 | 花瓶终结者/危险房 | ✅ 1.4.0 新增 |
| `FixedPlantLevel` / `DoMusicChanges` / `ShowZombieThreatAlerts` | 10 / 10 / 7 | 细节开关 | ✅ 1.4.0 新增 |
| `MainObjective` / `DraperPromo` / `FlickPowerupRightEdgeOffset` | 4 / 857 / 3 | 文本与偏移 | ✅ 1.4.0 新增 |
| `SuppressAwardScreen` / `ForceNextLevel` / `GameFeaturesToUnlock` | 7 / 22 / 33 | 已有 | ✅ |

## 2. 模块别名（vanilla 约定）

从 2613 个关卡的 `Modules` × 对象别名统计得到（`alias-map.json`）：

| 别名 | 对象类 | 编辑器旧名 | 处理 |
| --- | --- | --- | --- |
| `FrozenPlantPlacement` | `InitialPlantProperties` | `InitialPlants` | **1.4.0 改为 vanilla 名** |
| `FrozenZombiePlacement` | `InitialZombieProperties` | `InitialZombies` | **1.4.0 改为 vanilla 名** |
| `ConveyorBelt` | `ConveyorSeedBankProperties` | `Conveyor` | **1.4.0 改为 vanilla 名** |
| `LevelEscalationModule` | `LevelEscalationModuleProperties` | `Escalation`（且**未注册**） | **1.4.0 修正别名并补注册** |
| `WaveManagerProps` | `WaveManagerProperties` | `WaveManager` | **1.4.0 改为 vanilla 名** |
| `Gravestones` / `SeedBank` / `LastStand` / `ChallengeModule` / `NewWaves` | — | 同名 | ✅ |
| `ScoreTiles` / `GoldTiles` / `SliderPlacement` / `LilypadPlacement` | `InitialGridItemProperties` | — | 保留对象/自定义模块 |
| `PerkActivator` / `LevelScoring` / `FutureLinkedTileGroups` / `PiratePlanks` / `Rails` | — | 已支持 | ✅ |

> 别名解析是通用的（游戏按 `Modules` 里的 `RTID(别名@组)` 找对象别名），但用 vanilla 名字能和
> ELM / Twinge / 其它工具互相打开同一份关卡。

## 3. 波次动作别名（按出现次数）

```
WaveN                     31973
WaveNModConveyor0          1213
WaveNGravestoneEvent0       956
WaveNStormEvent0            880
WaveNDinoTimeEvent0         810
WaveNSpiderRainEvent0       600
WaveNGraveSpawnEvent0       598
WaveNFrostWindEvent0        496
WaveNTidalChangeEvent0      375
WaveNParachuteRainEvent0    340
WaveNPortalsEvent0          307
WaveNSunDropperEvent0       292
WaveNRaidingPartyEvent0     283
WaveNHamsterStormEvent      202
WaveNSandstormEvent0         90
WaveNLowTideEvent0           81
```

1.4.0 把 16 种事件模板的 `kind` 改成与上表一致的词（`Storm`、`Gravestone`、`DinoTime`、
`RaidingParty`、`ModConveyor`、`TidalChange`、`ParachuteRain`…），导出的别名即
`WaveN{Kind}Event{i}`；导入同时兼容旧名与 `WaveNModConveyor0` 这类无 `Event` 的写法。

## 4. 代号来源文件（游戏数据）

根目录这些文件定义代号，编辑器的新「游戏数据」页可以读取它们（单个 JSON 或整个 `.zip`）：

| 文件 | 内容 | 内置数量（基础版） |
| --- | --- | ---: |
| `ZOMBIETYPES.json` | 僵尸 `ZombieType` | 441 |
| `PLANTTYPES.json` | 植物 `PlantType*` | 182 |
| `GRIDITEMTYPES.json` | 障碍物 `GridItemType` | 119 |
| `LEVELMODULES.json` | 关卡模块（舞台/推车/变体…） | 178 |
| `LEVELMUTATORMODULES.json` | 变体模块 | 103 |
| `LEVELMODULESDIFFICULTY.json` | 难度模块 | 9 |
| `PRESENTTABLES.json` | 礼盒表 | 8 |
| `GAMEFEATURES.json` | 解锁功能 | 52 |
| `COLLECTABLETYPES.json` | 收集物 | 99 |
| `POWERUPTYPES.json` | 道具 | 11 |
| `PLANTFAMILYTYPES.json` | 薄荷家族 | 14 |
| `LEVELS/*.json` | 真实关卡（统计舞台与关卡数） | 2613 |

改版验证（`ecgtcore`，ECLISE / GT 共 33 个版本）：`gt2.2` 解析出 **777 僵尸 / 191 植物 /
176 障碍物 / 316 模块 / 10282 关卡 / 31 舞台**，与文件数量一致 —— 说明导入器对改版同样有效。
