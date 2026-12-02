# 第三方声明 / Third-party notices

ELM Studio（本仓库）整体以 **GNU General Public License v3.0 or later** 发布，
见 [LICENSE](LICENSE)。这不只是因为偏好：RTON 解码器是 Twinning（GPL-3.0）的
TypeScript 移植，GPL 的传染性要求包含它的分发整体遵循 GPL。

## 代码

| 项目 | 许可 | 用在本项目的哪里 |
| --- | --- | --- |
| [twinstar6980/Twinning](https://github.com/twinstar6980/Twinning) | GPL-3.0 | `web/src/core/rton.ts` 的 RTON 解码/编码实现移植自其 `module/script/src/support/popcap/reflection_object_notation/decode_lenient.ts` 与 `module/kernel/.../reflection_object_notation/*.cppm` |
| [blazingzephyr/level-editor](https://github.com/blazingzephyr/level-editor) | MIT | 关卡 JSON 对象结构（`saveJson`）、编辑器交互参考 |
| React / React DOM | MIT | UI |
| Vite / TypeScript / Vitest | MIT / Apache-2.0 | 构建与测试 |
| Microsoft.Web.WebView2 | Microsoft 许可 | 桌面外壳 |
| Android SDK / JDK | 各自许可 | 安卓构建（不随源码分发） |

## 数据

| 来源 | 说明 |
| --- | --- |
| ELM (Easy Level Maker) 工作表 | 僵尸代号/点数/植物池/舞台模块等 `web/src/data/reference.json`，作者 Ender 及 ELM 社区 |
| `pvz2代码大全`（社区代码大全） | 中文名映射 `web/src/data/zh.json`，由 `tools/extract_zh_names.py` 解析 |
| `上册2024.2.pdf` / `大百科6 下册 202506.pdf` | 中文名比对（扫描件，无文字层），仅用于人工抽查 |

## 商标

Plants vs. Zombies 2 及其素材为 Electronic Arts Inc. 的商标/版权财产。
本项目是非官方第三方工具，与 EA / PopCap 无关，不包含任何游戏本体资源。
