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
| `SpawnGravestonesWaveActionProps` | `WaveNGraves` | 单波墓碑（`GravestonePool`） |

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

## 安装到游戏

1. 把 `objects` 数组写进模组 `leveldef` 文件（或通过 ELM 表格导入）；
2. `Name` 即关卡文件名/显示名；
3. 用 ELM Studio 电脑版/安卓版可以直接保存为 `.json`，网页版可复制或下载。
