# 关卡代码格式 / Level code format

ELM Studio 导出的就是 ELM（Easy Level Maker）表格 `Level Code` 单元格里的那种 JSON：
一个对象，`objects` 数组里是该关卡的全部定义对象，最后带 `version: 1`。

Object shape follows [blazingzephyr/level-editor](https://github.com/blazingzephyr/level-editor)
(`saveJson` in `source/main/application.cpp`) and the ELM `Background Code` generators.

```jsonc
{
  "#comment": "My Level | ELM: ELM Ver-10.3 · VNL v11.5 | ELM Studio 1.0.0",
  "#zombies": "tutorial, tutorial_armor1, tutorial_armor2",
  "objects": [ /* ... */ ],
  "version": 1
}
```

## 对象一览

| objclass | 别名 | 作用 |
| --- | --- | --- |
| `LevelDefinition` | — | 关卡本体：名称、初始阳光、模块清单、舞台、掉落、奖励 |
| `<X>StageProperties` | `<X>Stage` | 舞台资源组（参考数据里带完整 `objdata`） |
| `SeedBankProperties` | `SeedBank` | 卡槽：`PresetPlantList` / `PlantIncludeList` / `PlantExcludeList` / `SelectionMethod` |
| `ConveyorSeedBankProperties` | `Conveyor` | 传送带卡槽：速度、最大包数、植物顺序 |
| `GravestoneProperties` | `Gravestones` | 墓碑模块：数量、生成列范围 |
| `InitialPlantProperties` | `InitialPlants` | 开局植物（`GridX` / `GridY` / `TypeName`） |
| `InitialGridItemProperties` | `InitialGridItems` | 开局场景物 |
| `InitialZombieProperties` | `InitialZombies` | 开局僵尸 |
| `SunDropperProperties` | `CustomSunDropper` | 自定义阳光掉落曲线 |
| `LevelMutatorStartingPlantfoodProps` | `StartingPF` | 覆盖初始能量豆 |
| `LastStandMinigameProperties` | `LastStand` | 坚不可摧模式 |
| `LevelEscalationModuleProperties` | `Escalation` | `FlagCount` / `WavesPerFlag` / 点数 / `ZombiePool` |
| `WaveManagerModuleProperties` | `NewWaves` | 波次管理器入口 |
| `WaveManagerProperties` | `WaveManager` | `FlagWaveInterval` / `WaveCount` / `Waves` |
| `SpawnZombiesJitteredWaveActionProps` | `WaveN` | 单波僵尸（`AdditionalPlantfood` + `Zombies`） |
| `SpawnGravestonesWaveActionProps` | `WaveNGraves` | 单波墓碑（`GravestonePool[].Type` 可用障碍物代码） |
| `StormZombieSpawnerProps` | `WaveNStormEvent0` | 沙尘暴 / 暴风雪 |
| `RaidingPartyZombieSpawnerProps` | `WaveNRaidingEvent0` | 海盗登船 |
| `ModifyConveyorWaveActionProps` | `WaveNConveyorEvent0` | 增删传送带植物 |
| `SpiderRainZombieSpawnerProps` / `ParachuteRainZombieSpawnerProps` | `WaveNSpiderRainEvent0` | 小鬼雨 / 空降僵尸 |
| `SpawnZombiesFromGridItemSpawnerProps` / `SpawnZombiesFromGroundSpawnerProps` | `WaveNGraveSpawnEvent0` | 障碍物出僵尸 / 地面钻出 |
| `TidalChangeWaveActionProps` / `BeachStageEventZombieSpawnerProps` | `WaveNTidalEvent0` | 涨潮退潮 / 退潮僵尸 |
| `FrostWindWaveActionProps` | `WaveNFrostWindEvent0` | 冰风 |
| `SunDropperWaveActionProps` | `WaveNSunDropEvent0` | 额外阳光 |
| `DinoWaveActionProps` / `SpawnModernPortalsWaveActionProps` | `WaveNDinoEvent0` | 恐龙 / 时空裂缝 |
| `HamsterZombieSpawnerProps` | `WaveNHamsterEvent0` | 仓鼠球 |
| `PowerTileProperties` | `FutureLinkedTileGroups` | 能量瓷砖连线组 |
| `PiratePlankProperties` | `PiratePlanks` | 海盗甲板行 |
| `RailcartProperties` | `Rails` | 矿车与轨道 |
| `ZombiesAteYourBrainsProperties` | `ZA` | 僵尸获胜位置 |
| `MusicalJamProperties` | `MusicalJams` | 8 位节拍映射 |
| `ZombieType` + `ZombiePropertySheet` | 自定义 | 自定义僵尸（天黑僵尸模板） |

## 关键细节

**注册模块.** `LevelDefinition.objdata.Modules` 必须列出所有要生效的模块，例如：

```
"Modules": [
  "RTID(ModernMowers@LevelModules)",
  "RTID(StandardIntro@LevelModules)",
  "RTID(SeedBank@CurrentLevel)",
  "RTID(DefaultSunDropper@LevelModules)",
  "RTID(ZombiesDeadWinCon@LevelModules)",
  "RTID(DefaultZombieWinCondition@LevelModules)",
  "RTID(NewWaves@CurrentLevel)"
]
```

**波次引用.** `WaveManagerProperties.objdata.Waves` 是"每波的动作列表"，所以是嵌套数组。
一个波次可以同时触发多个动作（僵尸 + 墓碑）：

```jsonc
"Waves": [
  ["RTID(Wave1@CurrentLevel)"],
  ["RTID(Wave2@CurrentLevel)", "RTID(Wave2Graves@CurrentLevel)"]
]
```

**旗标波.** 游戏只按 `FlagWaveInterval` 判定旗标（每 N 波一旗），不存在逐波标记。
ELM Studio 的「旗标」因此是按间隔推导出来的；点某个非旗标波上的旗子按钮会把
`FlagWaveInterval` 改成该波序号。

**僵尸池.** `LevelEscalationModuleProperties.ZombiePool` 是所有用到的僵尸代号去重后的
`RTID(<code>@ZombieTypes)` 列表，由编辑器自动生成。

**行号.** 玩家泳道 0–4。`Zombies[].Row` 省略表示随机行（吃 `WavesAlwaysRandomized`
与每波的「随机行」开关）。

**点数.** ELM 表格 `Codenames` 里的成本是相对值，实际升级点数是 `cost × 100`。
编辑器里的"点数"直接显示 `Codenames` 值之和，预算条也用同一单位，便于和 ELM 表格对照。

## RTON 二进制

游戏里编译后的关卡是 `.rton`（Reflection Template Object Notation），结构：

```
u32  magic   "RTON"（小端 0x4E4F5452）
u32  version 1
unit root    通常是 object（类型 0x85）
u32  done    "DONE"（0x454E4F44）
```

unit 由一个类型字节 + 负载组成，主要类型：

| 类型字节 | 含义 | 负载 |
| --- | --- | --- |
| `0x00` / `0x01` | false / true | — |
| `0x08/0x09` `0x0A/0x0B` `0x10/0x11` `0x12/0x13` `0x20/0x21` `0x26/0x27` | int8/uint8/int16/uint16/int32/uint32（带 "zero" 变体） | 定长小端，zero 变体无负载 |
| `0x40/0x41` `0x46/0x47` | int64/uint64 | 8 字节小端 |
| `0x22/0x23` `0x42/0x43` | float32/float64 | 4/8 字节 |
| `0x24/0x28/0x44/0x48` | 变长无符号 | LEB128 |
| `0x25/0x45` | 变长有符号 | zig-zag + LEB128 |
| `0x81` `0x90` `0x91` | 原生字符串 / 带索引 / 引用索引 | 长度 + 单字节字符 |
| `0x82` `0x92` `0x93` | Unicode 字符串 / 带索引 / 引用索引 | 字符数 + 字节数 + UTF-8 |
| `0x83` `0x84` | 对象引用 `RTID(alias@sheet)` / 空引用 | 见下 |
| `0x85` | 对象 | 循环 `key-type key value-type value`，`0xFF` 结束 |
| `0x86` | 数组 | `0xFD` + 元素数，随后 `unit…`，`0xFE` 结束 |

引用（0x83）的负载：`0x00` → `RTID(0)`；`0x02` → sheet + 数字 id；`0x03` → sheet + alias。

### 事件动作（波次事件）

一个波次是"动作列表"，ELM 的 `Events` 面板可给同一波挂多个事件；ELM Studio 支持其中
16 种（沙尘暴/暴风雪、海盗登船、修改传送带、小鬼雨、生成障碍物、障碍物出僵尸、涨潮/退潮、
退潮出僵尸、冰风、空降、阳光掉落、恐龙、时空裂缝、地面钻出、仓鼠球、自定义），
别名规则为 `Wave{波号}{Kind}Event{序号}@CurrentLevel`，并自动写进 `WaveManagerProperties.Waves`。

ELM 表格还提供 AUZ / FLN / RFL / ECL 等**模组专属事件**（Necromancy、AUZ Piercing Cold、
RFL Jurassic Panic、ECL Cannonballs…）。这些对象没有公开的稳定结构说明，编辑器不内置模板；
可以在「高级模块 → 保留对象 / 波次事件 → 自定义事件对象」里粘贴 ELM 生成的 JSON，
导入时也会自动按别名归位。

ELM Studio 的 `web/src/core/rton.ts` 实现了完整解码，并附一个用于测试/实验导出的编码器。
导入时若文件是 zlib 包装（`78 01/9C/DA` 开头）会先解压再解析。

## 安装到游戏

1. 把 `objects` 数组写进模组 `leveldef` 文件（或通过 ELM 表格导入）；
2. `Name` 即关卡文件名/显示名；
3. 用 ELM Studio 电脑版/安卓版可以直接保存为 `.json`，网页版可复制或下载。
