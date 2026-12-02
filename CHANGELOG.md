# Changelog

本项目遵循 [Semantic Versioning](https://semver.org/lang/zh-CN/)。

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
