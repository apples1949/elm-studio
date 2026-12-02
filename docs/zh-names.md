# 中文显示名数据（zh.json）

代码库（Codex / 图鉴）界面需要中文显示名。本目录的数据由脚本 `tools/extract_zh_names.py`
从社区代码大全中自动抽取，并用一张显式的**人工回退表**补齐代码大全确实没有收录的代号。

| 项 | 值 |
| --- | --- |
| 生成脚本 | [`tools/extract_zh_names.py`](../tools/extract_zh_names.py) |
| 产物 | [`web/src/data/zh.json`](../web/src/data/zh.json)（约 34 KB，`json.load` 校验通过） |
| 代号清单 | [`web/src/data/reference.json`](../web/src/data/reference.json)（382 僵尸 / 195 植物 / 32 世界 / 50 关卡模块 / 14 推车 / 2 奖励表 / 20 功能 / 109 奖励参数） |
| 主数据源 | `C:\Users\apples1949\Downloads\pvz2代码大全.json`（社区代码大全，UTF-8 纯文本，13652 行） |

> `zh.json` 是**生成物**，请勿手工编辑；改译名请改脚本里的 `SECTION_ZH` / `STAGE_ZH` /
> `FALLBACK_ZH` 等映射后再重新生成。

---

## 1. 产物结构

```jsonc
{
  "source":       "pvz2代码大全 (community code compendium) + curated FALLBACK_ZH",
  "zombies":      { "<codename>": "<中文名>", ... },   // 300 条，来自代码大全解析
  "plants":       { "<codename>": "<中文名>", ... },   // 135 条，来自代码大全解析
  "sections":     { "<world>": "<世界中文名>", ... },  // 32，键与 reference.sections 对齐
  "stages":       { "<StageModule>": "<场景中文名>", ... }, // 50 + 4 个历史键
  "mowers":       { "<MowerType>": "<推车中文名>", ... },   // 14
  "loot":         { "<table>": "...", ... },                // 2 + 4 个历史键
  "features":     { "<feature_id>": "...", ... },           // 20 + 2 个历史键
  "rewardParams": { "<reward_id>": "...", ... },            // 109 + 1 个历史键
  "codexWorlds":  ["古埃及", "海盗港湾", ...],              // 38，代码大全里的章节标题
  "fallbacks": {
    "zombies": { "<codename>": "<中文名>", ... },           // 82 条人工策展
    "plants":  { "<codename>": "<中文名>", ... }            // 60 条人工策展
  }
}
```

要点：

* **`zombies` / `plants` 只放代码大全解析出来的名字**；`fallbacks` 单独存放人工策展的名字，
  两者**不重叠**（脚本会强制剔除重复项），消费方可以自由选择合并或分开显示。
* 各 map 的键是代号（codename），与 `reference.json` 中的代号一致；`reference.json` 里没有的
  代号一律忽略，回退表里写错/过期的代号会在运行时打印告警。
* `stages` / `loot` / `features` / `rewardParams` 比 `reference.json` 略多几条，是为了保持旧版本
  键名稳定（向后兼容），不影响新数据。

---

## 2. 数据来源

| # | 来源 | 用途 | 说明 |
| --- | --- | --- | --- |
| 1 | `pvz2代码大全.json` | **主数据源** | 社区整理的"代码大全"，本质是纯文本（扩展名是 `.json`）。含僵尸/植物/场景/推车/物品等分节表，行格式为 `中文名 (XX)(XX)codename` |
| 2 | `web/src/data/reference.json` | 代号白名单 | 用来判断"哪些代号需要中文名"，同时提供世界/场景/推车/功能/奖励参数键名 |
| 3 | `上册2024.2.pdf` | **仅人工抽查** | 302 页扫描版大百科 |
| 4 | `大百科6 下册 202506.pdf` | **仅人工抽查** | 314 页扫描版大百科 |
| 5 | 脚本内 `FALLBACK_ZH` | 人工策展回退 | 见第 5 节 |

补充参考（用于回退表的译名核对）：

