# Changelog

本项目遵循 [Semantic Versioning](https://semver.org/lang/zh-CN/)。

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
