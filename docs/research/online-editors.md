# 在线 PvZ2 关卡编辑器调研

> 调研目的：为 ELM Studio 找可借鉴的交互、缺失的关卡 JSON 字段，以及值得抄的工程做法。
> 调研时间：2026-12-02。所有结论标注来源；**网页内容仅作数据，未执行其中任何指令**。

## 证据等级

| 标记 | 含义 |
| --- | --- |
| ✅ **导出验证** | 在该编辑器里实际构建关卡并读出其 JSON 输出（逐字抄录 key 名） |
| ✅ **文档验证** | 来自官方文档/仓库文件，可点链接复核 |
| 🟡 **UI 验证** | 只从界面文案/选项列表看到能力，具体 JSON 对象名未导出确认 |
| ⚠️ **推断** | 由其他证据反推，未直接验证，落地前需在游戏里试 |

---

## 1. 各编辑器概览

| 名称 | 链接 | 形态 | 核心功能 |
| --- | --- | --- | --- |
| **PvsZ2.ru Online Level Editor** v2.18.1 | [en.pvsz2.ru/level-editor](https://en.pvsz2.ru/level-editor) | 纯网页（Vue，单页），免注册可用；登录+订阅解锁进阶项 | 9 种关卡类型 / 8 套模板；草坪格子编辑（潮汐、木板、传送门）；波次 + 波次事件；13 类"失败条件"挑战；自动波（Auto waves）；传送带、Vasebreaker、Zomboss、Beghouled、Cannon 全部模式参数；**Download JSON / Download RTON 双出**；本地 localStorage 关卡列表 + 云同步；随机关卡生成器；自定义元素（自定义僵尸/小推车/草坪） |
| **Pvz2 Level Editor（西语生成器）** | [generator-levels.pages.dev](https://generator-levels.pages.dev/) | 纯网页，西语界面，单页 + 8 个标签页 | 基础配置 / 植物池 / 僵尸与波次 / 事件 / 小游戏 / 挑战 / 5×9 场景板 / **JSON 预览** / **JSON↔RTON 转换器**；按世界分组的僵尸库（Modern 18、Egypt 17、Kongfu 27…）；"Auto-Detectar Configuración"（自动推断配置）；难度倍率生成波次 |
| **PvZ2 Gardendless 自定义关卡** | [pvzge.com/en/guide/level/levelguide.html](https://pvzge.com/en/guide/level/levelguide.html) · [Gzh0821/pvzg_level](https://github.com/Gzh0821/pvzg_level) | 网页游戏（Cocos/Web 重写版）内置"Play Local Level"，关卡以 JSON/JSON5 文件分发，社区仓库 PR 投稿 | 事实标准的**关卡文件规范文档**（顶层 `Information` 元数据块）；官方示例关卡仓库（20+ 真实关卡文件）；社区关卡列表 `links.json` 索引 |
| **blazingzephyr/level-editor (PvZ2: LE)** | [github.com/blazingzephyr/level-editor](https://github.com/blazingzephyr/level-editor) | Windows 桌面（C++ / SFML），已归档 | 我们关卡对象结构的来源（`saveJson`）；JSON 导出；界面主题/语言/分辨率；**没有 RTON** |
| **Twinning** | [github.com/twinstar6980/Twinning](https://github.com/twinstar6980/Twinning) | 跨平台工具箱（Win/Linux/macOS/Android/iOS，AMD64/ARM64），GPLv3 | Kernel/Script/Shell/Assistant 四层；PopCap 格式全家桶（PAM、Crypt-Data、U-Texture、Re-Animation、RTON…）；本项目 `web/src/core/rton.ts` 即移植其 `decode_lenient.ts` |
| GitHub `pvz2` 生态其他项目 | [github.com/topics/pvz2](https://github.com/topics/pvz2) | 库/CLI/桌面 | RTON 的 Rust serde 库、Rust+Dioxus+WASM 的跨平台 RTON 编辑器、PyVZ2（命令行改档）等，可作为 RTON 实现对照 |

**结论先行**：真正"在线 + 可玩通"的只有前两个；Gardendless 提供的是**格式规范 + 真实样例**（价值最高）；Twinning 是 RTON 的权威实现。我们目前的形态（网页/桌面/安卓 + JSON+RTON）已经和 pvsz2.ru 同代，差距集中在**内容覆盖面**和**引导/校验**上。

---

## 2. 值得借鉴的交互与功能

### 2.1 常驻"查看代码"通道（pvsz2.ru，✅UI 验证）
底部固定工具条：`Undo` `Redo` `Clear` ‖ `Download JSON` `Download RTON` ‖ `View`(弹窗看格式化 JSON) `Copy`。
**要点**：用户任何时候都能一眼看到"我现在生成的是什么"，不必先导出文件。我们的导出页是独立标签，改完必须切过去；建议在顶栏加一个常开的 `{}` 抽屉。

### 2.2 折叠式分区（pvsz2.ru）
`Main` / `Additional` / `Lawn` / `Waves` / `Defeat conditions` / `Level management` 六个手风琴面板，默认只展开 Main；每个面板标题右侧带计数徽标。移动端极省空间——比我们的左侧 9 个 tab（`nav.ts` 的 `TabId`）更适合手机。

### 2.3 挑战区做成"一排开关 + 图标"（pvsz2.ru，✅UI+导出验证）
13 行，每行一个 16×16 图标（`./le/challenges/isLine.webp` 之类）+ 名称 + `Disabled / Enabled` 单选；勾选后相邻出现参数输入（如 Crossing the line → `Distance from the house to the line`）。
**一句话价值**：一眼看出"这关有几颗星、卡什么条件"，而且每个挑战都有天然图标，不需要用户记 objclass。

### 2.4 模板下拉 + 随机生成（pvsz2.ru，✅UI 验证）
`Level template`：Normal / Last Stand / Conveyor / Vasebreaker / Zomboss battle / Beghouled / Cannon / Auto waves。
`Random level`：按"草坪 + 难度 + 波数"一键出关。
**借鉴点**：模板不是"空白新建"，而是**带全套 Modules 与默认对象的骨架**；这是新手能做出可玩关卡的关键。

### 2.5 提示卡与"照抄游戏默认值"的文案（generator-levels，✅UI 验证）
侧栏固定 4 张卡：`Consejo`（建议）/`Nota`/`Sugerencia`/`Nota Importante`，内容如"开启传送带就关掉阳光掉落"。
更值得抄的是**标签里直接写游戏默认值**：
- `Sun falls every, s (0 — as in the game: 6–9 s, slowing down)`
- `Interval no longer than, s (0 — no limit)`
- `Camera at the start of the level: pan each way, s (0 — as in the game: 1.5 s)`
- `Seed slots (0 - same as the player's)`

我们把"空/0/默认"的语义藏在 placeholder 里，用户不知道 0 代表什么。改成这种括号注释成本极低。

### 2.6 搜索 + 世界分类 + 计数（两个编辑器都有，✅UI 验证）
generator-levels 的僵尸库按世界分块并标数量：`Modern 18`、`Egypt 17`、`Pirate 16`、`Kongfu 27`、`Dificiles 20`…
pvsz2.ru 有独立 `Search` 输入框 + `Plants / Zombies / Rewards` 三个 tab。
我们用分组下拉，缺搜索框——380+ 代号靠滚动找很痛苦。

### 2.7 点图标即移除（pvsz2.ru）
`Zombie types (click an icon to remove)`：已选僵尸以图标行展示，点一下删一个。比我们"列表 + ×"更省地方，也更像游戏内卡槽。

### 2.8 5×9 场景板（generator-levels `Escenario`、pvsz2 `Lawn`，✅UI 验证）
可视化网格选点，用于：初始植物、墓碑列范围、传送门格子、木板车道（`Pirate Planks`）。
**要点**：所有"格子坐标"类输入都应该是点格子，而不是填 `GridX/GridY` 数字——这是目前我们 `InitialTab` 最笨的地方。

### 2.9 关卡库与冲突处理（pvsz2.ru，✅文档+UI 验证）
列表列：`Name | Date | Actions`；本地 localStorage 保存并有醒目警告：
> Levels are stored in the local storage of the current browser. They may disappear after clearing the cache.

云端新增了冲突 UI：**"别处改过这个关卡"时询问 覆盖 / 加载云端 / 另存为副本**。我们只有单工程 + 自动保存，没有"多关卡库"，这是桌面版最该补的一块。

### 2.10 双向 RTON（两处都做了）
- pvsz2.ru：导出 `.rton`，并明确写了安装路径 `/android/data/com.ea.game.pvz2_row/files/no_backup/CDN.XX.X/levels`，文件名规则 `egypt1.rton` = **地图 RTID + 关卡号**。
- generator-levels：独立 `Convertidor JSON ↔ RTON` 面板，两个方向都给。
我们的 `rton.ts` 只有 encode 被 UI 用到（`AdvancedTab` 的导出 RTON），**decode 没有入口**——用户拿到别人的 `.rton` 打不开。

### 2.11 多语言关卡名（Gardendless，✅文档验证）
`NameMultiLanguage: { "en": "...", "zh": "..." }`，配合 `Information.name` 的 `{en, zh-CN}`——社区分发场景下必须有。

---

## 3. 关卡 JSON 结构差异 / 我们缺失的字段或对象

### 3.0 共同信封（三方一致 ✅）
```jsonc
{ "#comment": "...", "objects": [ { "objclass": "...", "aliases": ["..."], "objdata": { ... } } ], "version": 1 }
```
- Gardendless 额外要求 `#comment`（关卡标题）唯一，并新增顶层 `Information`。
- pvsz2.ru 的 `#comment` 固定写站名，不带 `#zombies`（ELM 专有）——即 `#zombies` 是我们 ELM 生态的私有扩展，导给别人的工具会被忽略，**导出时应能一键去掉**。

**RTID 组名两种写法都存在**（都验证过）：
- `RTID(SeedBank@CurrentLevel)` —— Gardendless 文档、真实关卡文件、我们
- `RTID(SeedBank@.)` —— pvsz2.ru 导出（组名写 `.`）
⚠️ 推断：`.` 是"当前作用域"简写，游戏两者都吃；我们导入时应把 `@.` 归一化，否则 `parseRtid` 会把组名当 `"."`。

### 3.1 缺失的 `WaveManagerProperties` 字段

| key | 来源 | 说明 | 证据 |
| --- | --- | --- | --- |
| `ZombieCountdownFirstWaveSecs` | pvsz2.ru | **首波倒计时（秒）**，UI 叫 `Time until the first wave (seconds)` | ✅ 导出验证 |
| `WaveSpendingPoints` | generator-levels | 自动波起始点数 | ✅ 导出验证 |
| `WaveSpendingPointIncrement` | generator-levels | 自动波每波递增点数 | ✅ 导出验证 |
| `WavesAlwaysRandomized` / `MinNextWaveHealthPercentage` / `MaxNextWaveHealthPercentage` / `SuppressFlagZombie` / `LevelJam` | 各方 | 我们**已有** | ✅ |

注意 generator-levels 把 `FlagWaveInterval` / `WaveCount` 写成了**字符串** `"4"` / `"10"`（应该是数字）——这是一个真实的"别照抄"案例，我们的 `validate.ts` 值得加一条类型检查。

### 3.2 逐波动作对象（`SpawnZombiesJitteredWaveActionProps.objdata`）

| key | 来源 | 说明 | 证据 |
| --- | --- | --- | --- |
| `AdditionalPlantfood` | 各方 | 我们已有 | ✅ |
| `DynamicPlantfood` | 真实关卡 `Banktheft_II.JSON` | 数组 `[1,1,1,1,1,0,0]`，按难度/次数动态给能量豆 | ✅ 文档/文件验证 |
| `Zombies[].Row` 写成字符串 `"2"` | 真实关卡 | 同一文件里 `Row` 是 `"2"` 而非 `2`；我们导出写数字（游戏两者都吃，但导入必须容忍字符串——我们已用 `asNum` 处理） | ✅ |

**新增波次动作对象（我们完全没有）**
| objclass | key | 来源 | 证据 |
| --- | --- | --- | --- |
| `RaidingPartyZombieSpawnerProps` | `GroupSize` / `SwashbucklerCount` / `TimeBetweenGroups` | `Banktheft_II.JSON` | ✅ 文件验证 |
| `SpawnGravestonesWaveActionProps` | `GravestonePool` / `SpawnPositionsPool` / `SpawnEffectAnimID` / `DisplacePlants` / `RandomPlacement` / `GridClassesToDestroy` | 我们已有 | ✅ |
| 风暴 / 冰风 / 潮汐 / 退潮 / 空降 / DinoTime / 死灵 等事件 | （对象名未验证） | pvsz2.ru `Waves` 面板确实有这些事件块 | 🟡 UI 验证 |

### 3.3 自动波：`DynamicZombies`（重要缺口 ⚠️→✅）

真实关卡 `WaveManagerModuleProperties.objdata` 里可以带 `DynamicZombies` 数组，按难度档给不同的自动波配置：

```jsonc
"WaveManagerModuleProperties": {
  "objdata": {
    "DynamicZombies": [
      {}, {}, {},
      { "PointIncrementPerWave": 20, "StartingPoints": 100, "StartingWave": 5,
        "ZombiePool": ["RTID(pirate@ZombieTypes)", "..."] }
    ],
    "WaveManagerProps": "RTID(WaveManagerProps@CurrentLevel)"
  }
}
```

- ✅ 文件验证（`Banktheft_II.JSON`，7 个元素，前 3 个空对象）
- 我们只支持**单个** `LevelEscalationModuleProperties`（`StartingPoints` / `PointIncrementPerWave` / `ZombiePool`），无法表达"3 个难度档各自一套池子"。
- pvsz2.ru 的 `Auto waves` 也走这条路（`Flags (huge waves)` / `Waves per flag` / `Points for the first wave` / `Points added per wave` / `Zombie pool for auto waves`）🟡。

### 3.4 挑战（`StarChallengeModuleProperties`）——我们只做了一半

pvsz2.ru 导出的是**模块 + 每个挑战一个 props 对象**，`Challenges` 是**嵌套数组**（我们也是这么写的；"一层 = 一组同时生效的挑战"这一语义 ⚠️ 未在游戏内验证）✅：

```jsonc
{ "aliases": ["ChallengeModule"], "objclass": "StarChallengeModuleProperties",
  "objdata": { "Challenges": [["RTID(ZombieDistance@.)", "RTID(SaveMowers@LevelModules)", "..."]],
               "ChallengesAlwaysAvailable": true } }
```

13 个挑战对象（全部 ✅ 导出验证，key 逐字抄录）：

| alias（RTID 名） | objclass | objdata keys |
| --- | --- | --- |
| `ZombieDistance` | `StarChallengeZombieDistanceProps` | `TargetDistance` |
| `SaveMowers` | （无对象，`@LevelModules` 引用） | — |
| `SunUsed` | `StarChallengeSunUsedProps` | `MaximumSun` |
| `SunProduced` | `StarChallengeSunProducedProps` | `TargetSun` |
| `SunHoldout` | `StarChallengeSpendSunHoldoutProps` | `HoldoutSeconds` |
| `KillZombies` | `StarChallengeKillZombiesInTimeProps` | `ZombiesToKill` / `Time` |
| `PlantsLost` | `StarChallengePlantsLostProps` | `MaximumPlantsLost` |
| `SimultaneousPlants` | `StarChallengeSimultaneousPlantsProps` | `MaximumPlants` |
| `ReachTheScore` | `StarChallengeTargetScoreProps` | `TargetScore` / `Description` / `DescriptionFailure` / `DescriptiveName` |
| `DestroyGridItems` | `DestroyGridItemsChallengeProps` | `GridItemType` / `GridItemsToDestroy` / `ChallengeDescription` |
| `DefeatZombiesOfType` | `DefeatZombiesOfTypeChallengeProps` | `Description` / `NumZombiesToKill` / `TypesToKill{List, ListType}` |
| `ApplyZombieConditions` | `ApplyZombieConditionsChallengeProps` | `NumZombieConditionsToApply` |
| `PlantFullRow` | `PlantFullRowChallengeProps` | `NumPlantsInRowNeeded` |

我们现状：`ui/AdvancedTab.tsx` 有 6 个模板（ProtectThePlant / ApplyZombieConditions / DefeatZombiesOfType / MoldColony / SunBomb / 自定义空对象）+ 自由 JSON。**缺口**：上表 9 个"星级挑战"一个模板都没有；`DestroyGridItems` 的 `GridItemType` 枚举（pvsz2 UI：Gravestones / Dark Ages gravestones / Arena gravestones / Surfboards / Ice blocks / Stone blocks / Healer staffs）也没给。

另：`ProtectThePlantChallengeProperties` 的真实 shape ✅（`MustProtectCount` + `Plants[{GridX, GridY, PlantType, Level}]`），我们的模板写的是 `Level: 0`，真实文件是 `Level: -1`（-1 = 跟随玩家等级）。

### 3.5 计分模块（我们完全没有）

```jsonc
{ "aliases": ["LevelScoring"], "objclass": "LevelScoringModuleProperties",
  "objdata": { "PlantBonusMultiplier": 0, "PlantBonuses": [], "ScoringRulesType": "Rift", "StartingPlantfood": 0 } }
```
✅ 导出验证（pvsz2.ru，只有在"Reach a score"挑战开启时才注入，并同时注册 `RTID(LevelScoring@.)` 模块）。

### 3.6 草坪/场景对象（我们只有墓碑）

| objclass | key | 来源 | 证据 |
| --- | --- | --- | --- |
| `PiratePlankProperties` | `PlankRows: [1,2]` | 真实关卡 | ✅ 文件验证 |
| 潮汐起始列 / 退潮 / 传送门 / 格子上物件 | （对象名未验证） | pvsz2.ru `Lawn` 面板（`Tide starting column`、`Lanes with planks`、`Portal type`、`Select tiles`、`Lawn modifier`：Frozen / Noctarine aura / Endangered） | 🟡 UI 验证 |
| `GravestoneProperties` | `GravestoneCount` / `SpawnColumnStart` / `SpawnColumnEnd` | 我们已有 | ✅ |

### 3.7 关卡元数据（Gardendless 规范，✅ 文档验证）

顶层新增：
```jsonc
"Information": {
  "uuid": "c58a208a-...", "name": { "en": "SampleLevel", "zh-CN": "示例关卡" },
  "Author": "LMYY", "AuthorLink": "https://github.com/Gzh0821",
  "Introduction": { "en": "...", "zh-CN": "..." },
  "GameVersion": "0.1.1", "Version": "1.0",
  "CreatedAt": "2022-03-08", "UpdatedAt": "2022-03-08",
  "Difficulty": "Easy",        // Easy | Normal | Hard | Expert
  "Category": "Survival"
}
```
`LevelDefinition` 内新增：`NameMultiLanguage: { en, zh }`、`WritenBy`（**注意官方就是拼错的 `WritenBy`**，不是 `WrittenBy`）。

我们的 `ProjectMeta` 只有 `name/description/author/elmVersion`，没有 uuid / 版本 / 难度 / 分类 / 双语名——做关卡分发时必须补。

### 3.8 `PresetPlantList` 的细节

- pvsz2.ru 用 `SelectionMethod: "chooser"` + `PresetPlantList` 表达"必带植物"；
- Gardendless 真实文件用 `SelectionMethod: "preset"` + `PresetPlantList: [{ "Level": -1, "PlantType": "iceburg" }]`。
- 我们 `export.ts` 里 `SelectionMethod: sb.selectionMethod === 'preset' ? 'chooser' : sb.selectionMethod` —— 把 preset 改写成 chooser，**与 Gardendless 真实文件不一致**；且我们没写 `Level` 字段。⚠️ 需在游戏内实测哪种组合真正锁死卡槽。

### 3.9 关卡类型 / 模式（我们只做了 5 个迷你玩法）

pvsz2.ru 的 9 种关卡类型 ✅UI：Standard（顺选/预置）、Timed（存活到时间）、Vasebreaker、Conveyor、Bulb bowling（传送带打保龄球）、Zombot（冒险）、Beghouled（交换升级）、Cannon（海盗炮）。
对应模板 8 套 ✅UI。

我们已有：`BoosteramaModuleProperties` / `InvisighoulMinigameProperties` / `BowlingMinigameProperties` / `ColumnMinigameProperties` / `CowboyMinigameProperties` + Last Stand。
**缺**：Vasebreaker、Beghouled、Cannon、Zomboss。

### 3.10 其它已验证的小字段

| 位置 | key | 我们 |
| --- | --- | --- |
| `LevelDefinition` | `AddBonusStartingSun` / `GameFeaturesToUnlock` / `First*Reward*` / `NormalPresentTable` / `ShinyPresentTable` / `ForceToWorldMap` / `RepeatPlayForceToWorldMap` / `LevelNumber` / `ZombieLevel` / `GridItemLevel` / `PlantLevel` | 已有 ✅ |
| `LevelDefinition` | `Description` / `NameMultiLanguage` / `WritenBy` | 缺（见 3.7） |
| `InitialPlantProperties` | `InitialPlantPlacements[].Level`（-1 = 跟随玩家） | 缺 |
| `SeedBankProperties` | `PresetPlantList[].Level` | 缺 |
| 模块别名 | 真实关卡里出现 `ForzenPlantPlacement`（"Frozen" 拼错）作为 `InitialPlantProperties` 的 alias | 导入时按 alias 匹配才吃得到 |
| `SunDropperProperties` | `InitialSunDropDelay` / `SunCountdownBase` / `SunCountdownIncreasePerSun` / `SunCountdownMax` / `SunCountdownRange` —— pvsz2 把它做成 4 个可填框（`Sun falls every` / `First sun after` / `After each sun the interval grows by` / `Interval no longer than`） | 我们写死常量（2/4/0/4/0）✅ 需开放 |

---

## 4. 优先级改进表

价值 = 对"做出一关能玩、能在社区传播的关卡"的帮助；工作量 = 小时级（≤8h）/ 天级（1–3d）。排序：价值/工作量 降序。

| # | 功能 | 来源 | 价值 | 工作量 | 落点 |
| --- | --- | --- | --- | --- | --- |
| 1 | `ZombieCountdownFirstWaveSecs` 首波延迟（+ 现有 Waves 面板加一个数字框） | pvsz2.ru ✅ | 高 | 小时级 | core(`types.ts`/`export.ts`/`import.ts`) + ui(`WavesTab.tsx`) |
| 2 | 9 个星级挑战结构化模板（`StarChallenge*Props` 全套）+ `GridItemType` 枚举 | pvsz2.ru ✅ | 高 | 小时级 | ui(`AdvancedTab.tsx` 模板表) + core(`defaults.ts`/`export.ts`) |
| 3 | RTON **导入**（decode 接进导入流程 + 自动识别扩展名/魔数） | generator-levels ✅ | 高 | 小时级 | core(`rton.ts`/`import.ts`) + ui(`ExportTab.tsx`/`AdvancedTab.tsx`) |
| 4 | 僵尸/植物选择器加搜索框 + 世界分块计数 | 两站 ✅ | 高 | 小时级 | ui(`pickers.tsx`/`ReferenceTab.tsx`) |
| 5 | 校验补强：数字字段写成字符串、`WaveCount` 与 `Waves.length` 不符、`SelectionMethod` 与预设冲突、`@.` 组名归一化 | generator-levels/真实文件 ✅ | 高 | 小时级 | core(`validate.ts`/`import.ts`) |
| 6 | 5×9 草坪格子编辑器（初始植物/僵尸/场景物、墓碑列范围可视化） | 两站 ✅ | 高 | 天级 | 新增 `ui/BoardEditor.tsx` + 接 `InitialTab.tsx` |
| 7 | 关卡模板下拉（Normal / Last Stand / Conveyor / Vase / Zomboss / Beghouled / Cannon / Auto waves） | pvsz2.ru ✅ | 高 | 天级 | core(`defaults.ts` 新增 templates) + ui(`LevelTab.tsx`) |
| 8 | 逐波事件动作（风暴/冰风/潮汐/空降/死灵/RaidingParty 等，用"动作数组"重构 `Wave`） | pvsz2 UI 🟡 + 真实文件 ✅ | 高 | 天级 | core(`types.ts`/`export.ts`/`import.ts`) + ui(`WavesTab.tsx`) |
| 9 | 常驻 JSON 抽屉（顶栏 `{}`：随时 View / Copy / 下载） | pvsz2.ru ✅ | 中 | 小时级 | ui(`App.tsx`/新 `ui/CodeDrawer.tsx`) |
| 10 | `LevelScoringModuleProperties` + `ReachTheScore` 联动 | pvsz2.ru ✅ | 中 | 小时级 | core(`export.ts`) + ui(`AdvancedTab.tsx`) |
| 11 | 标签文案补"游戏默认值"注释（0 = ？、6–9s、1.5s…） | generator-levels ✅ | 中 | 小时级 | `i18n.ts` + 各 tab 的 label |
| 12 | 自定义阳光曲线开放（`InitialSunDropDelay`/`SunCountdown*`） | pvsz2 UI ✅ | 中 | 小时级 | core(`export.ts` 已有常量) + ui(`LevelTab.tsx`) |
| 13 | `DynamicPlantfood` 逐波能量豆数组 | 真实文件 ✅ | 中 | 小时级 | core + `WavesTab.tsx` |
| 14 | 关卡元数据块（uuid / 版本 / 难度 / 分类 / 双语名 / `WritenBy`） | Gardendless ✅ | 中 | 小时级 | core(`types.ts` ProjectMeta/`export.ts`/`import.ts`) |
| 15 | RTON 导出文件名规则提示（`egypt1.rton` = 地图+关号）与安装路径说明 | pvsz2.ru ✅ | 中 | 小时级 | ui(`ExportTab.tsx`/`HelpTab.tsx`) |
| 16 | `DynamicZombies` 多难度自动波组 | 真实文件 ✅ | 中 | 天级 | core(`types.ts` Escalation/`export.ts`) |
| 17 | 多关卡库（列表/命名/日期/删除/导入导出/丢失提醒） | pvsz2.ru ✅ | 中 | 天级 | core(`store.tsx`) + 新 `ui/LibraryTab.tsx` |
| 18 | 草坪对象：`PiratePlankProperties` / 潮汐起始列 / 传送门 | 真实文件 ✅ + pvsz2 UI 🟡 | 中 | 天级 | core(`reference.json` 阶段/`export.ts`) + 新 BoardEditor |
| 19 | 4 个新玩法：Vasebreaker / Beghouled / Cannon / Zomboss | pvsz2.ru ✅ | 中 | 天级 | core(`defaults.ts` 模板 + `export.ts`) + `LevelTab.tsx` |
| 20 | 随机关卡生成器（难度 + 波数 + 点数预算一键出关） | pvsz2.ru ✅ | 中 | 天级 | 新增 `core/generator.ts` + ui |
| 21 | 多语言界面 + 关卡名多语言 | 三站 ✅ | 低 | 小时级 | `i18n.ts`（已有中英） |
| 22 | 关卡订阅云同步 / 冲突三分支（覆盖/拉取/另存） | pvsz2.ru ✅ | 低 | 天级 | core(`store.tsx`) + 后端（可先不做） |

---

## 5. 给主 agent 的落地建议

**只做 5 件事，按顺序做，每件都能独立发版。**

### ① 把"首波延迟 + 逐波能量豆"补进波次模型
外站导出里 `ZombieCountdownFirstWaveSecs` 是必填项（pvsz2.ru 每次导出都带），我们现在完全没这个字段，做出来的关卡开局节奏只能靠默认。
改：
- `web/src/core/types.ts` — `WaveSettings` 加 `zombieCountdownFirstWaveSecs: number`；`Wave` 加 `dynamicPlantfood: number[]`
- `web/src/core/export.ts` — `waveManager` 里写 `ZombieCountdownFirstWaveSecs`；`waveObject()` 里条件写 `DynamicPlantfood`
- `web/src/core/import.ts` — 反向读回
- `web/src/ui/WavesTab.tsx` — Settings 卡加一个数字框
- `web/src/i18n.ts` — 文案

### ② 把 AdvancedTab 的挑战面板升级成"真实挑战目录"
我们已有 `StarChallengeModuleProperties` 的导出与 6 个模板，但缺 pvsz2.ru 里那 9 个星级挑战（`SunUsed` / `SunProduced` / `SunHoldout` / `KillZombies` / `PlantsLost` / `SimultaneousPlants` / `ReachTheScore` / `ZombieDistance` / `PlantFullRow` / `DestroyGridItems`），用户只能手写 JSON——这就是"高级模块"没人用的原因。
改：
- `web/src/ui/AdvancedTab.tsx` — `CHALLENGE_TEMPLATES` 扩充到 15 项，并给每项加 `GridItemType` 之类的下拉
- `web/src/core/defaults.ts` — 把模板表下沉到 core，便于单测与 CLI 复用
- `web/src/core/export.ts` — `ReachTheScore` 时同时注入 `LevelScoringModuleProperties`
- `web/src/core/core.test.ts` — 每个模板导出 → 导入 round-trip

### ③ 打通 RTON 双向
`web/src/core/rton.ts` 已有 decode+encode（617 行，含测试 `rton.test.ts`），但 UI 只有"导出 RTON"。用户拿到社区里的 `egypt5.rton` 打不开，这是最大的"能用但不能用"落差。
改：
- `web/src/core/import.ts` — 入口加魔数嗅探（`RTON`/`DONE`），先 `decodeRton` 再走 JSON 解析
- `web/src/ui/ExportTab.tsx` / `web/src/ui/AdvancedTab.tsx` — 导入按钮接受 `.rton`
- `web/src/core/platform.ts` — 桌面/安卓的文件选择已支持二进制，确认按 base64 传递路径
- `web/src/core/validate.ts` — 加一条"你导入的是 RTON，导出时是否也要 RTON"的提示

### ④ 初始布置改成 5×9 可点格子
现在 `InitialTab` 让用户填 `GridX/GridY`，是全网最笨的做法——两个外站都做成了点格子，而且 pvsz2.ru 还用它选墓碑列、木板车道、传送门。
改：
- 新增 `web/src/ui/BoardEditor.tsx`（受控组件：`cells` + `onPlace` + `onClear`，横 9 竖 5，行号/列号标尺，支持"随机行"标记）
- 接入 `web/src/ui/InitialTab.tsx`（植物/场景物/僵尸三种模式）
- 接入 `web/src/ui/WavesTab.tsx`（墓碑列范围、未来的波次事件落点）
- `web/src/styles.css` — 网格样式（已有 chip/cell 类可复用）

### ⑤ 校验层补齐"外站踩过的坑"
我们 `validate.ts` 现在 15 条左右，但把 generator-levels 那些真实毛病（数字被写成字符串、`WaveCount` 与实际波数不一致、`SelectionMethod` 与预设列表打架、导入后 alias 丢了）挡在导出之前，能省掉用户 80% 的"游戏里不生效"困惑。
改：
- `web/src/core/validate.ts` — 新增 6 条规则（含 `@.` 组名、`Row` 字符串、`PresetPlantList` 缺 `Level`、`NameMultiLanguage` 缺语言、RTON 往返后再校验）
- `web/src/core/import.ts` — alias 匹配表（含 `ForzenPlantPlacement` 这类拼写），未知对象进 `extraObjects` 而不是丢弃
- `web/src/i18n.ts` — 每条问题文案给"怎么修"
- `web/src/core/core.test.ts` — 用 `docs/research` 里的真实样例做 fixtures

---

## 附：本报告用到的验证方式

1. 打开 [en.pvsz2.ru/level-editor](https://en.pvsz2.ru/level-editor)，在"Defeat conditions"里勾选全部 13 个挑战，点底部 `View`，逐字抄录弹窗里的 JSON（即 3.4 与 3.5 的全部 key）。
2. 读该站点的编辑器界面字典 `/langs/en_le.js`（1015 条 label/提示），据此整理"功能清单"与"游戏默认值文案"。
3. 打开 [generator-levels.pages.dev](https://generator-levels.pages.dev/)，读 `Vista Previa` 面板里的 JSON（3.1 的 `WaveSpending*`、`MaxNextWaveHealthPercentage`，以及"字符串数字"这个坑）与 8 个标签页结构。
4. 读 [Gardendless 关卡文件规范](https://pvzge.com/en/guide/level/levelguide.html)（`Information` 块全文）与真实样例 [Banktheft_II.JSON](https://raw.githubusercontent.com/Gzh0821/pvzg_level/master/docs/official/PaulLiu/levels/Banktheft_II.JSON)（`DynamicZombies`、`DynamicPlantfood`、`RaidingPartyZombieSpawnerProps`、`PiratePlankProperties`、`ProtectThePlantChallengeProperties`、`WritenBy`、`NameMultiLanguage`、字符串 `Row`）。
5. 对照本仓库当前实现：`web/src/core/{types,export,import,validate,rton,defaults}.ts`、`web/src/ui/{AdvancedTab,WavesTab,InitialTab}.tsx`、`web/src/ui/nav.ts`。
6. 未验证项已用 🟡 / ⚠️ 标注（波次事件的具体 objclass 名、草坪潮汐/传送门对象名、`SelectionMethod: preset` 的真实语义）。