* 哔哩哔哩 wiki《植物大战僵尸2国际版：所有植物》<https://wiki.biligame.com/pvzz/图鉴：植物（PvZ2i）>
* 百度百科《植物大战僵尸2僵尸图鉴》<https://baike.baidu.com/item/植物大战僵尸2僵尸图鉴/64026631>
* 萌娘百科《植物大战僵尸2/建议译名表》<https://zh.moegirl.org.cn/植物大战僵尸2/建议译名表>

### 关于两本 PDF

任务说明里把这两本 PDF 描述为"纯图片扫描件"，**实测并不完全成立**：它们确实是整页扫描图，
但 PDF 里仍带有一层可提取文本——用 `pypdf` 抽取可得到 `上册2024.2.pdf` 约 21.6 万字符、
`大百科6 下册 202506.pdf` 约 20.4 万字符的中文词条标签（每页约 700 字，正文说明文字居多）。

即便如此，本流水线**不解析 PDF**，原因是：

1. 版式噪声大（分栏、页眉、图注混排），解析规则会很脆；
2. 会给仓库脚本引入 `pypdf` 依赖，而流水线本应只依赖标准库；
3. 中文名以代码大全为准即可，PDF 只承担"抽查/纠错"的角色。

因此这两本 PDF **只用于人工抽查**：第 5 节 `FALLBACK_ZH` 里古罗马、Z公司、巡演团（马戏团）
等家族的名字，就是拿大百科的词条名逐个核对过的（例：`Gladiator Gargantuar → 角斗士巨人僵尸`、
`Healer Zombie → 医师僵尸`、`Carnie Cannon → 巡演团加农炮`、`ZCorp New Hire → 僵司新雇员`）。

---

## 3. 解析规则

脚本对代码大全逐行做三遍扫描，规则按优先级排列：

| # | 规则 | 例子 | 结果 |
| --- | --- | --- | --- |
| R1 | 行尾 `codename` + 前面的 `(XX)`/`(XX)(XX)` 字节标记 | `木乃伊普通僵尸 (05)(05)mummy` | `mummy → 木乃伊普通僵尸` |
| R2 | 丢弃括号别名，只留首个主名 | `回旋花(回旋镖射手) (0A)bloomerang` | `回旋花` |
| R3 | 分段名合并上一行主语（`(N部分)`/`(N块)`/`(N冰块)`/`(带铁块)` 等备注） | `骆驼牌僵尸(2部分) … camel_segment`<br>`(3部分) … camel_onehump` | `骆驼牌僵尸（2部分）`<br>`骆驼牌僵尸（3部分）` |
| R4 | 支持数字开头的名字（不能被当成别名/标记去掉） | `8位普通僵尸 (0D)(0D)eighties_8bit` | `8位普通僵尸` |
| R5 | 代号紧贴名字、中间没有空格 | `闪电薄荷filamint` | `filamint → 闪电薄荷` |
| R6 | 名称/代号/序号三列的老版植物表（末列是数字） | `火鸡投手 turkeypult 42` | `turkeypult → 火鸡投手` |
| R7 | 名称在**上一行**、本行只有标记+代号 | `(2块) … birthday_troglobite_2block` | `生日穴居僵尸（2块）` |
| R8 | 反向行 `代号中文名`（只在前三遍没命中时兜底） | `ra太阳神僵尸` | `ra → 太阳神僵尸` |
| R9 | 去掉名字里的拉丁词（社区表里常混英文） | `battlez僵尸鸡 chicken_battlez` | `僵尸鸡` |
| R10 | 点号分隔的单字拼回一个词 | `阿.开.木.木.(自主式弹射发射体) (04)akee` | `阿开木木` |
| R11 | 去掉圈码/符号噪声（①…⑩、※） | `电磁脉冲黄桃① (05)empea` | `电磁脉冲黄桃` |
| R12 | 常见错字归一（代码大全把"铁桶"写成"铁通"很常见） | `木乃伊铁通僵尸 … mummy_armor2` | `木乃伊铁桶僵尸` |
| R13 | 章节标题识别（以 `：` 结尾），且只保留**后面确实跟着代码表**的标题 | `古埃及(神秘埃及)：` → `古埃及`；"修改：""金手指代码：" 之类操作章节被丢弃 | `codexWorlds` 38 条 |
| R14 | 主表优先：同一代号在多处出现时只取第一次成功解析（先到先得），反向表/老版植物表只补缺 | — | — |
| R15 | 回退表只用于"解析后仍缺失"的代号，且单独输出到 `fallbacks` | — | 见第 5 节 |

