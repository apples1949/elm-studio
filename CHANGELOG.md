# Changelog

本项目遵循 [Semantic Versioning](https://semver.org/lang/zh-CN/)。

## [1.4.0] — 2026-12-03

### 新增

- **游戏数据页（代号导入）**：直接读取游戏/改版的 `ZOMBIETYPES.json`、`PLANTTYPES.json`、
  `GRIDITEMTYPES.json`、`LEVELMODULES.json` 等定义文件（可多选 JSON，或直接选整个 `.zip` 数据包），
  把僵尸/植物/障碍物/模块代号合并进图鉴、选择器与「未知代号」校验；支持一键恢复内置数据。
- **内置游戏数据**：`web/src/data/gameCodex.json`（基础版：441 僵尸 / 182 植物 / 119 障碍物 /
  178 关卡模块 / 103 变体模块 / 52 解锁功能 / 2613 关卡的舞台统计）。
- **更多关卡键**：`VictoryModule`、`LossModule`、`LevelMutator`、`PerksDisabledInLevel`、
  `IsLevelOfTheDay`、`SuppressAccountUpgrades`、`SuppressDynamicTutorial`、`CompletionAchievement`、
  `IsVasebreaker`、`IsDangerRoom`、`FixedPlantLevel`、`DoMusicChanges`、`ShowZombieThreatAlerts`、
  `MainObjective`、`DraperPromo`、`FlickPowerupRightEdgeOffset`。
- 舞台选择器自动补上游戏数据里出现过的舞台（含出现次数）。

### 修正（依据 2613 个真实关卡的键值统计，见 `docs/level-keys.md`）

- **升级模块未注册**：`LevelEscalationModuleProperties` 现在按 vanilla 约定注册
  `RTID(LevelEscalationModule@CurrentLevel)`，别名改为 `LevelEscalationModule`。
- 别名对齐 vanilla：`FrozenPlantPlacement`（初始植物）、`FrozenZombiePlacement`（初始僵尸）、
  `ConveyorBelt`（传送带）、`WaveManagerProps`（波次管理器）。
- 墓碑波次动作别名改为 `WaveN{Gravestone}Event0`；16 种波次事件的 `kind` 改成与真实关卡一致的词
  （`Storm` / `DinoTime` / `RaidingParty` / `ModConveyor` / `TidalChange` / `ParachuteRain`…），
  导入同时兼容旧名与 `WaveNModConveyor0` 这类无 `Event` 的写法。

## [1.3.1] — 2026-12-03

### 修复

- **模块库导航项没有文字**：`nav.modules` 文案缺失，侧栏只剩一个拼图图标。
- 宽表格（传送带植物）会把滚动宽度传给整页，导致手机端整页横向滚动；给 `.table-wrap` 加 `contain: paint`。
- 表格里的数字输入框被压到约 18px 宽无法输入；表格内输入框最小宽度 58px。

### 改进

- **传送带编辑全面细化**（`卡槽与植物 → 传送带`）：
  - `ManualPacketSpawning` 手动放包开关；
  - **速度条件** `SpeedConditions` 多行（速度 / 最大同时包数）；
  - **掉落延迟条件** `DropDelayConditions` 多行（延迟秒数 / 最大包数）；
  - **逐植物参数**：等级、权重、最少/最多同屏包数、最小/最大权重系数、满额冷却秒数、最多投放、强制强化；
  - 「套用首行参数」一键同步、复制/删除植物行；
  - 卡片顶部实时显示本页校验结果。
- **传送带校验**：空植物列表、缺速度条件、重复植物、空代号、最少>最多、权重≤0、最小系数>最大系数、速度≤0、负延迟，全部在「检查结果」里按严重级别提示。

## [1.3.0] — 2026-12-02

### 新增

- **模块库（新标签页）**：把社区代码库逐类拆成可添加的模块。
  - **42 个关卡模式**：一键把 `RTID(alias@group)` 注册进 `LevelDefinition.Modules`，已注册状态可见。
  - **48 个模块对象**：来自《pvz2代码大全》的关卡设置模板（挑战/目标、卡槽、棋盘、僵尸药水、舞台…），
    加入后以**字段表单**编辑，支持 JSON 视图。
  - **16 种波次事件**：在模块库里选波次直接插入。
- **字段级中文标注**：新增 `tools/extract_annotated_spec.py` 解析《pvz代码（已完整）》，
  提取 106 个模块中文名 + 100 条字段说明；参数表单的标签使用中文（列/行/组间间隔/阳光上限…）。
- **参数表单 `ParamForm`**：布尔→开关、数字→数字框、字符串→文本框、数组/对象→JSON 子编辑器；
  波次事件与「保留对象」都改用表单编辑（可切 JSON）。
- 模块 RTID 在中文界面显示中文名（`模块名（RTID）`）。

## [1.2.0] — 2026-12-02

### 新增

- **波次事件（16 种动作）**：沙尘暴/暴风雪、海盗登船、修改传送带、小鬼雨、生成障碍物、障碍物出僵尸、
  涨潮/退潮、退潮出僵尸、冰风、空降僵尸、阳光掉落、恐龙事件、时空裂缝、僵尸突然出现、仓鼠球，外加自定义事件。
  事件对象与 `WaveManagerProperties.Waves` 的动作引用一一对应（`WaveN{Kind}Event{i}`），可 JSON 编辑。
- **逐波附加字段**：`ForcedCondition.Condition`（强制僵尸状态）、`NotificationEvents`（音乐/音效代码）。
- **障碍物（GridItem）目录**：79 个障碍物代码（来自社区《障碍物代码》，含中文名/备注/未使用标记），
  接入初始场景物、墓碑类型（`GravestonePool.Type`）、`DestroyGridItems` 目标模板与图鉴新标签页。
- **状态代码目录**：65 个僵尸状态 + 植物/障碍物状态（来自《代码收录v4.1》），图鉴新标签页 + 强制状态下拉。
- **自定义僵尸**：按《天黑僵尸代码》模板一键追加 `ZombieType` + `ZombiePropertySheet` 对象对。
- **棋盘模块**：能量瓷砖（`PowerTileProperties` 连线组，Far Future）、海盗甲板（`PiratePlankProperties`）、
  矿车与轨道（`RailcartProperties`）、僵尸获胜位置（`ZombiesAteYourBrainsProperties`）、8 位节拍（`MusicalJamProperties`）。
- **目标挑战补充**：`StarChallengeBeatTheLevelProps`、`StarChallengeSaveMowersProps`（对象形式）。
- **宽松 JSON 解析**：支持带 `#` / `//` 注释、尾随逗号、裸键的社区关卡文件（Timesair / Gardendless 风格）。
- **关卡键**：`GameOverDialogShowBrain`。
- **5×9 棋盘编辑器**：初始布置改为点击格子放置（植物/场景物/僵尸），下方保留列表精确编辑。

## [1.1.0] — 2026-12-02

### 新增

- **RTON 支持**：可直接导入 PvZ2 `.rton` 二进制关卡（自动识别、支持 zlib 包装），并可导出实验性 `.rton`。
  解码器移植自 [Twinning](https://github.com/twinstar6980/Twinning)（GPL-3.0）。
- **中文名称**：僵尸、植物、舞台、小推车、掉落表、解锁功能、奖励参数都有中文名，
  代号图鉴与选择器优先显示中文（来源：社区代码大全 `pvz2代码大全`，见 `docs/zh-names.md`）。
- **高级模块页**：目标挑战（StarChallengeModule）模板与 JSON 编辑、额外模块注册（`extraModules`）。
- **保留对象**：导入真实模组关卡时，未建模的对象（目标、花瓶、事件、僵尸类型等）原样保留并重新导出，
  再加上未识别的 `LevelDefinition.Modules` 注册，打开-保存不再丢功能。
- **关卡设置扩展**：剧情文本（首通/重玩 开场/结场）、`ForceNextLevel`、`LevelPowerupSet`、
  跳过结算、退出不保存、禁止购买能量豆、禁用强化、禁止天降阳光、植物冷却倍率、难度规则、
  小游戏模块（Boosterama / Invisighoul / 保龄球 / Column / Not OK Corral）。
- **传送带细节**：每株植物的 Weight / MaxCount / MaxCountCooldownSeconds / MaxWeightFactor / MaxDelivered / ForceBoosted。
- 安卓/桌面外壳改为**按字节打开文件**（base64 桥），支持 `.rton` 与二进制导出。
- 新增 8 项 RTON 单元测试（手工构造字节流、混合类型、引用、Unicode、截断检测、源码往返）。
- 依据在线编辑器调研（`docs/research/online-editors.md`）补齐：
  - `ZombieCountdownFirstWaveSecs`（首波延迟）、`WaveSpendingPoints` / `WaveSpendingPointIncrement`（自动波点数）、
    逐波 `DynamicPlantfood`、`DynamicZombies` 多难度自动波组。
  - `LevelScoringModuleProperties` 计分模块（与「达到分数」目标联动）。
  - `NameMultiLanguage`（中/英关卡名）、`WrittenBy`、`LevelUUID` 元数据。
  - 17 个目标挑战模板（`StarChallengeSunUsedProps`、`StarChallengeTargetScoreProps`、`StarChallengeKillZombiesInTimeProps`、
    `DestroyGridItemsChallengeProps`、`SaveMowers` 模块引用等），模板下沉到 `web/src/core/challenges.ts`。
  - 种子包 `SelectionMethod: preset` 不再被改写为 chooser；`PresetPlantList`、初始植物放置写出 `Level: -1`（跟随玩家等级）。
  - 校验新增 5 条（预设/白名单为空、计分无得分目标、双语名缺失、Not OK Corral 提示语等）。

### 变更

- 许可证由 MIT 改为 **GPL-3.0-or-later**（RTON 移植自 GPL-3.0 的 Twinning），并新增
  `THIRD_PARTY_NOTICES.md`。
- ELM 兼容性：`AddBonusStartingSun` 仅在为 false 时写出（与 ELM 输出一致）。

## [1.0.0] — 2026-12-02

首个版本。

### 新增

- **网页版**（GitHub Pages）/ **Windows 电脑版**（.NET 10 + WebView2 单文件 exe）/
  **安卓版**（WebView APK，无 Gradle 构建）共用同一份前端。
- 波次编辑器：逐波添加僵尸、指定行或随机行、能量豆、墓碑波、备注、复制/删除波次。
- 按 ELM `Codenames` 表的点数成本实时统计每波与全关点数，并对照预算条。
- 关卡设置：初始阳光/能量豆、等级、音乐、舞台、小推车、阳光掉落、奖励与礼盒表、
  资源组、解锁功能、墓碑模块、Last Stand、世界地图/传送门开关。
- 卡槽：自选 / 白名单 / 黑名单 / 固定预设，以及传送带卡槽。
- 初始布置：植物、场景物、僵尸的 GridX/GridY 预放置。
- 代号图鉴：382 个僵尸（名称/代号/点数/分类）、195 种植物、50 个舞台模块，点击复制。
- 导出 ELM 兼容 Level Code（紧凑/格式化），导入解析（支持表格复制出的带引号、带 `=` 形式）。
- 校验面板：空波次、未知代号、旗标间隔、点数超支、代码长度等。
- 中英双语、深色/浅色主题、手机端自适应、自动保存、撤销/重做。
- 12 项核心单元测试（导出结构、导入回环、点数、校验）。
- GitHub Actions：三平台构建 + 打 tag 自动发布 Release。

### 参考数据

- 来源于 ELM 表格 `ELM _ Ver-10.3（副本）.xlsx`（VNL v11.5）。
- 关卡对象格式参考 [blazingzephyr/level-editor](https://github.com/blazingzephyr/level-editor)。
