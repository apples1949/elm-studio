<div align="center">

# ELM Studio · PvZ2 关卡工坊

**一个跨平台的《植物大战僵尸 2》关卡编辑器 —— 网页 / 电脑 / 安卓共用同一套核心**

[网页版](https://apples1949.github.io/elm-studio/) · [下载](https://github.com/apples1949/elm-studio/releases) · [关卡格式](docs/level-format.md) · [更新日志](CHANGELOG.md)

[![license](https://img.shields.io/badge/license-GPL--3.0-5bd35a.svg)](LICENSE)
[![version](https://img.shields.io/badge/version-1.4.0-58a6ff.svg)](CHANGELOG.md)

<img src="docs/preview-desktop.png" alt="ELM Studio 桌面版" width="100%"/>

</div>

---

## 这是什么

ELM Studio 依据两份资料实现：

1. **ELM (Easy Level Maker) 表格** `ELM _ Ver-10.3（副本）.xlsx` —— 僵尸代号、波次点数、舞台模块、植物池等参考数据都从这份表格里提取（见 `tools/extract_reference.py`）。
2. **[blazingzephyr/level-editor](https://github.com/blazingzephyr/level-editor)** —— 关卡 JSON 的对象结构（`LevelDefinition` / `WaveManagerProperties` / `SpawnZombiesJitteredWaveActionProps` …）以此为准。

它把表格里"手填一格一格公式"的流程，变成一个真正的编辑器：可视化编排波次、按点数给僵尸算成本、自动生成可粘贴回 ELM（或直接写进模组 leveldef）的 **Level Code JSON**。

| 平台 | 形态 | 说明 |
| --- | --- | --- |
| 🌐 **网页版** | 静态站点 | 托管在 GitHub Pages，无需安装，数据存在浏览器本地 |
| 🖥️ **电脑版** | Windows 单文件 exe（约 48 MB） | .NET + WebView2 原生窗口，带菜单、文件打开/保存对话框（JSON / RTON） |
| 📱 **安卓版** | APK（约 0.14 MB） | WebView 外壳，保存到系统「下载」目录，支持文件选择导入（含 .rton） |

三个平台运行的是**同一份前端构建产物**，功能完全一致。

---

## 功能

- **波次编辑** —— 逐波添加僵尸（380+ 代号，按世界/分类分组）、指定行或随机行、能量豆、墓碑波、备注；实时统计每波点数与总数。
- **点数预算** —— 按 Codenames 表的 `WavePointCost`（×100）计算，超出预算会高亮提示。
- **关卡设置** —— 初始阳光 / 能量豆、植物等级、音乐类型、舞台、小推车、阳光掉落、奖励与礼盒表、资源组、解锁功能、墓碑模块、坚不可摧（Last Stand）、各类开关。
- **卡槽与植物** —— 自选 / 白名单 / 黑名单 / 固定预设，另有传送带卡槽（Conveyor）与植物顺序。
- **初始布置** —— 5×9 棋盘点击放置植物 / 场景物 / 僵尸，或列表精确编辑；另有能量瓷砖连线组。
- **代号图鉴** —— 全部僵尸（中文名 / 代号 / 点数 / 分类）、植物、舞台模块，点击即复制代号；中文名来自社区代码大全。
- **导出 / 导入** —— 一键生成 ELM 兼容的 Level Code（紧凑或格式化），支持把已有代码粘回来解析（含从 Google 表格复制出的带引号、带 `=` 的形式、带 `#`/`//` 注释与尾随逗号的社区文件）；**可直接读取 PvZ2 `.rton` 二进制关卡**，也能导出实验性 `.rton`。
- **波次事件** —— 16 种动作（沙尘暴/暴风雪、海盗登船、小鬼雨、涨潮退潮、冰风、空降、恐龙、时空裂缝、仓鼠球、修改传送带…），
  每个事件与波次动作列表自动连线；支持强制僵尸状态（`ForcedCondition`）与音乐通知事件。
- **障碍物与状态代码** —— 79 个障碍物（中文名/备注）接入初始场景物、墓碑类型与「摧毁场景物」目标；
  65 个僵尸状态代码用于强制状态与目标条件，图鉴新增两个标签页。
- **棋盘模块** —— 能量瓷砖（连线组）、海盗甲板、矿车/轨道、僵尸获胜位置、8 位节拍；**自定义僵尸**模板（ZombieType + 属性表）。
- **模块库** —— 把社区代码库逐类拆开：**42 个关卡模式**（注册进模块表）、**48 个模块对象**（字段表单编辑）、
  **16 种波次事件**、**79 个障碍物**、**65 个状态代码**；字段标签有中文说明。
- **游戏数据导入** —— 直接读取游戏（或 ECLISE/GT 改版）的 `ZOMBIETYPES.json` / `PLANTTYPES.json` /
  `GRIDITEMTYPES.json` / `LEVELMODULES.json` 或整个 `.zip` 数据包，导入代号喂给图鉴/选择器/校验；
  内置基础版数据（441 僵尸 / 182 植物 / 119 障碍物 / 178 关卡模块 / 2613 关卡的舞台统计）。
- **高级模块** —— 19 个目标挑战模板（阳光上限 / 限时击杀 / 摧毁场景物 / 保住小推车…）+ JSON 编辑、计分模块、多难度自动波、额外模块注册，以及**保留对象**：导入真实模组关卡时，编辑器不认识的对象（目标、花瓶、事件、僵尸类型…）原样保留并重新导出，不会丢模块。
- **波次节奏** —— 首波延迟、自动波点数与递增、逐波 `DynamicPlantfood`、`DynamicZombies` 分难度配置。
- **元数据** —— 中/英双语关卡名（`NameMultiLanguage`）、作者（`WrittenBy`）。
- **校验** —— 空波次、未知代号、旗标间隔、点数超支、代码长度等检查。
- **其他** —— 自动保存到 localStorage、撤销/重做、中英双语、深色/浅色主题、手机端自适应。

<div align="center">
<img src="docs/preview-web-waves.png" alt="波次编辑" width="49%"/>
<img src="docs/preview-mobile.png" alt="手机端" width="49%"/>
</div>

<div align="center">
<img src="docs/preview-events.png" alt="波次事件" width="49%"/>
<img src="docs/preview-codex.png" alt="中文代号图鉴" width="49%"/>
</div>

<div align="center">
<img src="docs/preview-conveyor.png" alt="传送带细化设置与校验" width="49%"/>
</div>

---

## 下载与安装

### 网页版

直接打开 <https://apples1949.github.io/elm-studio/>（也可挂在任意静态服务器上，`dist/` 目录整体上传即可）。

### 电脑版（Windows 10/11 x64）

从 [Releases](https://github.com/apples1949/elm-studio/releases) 下载：

- `ELM-Studio-x.y.z-win-x64.zip` —— 解压后双击 `ElmStudio.exe`，绿色免安装；
- 单文件 exe 已内嵌网页资源，**不需要安装 Node/浏览器**；
- 需要系统自带的 **WebView2 运行时**（Windows 10 1803+ / 11 默认已安装；缺失时程序会提示下载地址）。

### 安卓版

下载 `ELM-Studio-x.y.z.apk` 安装（需允许「安装未知来源应用」）。最低 Android 8.0（API 26）。

- 导出的 `.json` 保存在系统 **下载/Download** 目录；
- 「打开文件」会调用系统文件选择器。

---

## 从源码构建

环境：Node 18+，Windows 上还需要 .NET 10 SDK（电脑版）与便携 Android 工具链（安卓版）。

```bash
git clone https://github.com/apples1949/elm-studio.git
cd elm-studio
npm install

npm run dev        # 开发服务器 http://127.0.0.1:5173
npm run build      # 生产构建 -> dist/
npm test           # 核心逻辑单元测试（12 项）
```

### 电脑版

```powershell
pwsh -File tools/build-desktop.ps1
# 产物: build/desktop/ElmStudio.exe 与 build/ELM-Studio-<ver>-win-x64.zip
```

### 安卓版

```powershell
# 一次性：下载 JDK 17 + Android SDK 34 到 .toolchain/（约 500 MB）
pwsh -File tools/setup-android-toolchain.ps1

# 每次构建：aapt2 -> javac -> d8 -> zipalign -> apksigner（无 Gradle）
pwsh -File tools/build-android.ps1
# 产物: build/android/ELM-Studio-<ver>.apk
```

> 安卓构建刻意不依赖 Gradle：清单/资源用 `aapt2` 编译链接，Java 用 `javac`，再用 `d8` 生成 dex，`zipalign` + `apksigner` 签名。整个流程 10 秒内完成。
>
> 仓库里的 `android/elm-studio.keystore` 是**公开的签名密钥**（口令 `elmstudio`），用于让任何人复现出可覆盖安装的同签名 APK；它不用于上架应用商店。

---

## 重新生成参考数据

`web/src/data/reference.json`（约 200 KB）由脚本从 ELM 表格生成：

```bash
python tools/extract_reference.py "C:/path/to/ELM _ Ver-10.3（副本）.xlsx"
```

脚本会提取：

| 数据 | 来源工作表 | 数量 |
| --- | --- | --- |
| 僵尸代号 / 名称 / 点数 / 分类 | `Codenames` | 382 |
| 植物代号 | `Dictionary` | 195 |
| 舞台模块（含 `objdata` 资源组） | `Clipboard-Events` | 50 |
| 小推车模块 | `Dictionary` | 14 |
| 礼盒表 / 解锁功能 / 奖励参数 | `Dictionary` | — |
| 中文名（僵尸 / 植物 / 舞台 / 设置项） | `pvz2代码大全`（社区代码大全）+ 两册大百科抽查 | 见 [docs/zh-names.md](docs/zh-names.md) |
| 模块名 / 字段说明（106 + 100 条） | `pvz代码（已完整）` 逐字段注释 | `tools/extract_annotated_spec.py` |
| 关卡模式 / 关卡设置（42 + 48） | `pvz2代码大全` 的「关卡模式/关卡设置」块 | `tools/extract_module_library.py` |
| 游戏代号（僵尸/植物/障碍物/模块/礼盒…） | 游戏数据包的根目录 JSON | `tools/extract_game_codex.py` → `gameCodex.json` |
| 关卡键值/别名统计 | `LEVELS/*.json` 2613 关 | `tools/analyze_levels.py` / `extract_module_alias_map.py` |

ELM 版本升级后重跑一次即可，无需改代码。中文名用：

```bash
python tools/extract_zh_names.py "C:/Users/apples1949/Downloads/pvz2代码大全.json"
```

---

## 关卡代码格式

导出的结构与 ELM 生成的 `Level Code` 一致（`{"#comment": …, "#zombies": …, "objects": [...], "version": 1}`），
`objects` 里是该关卡的完整定义：

```
LevelDefinition          —— 名称、阳光、模块清单、舞台、掉落、奖励
<Stage>StageProperties   —— 舞台资源组（来自参考数据）
SeedBankProperties       —— 卡槽：预设 / 白名单 / 黑名单
ConveyorSeedBankProperties —— 传送带卡槽
GravestoneProperties     —— 墓碑模块
InitialPlant/GridItem/ZombieProperties —— 初始布置
LevelEscalationModuleProperties —— 旗数、僵尸池、点数
WaveManagerModuleProperties + WaveManagerProperties —— 波次管理
SpawnZombiesJitteredWaveActionProps × N —— 每一波的僵尸
SpawnGravestonesWaveActionProps —— 墓碑波（可选）
```

详见 [docs/level-format.md](docs/level-format.md)。

---

## 项目结构

```
elm-studio/
├─ web/                  # 前端源码（React + TypeScript + Vite）
│  ├─ src/core/          # 数据模型、导出/导入、点数、校验（纯函数，可单测）
│  ├─ src/ui/            # 界面组件与各标签页
│  └─ src/data/          # 由表格生成的 reference.json
├─ desktop/              # Windows 外壳（.NET 10 + WebView2）
├─ android/              # 安卓外壳（Java WebView + aapt2/d8 构建）
├─ tools/                # 参考数据提取、图标生成、三平台构建脚本
├─ docs/                 # 截图、关卡格式、真实关卡键值分析(level-keys.md)、中文名、调研、CI 模板
└─ tools/                # 参考数据提取、图标、三平台构建 + 发布脚本
```

---

## 维护与发布

仓库本身就是标准的 git 项目，用电脑上的 git 即可维护：

```powershell
# 1) 网页版：构建并推送到 apples1949.github.io 仓库的 elm-studio/ 子目录
pwsh -File tools/deploy-pages.ps1

# 2) 三平台打包 + 打 tag + 创建 GitHub Release（exe/zip/apk/web）
pwsh -File tools/release.ps1

# 3) 平常提交
git add -A
git commit -m "feat: ..."
git push origin main
```

- `tools/release.ps1` 通过 `git credential` 里已保存的凭据调用 GitHub REST API，无需额外填 token。
- 想换一个仓库？`git remote set-url origin <新仓库地址>` 后推送并重跑发布脚本即可。
- **可选 CI**：`docs/ci/build.yml` 是一份 GitHub Actions 工作流（三平台构建 + tag 自动发版）。
  由于 GitHub 要求推送 `.github/workflows/**` 的令牌具备 `workflow` 权限，若你的 token 没有该权限，
  可以在网页端 *Add file → Create new file* 粘贴该文件，或给 token 勾上 `workflow` 后推送。

---

## 参考与调研

- [docs/level-format.md](docs/level-format.md) —— 关卡 JSON 对象与 RTON 二进制布局
- [docs/zh-names.md](docs/zh-names.md) —— 中文名来源与覆盖率
- [docs/level-keys.md](docs/level-keys.md) —— 2613 个真实关卡的键值/模块别名统计与修正记录
- [docs/research/online-editors.md](docs/research/online-editors.md) —— 对 [pvsz2.ru/level-editor](https://en.pvsz2.ru/level-editor)、
  [generator-levels.pages.dev](https://generator-levels.pages.dev/) 与 Gardendless 关卡规范的调研与差距分析

## 已知限制

- 关卡代码的**旗标波由 `FlagWaveInterval` 决定**（每 N 波一旗），不支持"第 3、7 波是旗标"这种非等距旗标——这是游戏格式本身的限制。
- ELM 表格里的**目标（Objectives）、彩陶/皮纳塔、Boss 特殊模块**等高级功能暂未图形化；可用「初始布置 / 资源组 / 额外模块」手工补，或用 ELM 表格生成后导入再导出。
- 移动端编辑体验以查看与小改为目标，复杂编排建议用电脑版。
- 逐波**事件动作**（风暴 / 潮汐 / 空降 / Raiding Party 等）尚未图形化：目前可用「高级模块」的保留对象或原始 JSON 补；
  `DynamicPlantfood`、`DynamicZombies`、首波延迟已支持。
- 初始布置目前是列表编辑，5×9 棋盘拖放编辑器在路线图中。
- `.rton` 导出为实验性功能；导入已对真实社区关卡（PirateStage / 18 波 / 80 僵尸）验证过保留对象。

---

## 许可与致谢

- 代码：**GNU GPL v3.0 or later**（见 [LICENSE](LICENSE)）。原因：RTON 编解码器移植自
  [Twinning](https://github.com/twinstar6980/Twinning)（GPL-3.0），详见
  [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
- 关卡数据与格式：[blazingzephyr/level-editor](https://github.com/blazingzephyr/level-editor)（MIT）、
  ELM (Easy Level Maker) 表格、社区代码大全与 PvZ2 模组社区。
- 本项目为第三方工具，与 EA / PopCap 无关。

<details>
<summary><b>English</b></summary>

**ELM Studio** is an unofficial, open-source Plants vs. Zombies 2 level editor that runs as a
static website, a small Windows desktop app (.NET + WebView2) and an Android WebView app —
all from one shared TypeScript core.

It implements the level JSON object graph used by ELM (Easy Level Maker) and
[blazingzephyr/level-editor](https://github.com/blazingzephyr/level-editor): wave editing with
per-zombie spawn rows, point-cost accounting from the Codenames table, seed-bank include/exclude
lists, stage modules, initial placements, and a validated export that can be pasted back into ELM
or written straight into a mod leveldef.

* Web: <https://apples1949.github.io/elm-studio/>
* Releases (exe + apk): <https://github.com/apples1949/elm-studio/releases>
* Import: ELM level-code JSON **and PvZ2 `.rton` binaries** (RTON decoder ported from Twinning)
* Chinese display names for zombies/plants/stages/settings, extracted from the community code compendium
* Preserves unknown level objects on import so real modded levels survive a round trip
* Build: `npm install && npm run build`; `pwsh tools/build-desktop.ps1`; `pwsh tools/setup-android-toolchain.ps1 && pwsh tools/build-android.ps1`
* Tests: `npm test`
* License: GPL-3.0-or-later (RTON code derives from Twinning).

</details>