另外：薄荷家族（`filamint` … `appeasemint`）靠 R5/R6 从"薄荷："章节直接取到；
`camel_*` / `poncho_*` / `*_1block|2block` 这类分段变体靠 R3 继承上一行的主语。

---

## 4. 覆盖统计

以 `reference.json` 的代号总数为分母：

| 类别 | 代号总数 | 代码大全解析 | 人工回退 | 合计 | 覆盖率 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 僵尸 zombies | 382 | 300（78.5%） | 82 | 382 | **100%** |
| 植物 plants | 195 | 135（69.2%） | 60 | 195 | **100%** |
| 回退表合计 | — | — | **142** | — | — |

其他字段：

| 字段 | reference 条数 | 已覆盖 |
| --- | ---: | ---: |
| `sections`（世界） | 32 | 32 |
| `stages`（关卡模块） | 50 | 50（另有 4 个历史键） |
| `mowers`（小推车） | 14 | 14 |
| `loot`（奖励表） | 2 | 2（另有 4 个历史键） |
| `features`（功能开关） | 20 | 20（另有 2 个历史键） |
| `rewardParams`（奖励参数） | 109 | 109（另有 1 个历史键） |
| `codexWorlds`（代码大全章节标题） | — | 38 |

对比改造前的基线：僵尸 274/382（71.7%）、植物 119/195（61.0%）；
现在已无任何未解析代号（`zombies`/`plants`/`fallbacks` 合起来覆盖 382/382、195/195）。

---

## 5. 回退表（FALLBACK_ZH / `fallbacks`）

`FALLBACK_ZH` 位于脚本末尾，按 `{"zombies": {...}, "plants": {...}}` 分节，每行都带注释分组。
它只收录**代码大全里确实找不到中文名**的代号——本次共 **142** 条：

| 家族 | 条数 | 说明 |
| --- | ---: | --- |
| `roman_*` 古罗马 | 15 | 代码大全完全没有古罗马章节 |
| `carnie_*` 巡演团/后院马戏团 | 14 | 同上 |
| `zcorp_*` Z公司 | 13 | 同上 |
| `lunar_*` 农历新年 | 9 | 同上 |
| `sportzball_*` 草坪碗、`duckytube_*` 沙滩乱斗、雪橇队 | 10 | 同上 |
| `general_caesar_phase1..3`、`easter_*`/`feastivus_troglobite_*` | 8 | 同上 |
| 零散（`catapult` `zomboni` `raincoat` `nutcracker` `holiday_*` `bighead_barrel` `pvza_barrel` `hero_barrel` `foodfight_turkey_boss` `caketankfeastivus` `turkeypult_*`） | 13 | 同上 |
| 植物（v8–v11 新植物、`strawburst` `slingpea` `pokra` `pumpkin` 等） | 60 | 代码大全只到较早版本，或只写了 `???` |

使用约定：

* **不要**把 `fallbacks` 静默写进 `zombies`/`plants`。需要统一视图的调用方可以显式合并，例如
  `Object.assign({}, zh.zombies, zh.fallbacks.zombies)`；也可以在图鉴上把回退名标成"社区译名"。
* 脚本会做两道校验：回退表里不属于 `reference.json` 的键会告警；已被代码大全解析出来的回退条目
  会被自动剔除（本次剔除了 `feastivus_troglobite`），所以 `fallbacks` 里永远只剩真正缺失的。
* 译名口径（重要）：
  * 僵尸回退名以**大百科（PDF 抽查）**为准，个别名称与其它社区译名不同，例如
    ZCorp 家族大百科写作「僵司新雇员 / 僵司合同工 / 僵司服务台」，本表为与仓库既有世界名
    `ZCorp → Z公司` 保持一致，统一写作「Z公司…」；马戏团家族采用大百科的「巡演团…」。
  * 植物回退名以**国际版植物图鉴**（哔哩哔哩 wiki）为准，例如 `Strawburst → 爆炸草莓`
    （大百科作「爆浆草莓」）、`Sling Pea → 豌豆迫击炮`、`Pokra → 尖刺秋葵`。
  * 新增译名时请沿用上面的口径，并在脚本里补一行注释说明出处。

---

## 6. 如何重新生成

在仓库根目录执行（Windows 下务必设置 `PYTHONUTF8=1`，否则中文会以 GBK 输出报错）：

```bat
set PYTHONUTF8=1
C:\Users\apples1949\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe ^
  tools\extract_zh_names.py "C:/Users/apples1949/Downloads/pvz2代码大全.json"
```

脚本会：

1. 读取 `web/src/data/reference.json` 得到代号白名单；
2. 解析代码大全 → `zombies` / `plants` / `codexWorlds`；
3. 应用并**过滤** `FALLBACK_ZH` → `fallbacks`；
4. 写出 `web/src/data/zh.json`（`indent=1`、`sort_keys=True`、UTF-8、末尾换行），
   写出后再 `json.load` 一次自检；
5. 打印覆盖率与缺口清单，例如：

```
wrote web\src\data\zh.json
  zombies : parsed 300 + fallback  82 = 382/382 (100.0%)
  plants  : parsed 135 + fallback  60 = 195/195 (100.0%)
  fallbacks in use : 142 (zombies 82, plants 60)
  fallback rows pruned (compendium already had them): ['feastivus_troglobite']
  codex sections   : 38;  stages 54;  mowers 14;  features 22;  rewardParams 110
```

口径变化（例如代码大全更新、reference.json 增删代号）后，重新跑一遍即可；
若打印出 `zombie gaps` / `plant gaps`，把缺口补进 `FALLBACK_ZH` 再跑。

---

## 7. 已知问题与注意事项

1. **代码大全自身的错行**：`ghostpepper`（幽灵辣椒）在代码大全里被写成「辣椒投手」，
   与 `pepperpult`（辣椒投手）重名。脚本忠于原文，因此图鉴上这两个代号会同名；
   正式译名应为「幽灵辣椒」（大百科/图鉴一致）。
2. **错字归一**：代码大全常把"铁桶"写成"铁通"（`mummy_armor2`、`feastivus_armor2` 等），
   脚本已统一替换为"铁桶"。
3. `foodfight_turkey_battlez` 原文是 `Battle Z火鸡`，清洗拉丁词后为「火鸡」（意译"竞技场火鸡"）。
4. `spring_gargantuar` 与 `spring_gargantuar_af` 原文只差一个「(愚人节)」别名，解析后同名。
5. `wintermelon` 代码大全的主名是「冬瓜」，括号别名才是「冰西瓜投手」；按 R2 取主名。
6. 代码大全里大量条目没有正式中文名（只写 `???` 或干脆没有该章节），这些一律走回退表，
   **不会**用邻行的名字凑数（`pokra` 原文是 `???`，现在取「尖刺秋葵」）。
7. 未使用/未推出的代号（如 `camel_almanac`、`caketankfeastivus` 等）如果不在 `reference.json`
   里就不会出现在产物里；在 `reference.json` 里的才会被覆盖（含未使用项）。
8. 代码大全行内的 `(05)`/`(0D)` 是关卡内字节码（存档/关卡编码用），不作为键，也不导出。
9. `codexWorlds` 是"代码大全的章节标题"清单（38 条），不是世界列表；世界名请看 `sections`
   （与 `reference.json` 的 32 个世界严格对齐）。
10. 两本 PDF 的文本层只能用于人工抽查，**不要**把脚本改成直接解析 PDF（版式噪声与依赖问题，见第 2 节）。

---

## 8. 改动记录

* 2026-12：重写 `tools/extract_zh_names.py`
  * 新增 R3 分段继承、R5 紧贴代号、R6 三列老表、R8 反向行、R9/R10/R12 清洗规则；
  * 新增 `FALLBACK_ZH` 与 `fallbacks` 输出，142 条策展译名；
  * `sections`/`stages`/`mowers`/`loot`/`features`/`rewardParams` 改为以 `reference.json` 为准，
    并自动补全 `stages`（50）、`rewardParams`（109）及 `stages` 的 6 个遗漏场景名；
  * 覆盖率：僵尸 274→382（含回退），植物 119→195（含回退）。
