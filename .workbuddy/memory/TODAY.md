# 2026-11-01 每日工具升级（全自动单步）

- 筛选：`scripts/pick-stale-tools.mjs --count 3`，候选池 249，选中 3 个（均 89 天未升级，updatedAt=2026-08-04）：markdown-preview（text）、mcp-config-generator（ai）、password-generator（security）。与 10-29 计划同批（该计划从未确认，故三者依旧垫底）。
- 安全前提：git tracked 干净（10-26 遗留 WIP 已被人工提交），通过。

## 逐工具结果

### 1. markdown-preview — done
- 改动文件：`src/tools/markdown-preview/Tool.tsx`（重写）、`meta.ts`、`content.mdx`。
- 修复硬伤：description 承诺「流程图、数学公式、脚注」均未实现 → 收敛为真实支持的 GFM 子集（标题/列表/任务列表/表格/代码块/引用/链接/图片/删除线），并补齐表格、任务列表、删除线、图片的预览样式（原样式表缺 table）。
- 新增：语法工具栏（11 个按钮，光标处插入/包裹/行前缀）、一键复制渲染 HTML（对准公众号排版场景）、字符与行数统计；DEMO 增加表格与任务列表示例。
- SEO：补 seoTitle「Markdown预览 - 在线Markdown编辑器实时渲染，支持表格代码块」；description 重写 ~105 字；related 3 个（markdown-table-gen / html-to-markdown / markdown-toc）；FAQ 2→3 条。
- 注：XSS（dangerouslySetInnerHTML 未消毒）此前已在 55e9b2c 提交修复（DOMPurify 已就位），今日复核确认无需再改。
- check:all：✅ 通过（EXIT=0）。

### 2. mcp-config-generator — done
- 改动文件：`src/tools/mcp-config-generator/Tool.tsx`（重写）、`meta.ts`、`content.mdx`。
- 修复硬伤：content.mdx 承诺「生成 stdio 与 HTTP/SSE 类型配置」但实现只有 stdio → 新增「远程服务（SSE）」「远程服务（Streamable HTTP）」两个预置（url + 可选请求头，生成带 type/url/headers 的标准配置）；meta FAQ 与 content.mdx 中「只生成 stdio、远程手动加 url」的旧口径全部同步。
- 修 bug：自定义 args 按空格/逗号硬拆，Windows 含空格路径被截断 → 改引号感知分词（双/单引号内不拆分，逗号仍可作分隔）。
- SEO：补 seoTitle「MCP配置生成器 - 在线生成mcp.json，支持stdio与HTTP/SSE远程服务」；description 重写 ~105 字；related 4 个；FAQ 2→3 条（新增「参数带空格怎么办」）。
- check:all：✅ 通过（EXIT=0）。

### 3. password-generator — done
- 改动文件：`src/tools/password-generator/Tool.tsx`、`meta.ts`、`content.mdx`。
- 修复硬伤：description 承诺 4-128 位但滑块 max=64 → 上限改 128，刻度补 96/128，新增 12/16/20/32/64/128 快捷档位；aria-valuemax=128 与实际一致。
- 修口径：content.mdx 全字符集 87→88（实现为 26+26+10+26=88），熵值表述核对无误。
- SEO：补 seoTitle「随机密码生成器 - 在线生成高强度安全密码，4-128位可调」；related 4 个；FAQ 5→6 条（新增「最长可以生成多少位」）。
- check:all：✅ 通过（EXIT=0）。

## 收尾
- `src/data/changelog.ts`：2026.10.23 Release notes 追加 3 条【升级】（markdown-preview / mcp-config-generator / password-generator）。
- `.workbuddy/upgrade-daily/history.json`：lastDate=2026-11-01，lastCategories=[text,ai,security]，prevCategories=[convert,dev,convert]。
- 未动 src/lib（无算法层改动），未跑 mcp:build / build / 部署。
- changelog:check 复核：281 个工具全部登记，无漏登记。

## 遗留待办（留人工）
- commit / push / 部署：未执行。提交时务必用显式路径 `git add`，**禁用 `git add -A`**（仓库有 `_cprof`/`dist_partial_*` 等未跟踪产物）。本次改动文件：
  - src/tools/markdown-preview/{Tool.tsx,meta.ts,content.mdx}
  - src/tools/mcp-config-generator/{Tool.tsx,meta.ts,content.mdx}
  - src/tools/password-generator/{Tool.tsx,meta.ts,content.mdx}
  - src/data/changelog.ts
  - .workbuddy/upgrade-daily/history.json、.workbuddy/memory/TODAY.md
- 下一批次候选升级点（本次未做）：三工具的长尾子页（markdown 语法速查 / mcp.json 配置示例 / 密码长度与熵对照表）——需改共享的 `src/pages/tools/[tool]/[...sub].astro` 加构建期数据分支，建议改完后人工跑一次 `npm run build` 验证再提交。
- mcp-config-generator 预置包名（@modelcontextprotocol/server-github / server-puppeteer 等）可能已归档：无外部检索条件下未改名，仅在 UI 加了「按客户端报错替换社区维护版本」的提示，留待人工核实。

---

# 2026-11-02 每日工具升级（全自动单步）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（18 个已跟踪 M + 9 个未跟踪 ??）：
  - 11-01 自动化升级 WIP（待人工提交）：markdown-preview / mcp-config-generator / password-generator 三工具（Tool.tsx/content.mdx/meta.ts）+ src/data/changelog.ts + .workbuddy/upgrade-daily/history.json + KNOWLEDGE_BASE.md；昨天 check:all 每工具均已通过。
  - 手动工作 WIP（推断为旺财或其他会话正在进行的活）：ai-model-selector 大改（Tool.tsx +900 行，新增未跟踪 data.ts / logic.ts / scripts/test-ai-model-select.mjs）、新增 src/components/WechatFollow.astro、src/config/site.ts +27 行、Footer.astro、public/images/、_kms_src/。
- 未执行选人升级（仅只读跑了一次 pick-stale-tools 取明日预报），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮 20:00 将选中）：bill-split（life，89 天陈旧）/ bmi-calculator（calc，89 天）/ countdown-timer（life，89 天）——与 10-30 skipped 计划同批。
- 下一步（人工）：用显式路径分批提交上述 WIP（**禁 git add -A**；未跟踪目录 _kms_src/、public/images/、_genui_* 按需决定去留，别误卷入），提交后下轮自动运行即恢复。

---

# 2026-11-03 每日工具升级（全自动单步）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（8 个已跟踪 M，+870/-49，均出现于 11-03 09:59 人工提交 c9db672 之后，判定为手动工作新一波 WIP，与自动化无关）：
  - deploy/mcp/catalog.json（+747，MCP 目录大改）、mcp/build.mjs（+53）、package.json（版本行）、scripts/test-search.mjs、scripts/ts-resolve.mjs、src/lib/search-build.ts（+47）、src/tools/registry.ts、src/components/WechatFollow.astro。
  - 构成看是 MCP 目录 + 搜索构建 + registry 基础设施层改动，规模与昨日 ai-model-selector 大改同级，正是护栏要避开的冲突场景。
- 未执行选人升级（仅只读跑了一次 pick-stale-tools.mjs 取预报，已验证不写文件、history.json 未变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮 20:00 将选中）：bill-split（life，90 天陈旧）/ bmi-calculator（calc，90 天）/ countdown-timer（life，90 天）——与 10-30 skipped 计划同批。
- 下一步（人工）：用显式路径分批提交上述 8 个文件（**禁 git add -A**；提交前建议人工确认这波 MCP/搜索改动的验收状态），提交后下轮自动运行即恢复。

---

# 2026-11-04 每日工具升级（全自动单步）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（1 个已跟踪 M，+15/-0）：`.workbuddy/memory/2026-11-04.md`——今日 11:10 人工追加的「PubHub × MokaKit 匹配度分析」调研记录（结论：Bing News PubHub 已退役、加权匹配度 1.6/5、不建议接入广告联盟类 PubHub；IndexNow 已进部署流程）。另有 1 个未跟踪新文件 `docs/PubHub-匹配度分析-2026-11-04.md`（untracked 不触发护栏，但提交时需显式 add）。
- 判定：属手动调研工作 WIP，与自动化无关，正是护栏要避开的冲突场景。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，已验证不写文件、history.json 未变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮 20:00 将选中）：bill-split（life，91 天陈旧）/ bmi-calculator（calc，91 天）/ countdown-timer（life，91 天）——与 10-30 skipped 计划同批。
- 下一步（人工）：用显式路径提交 `.workbuddy/memory/2026-11-04.md`（**禁 git add -A**；如需保留 PubHub 报告一并显式 add docs 下那个新文件），提交后下轮自动运行即恢复。

---

# 2026-11-05 每日工具升级（全自动单步）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（2 个已跟踪 M，+26/-0，与 11-04 同一批、已晾 2 天）：
  - `.workbuddy/memory/2026-11-04.md`（+15，11-04 11:10 人工追加的 PubHub × MokaKit 调研记录）。
  - `.workbuddy/memory/TODAY.md`（+11，11-04 自动化自身写的跳过记录——属自动化日志，但同样受 tracked 干净门禁约束）。
  - 另有 1 个未跟踪新文件 `docs/PubHub-匹配度分析-2026-11-04.md`（untracked 不触发护栏，提交时需显式 add）。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，已验证不写文件、git status 计数不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮 20:00 将选中）：bill-split（life，92 天陈旧）/ bmi-calculator（calc，92 天）/ countdown-timer（life，92 天）——与 10-30 skipped 计划同批（10-30 计划的硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。
- 下一步（人工）：用显式路径提交 `.workbuddy/memory/2026-11-04.md` 与 `.workbuddy/memory/TODAY.md`（**禁 git add -A**；如需保留 PubHub 报告一并显式 add docs 下那个新文件），提交后下轮自动运行即恢复。

---

# 2026-11-06 每日工具升级（全自动单步）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（2 个已跟踪 M，+39/-0，与 11-04/11-05 同一批、已晾 3 天，无新增人工改动）：
  - `.workbuddy/memory/2026-11-04.md`（+15，11-04 人工追加的 PubHub × MokaKit 调研记录）。
  - `.workbuddy/memory/TODAY.md`（+24 = 11-04 跳过记录 +11 与 11-05 跳过记录 +13，均为自动化自身日志，但同样受 tracked 干净门禁约束）。
  - 另有 1 个未跟踪新文件 `docs/PubHub-匹配度分析-2026-11-04.md`（untracked 不触发护栏）。
- ⚠️ **死锁预警（连续第 5 天跳过：11-02/03/04/05/06）**：自动化自身的跳过记录写在受 tracked 干净门禁约束的 TODAY.md 上，每跳一次就给自己多添一分未提交改动，仅靠等人工提交无法自愈。需旺财决策二选一：① 用显式路径提交上述 2 个文件（+docs 下 PubHub 报告按需）即刻解锁；② 将 `.workbuddy/memory/TODAY.md` 改为不入库（加 .gitignore 或改为每日新建文件），从根上去掉自锁。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，已验证不写文件、git status 计数不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮 20:00 将选中）：bill-split（life，93 天陈旧）/ bmi-calculator（calc，93 天）/ countdown-timer（life，93 天）——与 10-30 skipped 计划同批（硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。

---

# 2026-11-07 每日工具升级（全自动单步）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（2 个已跟踪 M，+52/-0，与 11-04/11-05/11-06 完全同一批、已晾 3 天，无任何新增人工改动）：
  - `.workbuddy/memory/2026-11-04.md`（+15，11-04 人工追加的 PubHub × MokaKit 调研记录）。
  - `.workbuddy/memory/TODAY.md`（+37 = 11-04/11-05/11-06 三次自动化自身跳过记录——每跳一次自添未提交改动）。
  - 另有 1 个未跟踪新文件 `docs/PubHub-匹配度分析-2026-11-04.md`（untracked 不触发护栏）。
- ⚠️ **死锁第 6 天（连续跳过：11-02/03/04/05/06/07）**：自动化自身的跳过记录写在受 tracked 干净门禁约束的 TODAY.md 上，每跳一次就给自己多添一分未提交改动，仅靠等人工提交无法自愈；11-06 已预警，至今未处置。需旺财决策二选一：
  - ① **即刻解锁（推荐）**：显式路径提交上述 2 个文件（**禁 git add -A**），下轮 20:00 即恢复升级。可复制：
    `cd D:/WorkBuddy/website && git add .workbuddy/memory/2026-11-04.md .workbuddy/memory/TODAY.md "docs/PubHub-匹配度分析-2026-11-04.md" && git commit -m "docs: PubHub 调研记录与 11-04~07 自动化日志"`
  - ② **根治自锁**：将 `.workbuddy/memory/TODAY.md` 改为不入库（.gitignore + `git rm --cached`），或改为每日新建 `TODAY-YYYY-MM-DD.md` 且不带入 git，从根上去掉「自动化写日志 → 日志脏门禁 → 再跳过」的环。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，已验证不写文件、git status 计数不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮 20:00 将选中）：bill-split（life，95 天陈旧）/ bmi-calculator（calc，95 天）/ countdown-timer（life，95 天）——与 10-30 skipped 计划同批（硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。

---

# 2026-11-08 每日工具升级（全自动单步）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（2 个已跟踪 M，+68/-0，与 11-04~11-07 完全同一批、已晾 4 天，无任何新增人工改动）：
  - `.workbuddy/memory/2026-11-04.md`（+15，11-04 人工追加的 PubHub × MokaKit 调研记录）。
  - `.workbuddy/memory/TODAY.md`（+53 = 11-04/05/06/07 四次自动化自身跳过记录——每跳一次自添未提交改动）。
  - 另有 1 个未跟踪新文件 `docs/PubHub-匹配度分析-2026-11-04.md`（untracked 不触发护栏）。
- ⚠️ **死锁第 7 天（连续跳过：11-02~11-08）**：根因不变——自动化自身的跳过记录写在受 tracked 干净门禁约束的 TODAY.md 上，每跳一次就给自己多添一分未提交改动，仅靠等人工提交无法自愈；11-06 起已连续预警 3 天，至今未处置。需旺财决策二选一：
  - ① **即刻解锁（推荐）**：显式路径提交上述 2 个文件（**禁 git add -A**），下轮 20:00 即恢复升级。可复制：
    `cd D:/WorkBuddy/website && git add .workbuddy/memory/2026-11-04.md .workbuddy/memory/TODAY.md "docs/PubHub-匹配度分析-2026-11-04.md" && git commit -m "docs: PubHub 调研记录与 11-04~08 自动化日志"`
  - ② **根治自锁**：将 `.workbuddy/memory/TODAY.md` 改为不入库（.gitignore + `git rm --cached`），或改为每日新建 `TODAY-YYYY-MM-DD.md` 且不带入 git，从根上去掉「自动化写日志 → 日志脏门禁 → 再跳过」的环。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，已验证不写文件、git status 计数不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮 20:00 将选中）：bill-split（life，96 天陈旧）/ bmi-calculator（calc，96 天）/ countdown-timer（life，96 天）——与 10-30 skipped 计划同批（硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。

---

# 2026-11-10 每日工具升级（全自动单步）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（2 个已跟踪 M，+84/-0，与 11-04~11-08 完全同一批、已晾 6 天，无任何新增人工改动）：
  - `.workbuddy/memory/2026-11-04.md`（+15，11-04 人工追加的 PubHub × MokaKit 调研记录）。
  - `.workbuddy/memory/TODAY.md`（+69 = 11-04/05/06/07/08 五次自动化自身跳过记录——每跳一次自添未提交改动；本次追加后约 +85）。
  - 另有 1 个未跟踪新文件 `docs/PubHub-匹配度分析-2026-11-04.md`（untracked 不触发护栏）。
- 备注：11-09 自动化未运行（本机 20:00 大概率为关机/休眠，错过的定时任务不补跑）；期间旺财已提交 fd3695f（银行卡号校验部署文档）等，HEAD 前移，但上述 2 个文件仍未提交。
- ⚠️ **死锁第 8 天（有效跳过：11-02~11-08 共 7 次 + 今日 11-10）**：根因不变——自动化自身的跳过记录写在受 tracked 干净门禁约束的 TODAY.md 上，每跳一次就给自己多添一分未提交改动，仅靠等人工提交无法自愈；11-06 起已连续预警 4 天，至今未处置。需旺财决策二选一：
  - ① **即刻解锁（推荐）**：显式路径提交上述 2 个文件（**禁 git add -A**），下轮 20:00 即恢复升级。可复制：
    `cd D:/WorkBuddy/website && git add .workbuddy/memory/2026-11-04.md .workbuddy/memory/TODAY.md "docs/PubHub-匹配度分析-2026-11-04.md" && git commit -m "docs: PubHub 调研记录与 11-04~10 自动化日志"`
  - ② **根治自锁**：将 `.workbuddy/memory/TODAY.md` 改为不入库（.gitignore + `git rm --cached`），或改为每日新建 `TODAY-YYYY-MM-DD.md` 且不带入 git，从根上去掉「自动化写日志 → 日志脏门禁 → 再跳过」的环。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，已验证不写文件、git status 计数不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮 20:00 将选中）：bill-split（life，97 天陈旧）/ bmi-calculator（calc，97 天）/ countdown-timer（life，97 天，候选池 275）——与 10-30 skipped 计划同批（硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。

---

# 2026-11-11 每日工具升级（全自动单步）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（2 个已跟踪 M，+101/-0，与 11-04~11-10 完全同一批、已晾 7 天，无任何新增人工改动）：
  - `.workbuddy/memory/2026-11-04.md`（+15，11-04 人工追加的 PubHub × MokaKit 调研记录）。
  - `.workbuddy/memory/TODAY.md`（+86 = 11-04~11-10 六次自动化自身跳过记录——每跳一次自添未提交改动；本次追加后约 +101）。
  - 另有 1 个未跟踪新文件 `docs/PubHub-匹配度分析-2026-11-04.md`（untracked 不触发护栏）。
- ⚠️ **死锁第 9 天（有效跳过：11-02~11-08 共 7 次 + 11-10 + 今日 11-11）**：根因不变——自动化自身的跳过记录写在受 tracked 干净门禁约束的 TODAY.md 上，每跳一次就给自己多添一分未提交改动，仅靠等人工提交无法自愈；11-06 起已连续预警 5 天，至今未处置。需旺财决策二选一：
  - ① **即刻解锁（推荐）**：显式路径提交上述 2 个文件（**禁 git add -A**），下轮 20:00 即恢复升级。可复制：
    `cd D:/WorkBuddy/website && git add .workbuddy/memory/2026-11-04.md .workbuddy/memory/TODAY.md "docs/PubHub-匹配度分析-2026-11-04.md" && git commit -m "docs: PubHub 调研记录与 11-04~11 自动化日志"`
  - ② **根治自锁**：将 `.workbuddy/memory/TODAY.md` 改为不入库（.gitignore + `git rm --cached`），或改为每日新建 `TODAY-YYYY-MM-DD.md` 且不带入 git，从根上去掉「自动化写日志 → 日志脏门禁 → 再跳过」的环。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，已验证不写文件、git status 计数不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮 20:00 将选中）：bill-split（life，98 天陈旧）/ bmi-calculator（calc，98 天）/ countdown-timer（life，98 天，候选池 275）——与 10-30 skipped 计划同批（硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。

---

# 2026-11-11 每日工具升级（20:16 触发·同日第二次记录）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 触发说明：今日 20:00 定时槽于 20:16 实际执行。上方 11-11 段为 11-10 20:01 一次提前触发所写（当时仅 2 个未提交文件，状态已过时）；本次触发时未提交规模已变为 **10 个已跟踪文件（+491/-86）+ 4 个未跟踪文件**，故追加本段同日第二次记录。
- 未提交改动构成（10 个已跟踪 M）：
  - **v0.10.2 上线批次（今日 09:25-09:28 改动，站点 09:51 已上线、代码未入库）**：`package.json`（版本 0.10.1→0.10.2）、`src/pages/index.astro`（+411，首页今日推荐 6 项轮播/使用技巧板块口径统一/分类查看全部引导卡）、`src/pages/blog/index.astro`、`src/data/changelog.ts`（+16，新增 2026.11.11 Release 5 条 notes）、`src/components/ChangelogRelease.astro`、`public/download/mokakit-doc-desensitize.html`（离线单文件版重建）。
  - **记忆文件 4 个**：`.workbuddy/memory/2026-11-04.md`（+15，11-04 人工 PubHub 调研记录，已晾 7 天）、`.workbuddy/memory/KNOWLEDGE_BASE.md`、`.workbuddy/memory/MEMORY.md`、`.workbuddy/memory/TODAY.md`（自动化自身跳过日志）。
  - 另有 4 个未跟踪新文件（untracked 不触发护栏，但属 v0.10.2 批次建议一并入库）：`.workbuddy/memory/2026-11-11.md`、`docs/PubHub-匹配度分析-2026-11-04.md`、`src/content/blog/timezone-conversion-pitfalls.md`、`src/content/tips/sensitive-file-local-desensitize.md`。
- git 状态：本地 HEAD 与 `origin/master` 均为 `fd3695f`（SHA 对齐），上述改动全部未 commit / 未 push。
- ⚠️ **死锁第 10 天（有效跳过：11-02~11-08 七次 + 11-10 两次 + 今日）**：根因仍是自动化自身跳过记录写在受门禁约束的 TODAY.md 上；且当前主拦截已换成 v0.10.2 上线批次——**即使只提交 TODAY.md，其余 9 个已跟踪文件照样挡门禁**。需旺财一次性处置：
  - ① **即刻解锁（推荐）**：显式路径提交全部 10 个已跟踪文件（**禁 git add -A**；4 个未跟踪文件建议一并 add 归入 v0.10.2），下轮 20:00 即恢复升级。可复制：
    `cd D:/WorkBuddy/website && git add .workbuddy/memory/2026-11-04.md .workbuddy/memory/KNOWLEDGE_BASE.md .workbuddy/memory/MEMORY.md .workbuddy/memory/TODAY.md package.json public/download/mokakit-doc-desensitize.html src/components/ChangelogRelease.astro src/data/changelog.ts src/pages/blog/index.astro src/pages/index.astro .workbuddy/memory/2026-11-11.md "docs/PubHub-匹配度分析-2026-11-04.md" src/content/blog/timezone-conversion-pitfalls.md src/content/tips/sensitive-file-local-desensitize.md && git commit -m "release v0.10.2: 首页轮播/技巧板块/博客技巧各+1/changelog 2026.11.11，附记忆与 PubHub 文档"`
    （门禁只看工作区，**commit 即解锁**；push 留人工按 KNOWLEDGE_BASE.md 代理 token 流程走，勿直接 `git push`。）
  - ② **根治自锁**：将 `.workbuddy/memory/TODAY.md` 改为不入库（.gitignore + `git rm --cached`），或每日新建 `TODAY-YYYY-MM-DD.md` 不入 git，从根上去掉「自动化写日志 → 日志脏门禁 → 再跳过」的环。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，已验证不写文件、history.json 未变、git status 计数不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮 20:00 将选中）：bill-split（life，99 天陈旧）/ bmi-calculator（calc，99 天）/ countdown-timer（life，99 天，候选池 275）——与 10-30 skipped 计划同批（硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。

---

# 2026-11-12 每日工具升级（20:00 定时槽）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（10 个已跟踪 M，与 11-11 两次记录完全同一批、已晾 1 天，无任何新增人工改动）：
  - **v0.10.2 上线批次（11-11 09:25-09:28 改动，站点 09:51 已上线、代码未入库）**：`package.json`（0.10.1→0.10.2）、`src/pages/index.astro`（+411）、`src/pages/blog/index.astro`、`src/data/changelog.ts`（+16）、`src/components/ChangelogRelease.astro`、`public/download/mokakit-doc-desensitize.html`。
  - **记忆文件 4 个**：`.workbuddy/memory/2026-11-04.md`、`KNOWLEDGE_BASE.md`、`MEMORY.md`、`TODAY.md`（自动化自身跳过日志）。
  - 另有 4 个未跟踪新文件（不触发护栏，但属 v0.10.2 批次建议一并入库）：`.workbuddy/memory/2026-11-11.md`、`docs/PubHub-匹配度分析-2026-11-04.md`、`src/content/blog/timezone-conversion-pitfalls.md`、`src/content/tips/sensitive-file-local-desensitize.md`。
- git 状态：HEAD 仍为 `fd3695f`（与 origin/master 对齐），全部改动未 commit / 未 push。
- ⚠️ **死锁第 11 天（有效跳过：11-02~11-08 七次 + 11-10 两次 + 11-11 三次 + 今日）**：主拦截为 v0.10.2 上线批次（10 个已跟踪文件），即使只提交 TODAY.md 也不解锁；需一次性显式路径提交（解锁命令见 11-11 20:16 段，禁 git add -A；commit 即解锁，push 留人工走 KB 代理流程）。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，不写文件、history.json 未变、git status 计数不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮 20:00 将选中）：bill-split（life，101 天陈旧）/ bmi-calculator（calc，101 天）/ countdown-timer（life，101 天，候选池 275）——与 10-30 skipped 计划同批（硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。

---

# 2026-11-13 每日工具升级（20:00 定时槽）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（10 个已跟踪 M，与 11-11~11-12 记录完全同一批、已晾 2 天，无任何新增人工改动）：
  - **v0.10.2 上线批次（11-11 09:25-09:28 改动，站点 09:51 已上线、代码未入库）**：`package.json`（0.10.1→0.10.2）、`src/pages/index.astro`（+411）、`src/pages/blog/index.astro`、`src/data/changelog.ts`（+16）、`src/components/ChangelogRelease.astro`、`public/download/mokakit-doc-desensitize.html`。
  - **记忆文件 4 个**：`.workbuddy/memory/2026-11-04.md`、`KNOWLEDGE_BASE.md`、`MEMORY.md`、`TODAY.md`（自动化自身跳过日志）。
  - 另有 4 个未跟踪新文件（不触发护栏，但属 v0.10.2 批次建议一并入库）：`.workbuddy/memory/2026-11-11.md`、`docs/PubHub-匹配度分析-2026-11-04.md`、`src/content/blog/timezone-conversion-pitfalls.md`、`src/content/tips/sensitive-file-local-desensitize.md`。
- git 状态：HEAD 仍为 `fd3695f`，全部改动未 commit / 未 push。
- ⚠️ **死锁第 12 天（有效跳过：11-02~11-08 七次 + 11-10 两次 + 11-11 三次 + 11-12 + 今日）**：主拦截仍为 v0.10.2 上线批次（10 个已跟踪文件），即使只提交 TODAY.md 也不解锁；需一次性显式路径提交（解锁命令见 11-11 20:16 段，禁 git add -A；commit 即解锁，push 留人工走 KB 代理流程）。v0.10.2 已上线 2 天，代码仍未入库，回滚风险与遗忘成本逐日上升，建议旺财优先处置。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，不写文件、history.json 未变、git status 计数不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮 20:00 将选中）：bill-split（life，101 天陈旧）/ bmi-calculator（calc，101 天）/ countdown-timer（life，101 天，候选池 275）——与 10-30 skipped 计划同批（硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。

---

# 2026-11-14 每日工具升级（20:00 定时槽）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（10 个已跟踪 M，与 11-11~11-13 记录完全同一批、已晾 3 天，无任何新增人工改动）：
  - **v0.10.2 上线批次（11-11 09:25-09:28 改动，站点 09:51 已上线、代码未入库）**：`package.json`（0.10.1→0.10.2）、`src/pages/index.astro`（+411）、`src/pages/blog/index.astro`、`src/data/changelog.ts`（+16）、`src/components/ChangelogRelease.astro`、`public/download/mokakit-doc-desensitize.html`。
  - **记忆文件 4 个**：`.workbuddy/memory/2026-11-04.md`、`KNOWLEDGE_BASE.md`、`MEMORY.md`、`TODAY.md`（自动化自身跳过日志）。
  - 另有 4 个未跟踪新文件（不触发护栏，但属 v0.10.2 批次建议一并入库）：`.workbuddy/memory/2026-11-11.md`、`docs/PubHub-匹配度分析-2026-11-04.md`、`src/content/blog/timezone-conversion-pitfalls.md`、`src/content/tips/sensitive-file-local-desensitize.md`。
- git 状态：HEAD 仍为 `fd3695f`，全部改动未 commit / 未 push。
- ⚠️ **死锁第 13 天（有效跳过：11-02~11-08 七次 + 11-10 两次 + 11-11 三次 + 11-12 + 11-13 + 今日）**：主拦截仍为 v0.10.2 上线批次（10 个已跟踪文件），即使只提交 TODAY.md 也不解锁；需一次性显式路径提交（解锁命令见 11-11 20:16 段，禁 git add -A；commit 即解锁，push 留人工走 KB 代理流程）。v0.10.2 已上线 3 天，代码仍未入库，回滚风险与遗忘成本逐日上升，建议旺财优先处置。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，不写文件、history.json 未变、git status 计数不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮 20:00 将选中）：bill-split（life，102 天陈旧）/ bmi-calculator（calc，102 天）/ countdown-timer（life，102 天，候选池 275）——与 10-30 skipped 计划同批（硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。

---

# 2026-11-15 每日工具升级（20:00 定时槽）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（10 个已跟踪 M，与 11-11~11-14 记录完全同一批、已晾 4 天，无任何新增人工改动）：
  - **v0.10.2 上线批次（11-11 09:25-09:28 改动，站点 09:51 已上线、代码未入库）**：`package.json`（0.10.1→0.10.2）、`src/pages/index.astro`（+411）、`src/pages/blog/index.astro`、`src/data/changelog.ts`（+16）、`src/components/ChangelogRelease.astro`、`public/download/mokakit-doc-desensitize.html`。
  - **记忆文件 4 个**：`.workbuddy/memory/2026-11-04.md`、`KNOWLEDGE_BASE.md`、`MEMORY.md`、`TODAY.md`（自动化自身跳过日志）。
  - 另有 4 个未跟踪新文件（不触发护栏，但属 v0.10.2 批次建议一并入库）：`.workbuddy/memory/2026-11-11.md`、`docs/PubHub-匹配度分析-2026-11-04.md`、`src/content/blog/timezone-conversion-pitfalls.md`、`src/content/tips/sensitive-file-local-desensitize.md`。
- git 状态：HEAD 仍为 `fd3695f`（本地与 origin/master 对齐），全部改动未 commit / 未 push。
- ⚠️ **死锁第 14 天（有效跳过：11-02~11-08 七次 + 11-10 两次 + 11-11 三次 + 11-12 + 11-13 + 11-14 + 今日）**：主拦截仍为 v0.10.2 上线批次（10 个已跟踪文件），即使只提交 TODAY.md 也不解锁；需一次性显式路径提交（解锁命令见 11-11 20:16 段，禁 git add -A；commit 即解锁，push 留人工走 KB 代理流程）。v0.10.2 已上线 4 天，代码仍未入库，回滚风险与遗忘成本逐日上升，建议旺财优先处置。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，不写文件、history.json 未变、git status 计数不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮 20:00 将选中）：bill-split（life，103 天陈旧）/ bmi-calculator（calc，103 天）/ countdown-timer（life，103 天，候选池 275）——与 10-30 skipped 计划同批（硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。

---

# 2026-11-17 每日工具升级（早间槽）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（10 个已跟踪 M，与 11-11~11-15 记录完全同一批、已晾 6 天，无任何新增人工改动；11-16 定时槽本机未运行，未产生记录）：
  - **v0.10.2 上线批次（11-11 09:25-09:28 改动，站点 09:51 已上线、代码未入库）**：`package.json`（0.10.1→0.10.2）、`src/pages/index.astro`（+411）、`src/pages/blog/index.astro`、`src/data/changelog.ts`（+16）、`src/components/ChangelogRelease.astro`、`public/download/mokakit-doc-desensitize.html`。
  - **记忆文件 4 个**：`.workbuddy/memory/2026-11-04.md`、`KNOWLEDGE_BASE.md`、`MEMORY.md`、`TODAY.md`（自动化自身跳过日志）。
  - 另有 4 个未跟踪新文件（不触发护栏，但属 v0.10.2 批次建议一并入库）：`.workbuddy/memory/2026-11-11.md`、`docs/PubHub-匹配度分析-2026-11-04.md`、`src/content/blog/timezone-conversion-pitfalls.md`、`src/content/tips/sensitive-file-local-desensitize.md`。
- git 状态：HEAD 仍为 `fd3695f`（本地与 origin/master 对齐），全部改动未 commit / 未 push。
- ⚠️ **死锁第 16 天（有效跳过：11-02~11-08 七次 + 11-10 两次 + 11-11 三次 + 11-12 + 11-13 + 11-14 + 11-15 + 今日；11-16 未运行）**：主拦截仍为 v0.10.2 上线批次（10 个已跟踪文件），即使只提交 TODAY.md 也不解锁；需一次性显式路径提交（解锁命令见 11-11 20:16 段，禁 git add -A；commit 即解锁，push 留人工走 KB 代理流程）。v0.10.2 已上线 6 天，代码仍未入库，回滚风险与遗忘成本逐日上升，建议旺财优先处置。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，不写文件、history.json 未变、git status 计数不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮将选中）：bill-split（life，104 天陈旧）/ bmi-calculator（calc，104 天）/ countdown-timer（life，104 天，候选池 275）——与 10-30 skipped 计划同批（硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。

---

# 2026-11-17 每日工具升级（20:00 定时槽）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（10 个已跟踪 M，与 11-11~11-17 早间记录完全同一批、已晾 7 天，无任何新增人工改动；11-16 定时槽本机未运行）：
  - **v0.10.2 上线批次（11-11 09:25-09:28 改动，站点 09:51 已上线、代码未入库）**：`package.json`（0.10.1→0.10.2）、`src/pages/index.astro`（+411）、`src/pages/blog/index.astro`、`src/data/changelog.ts`（+16）、`src/components/ChangelogRelease.astro`、`public/download/mokakit-doc-desensitize.html`。
  - **记忆文件 4 个**：`.workbuddy/memory/2026-11-04.md`、`KNOWLEDGE_BASE.md`、`MEMORY.md`、`TODAY.md`（自动化自身跳过日志）。
  - 另有 4 个未跟踪新文件（不触发护栏，但属 v0.10.2 批次建议一并入库）：`.workbuddy/memory/2026-11-11.md`、`docs/PubHub-匹配度分析-2026-11-04.md`、`src/content/blog/timezone-conversion-pitfalls.md`、`src/content/tips/sensitive-file-local-desensitize.md`。
- git 状态：HEAD 仍为 `fd3695f`（本地与 origin/master 对齐），全部改动未 commit / 未 push。
- ⚠️ **死锁第 17 天（有效跳过：11-02~11-08 七次 + 11-10 两次 + 11-11 三次 + 11-12 + 11-13 + 11-14 + 11-15 + 11-17 早间 + 今日；11-16 未运行）**：主拦截仍为 v0.10.2 上线批次（10 个已跟踪文件），即使只提交 TODAY.md 也不解锁；需一次性显式路径提交（解锁命令见 11-11 20:16 段，禁 git add -A；commit 即解锁，push 留人工走 KB 代理流程）。v0.10.2 已上线 7 天代码仍未入库，回滚风险与遗忘成本逐日上升，建议旺财优先处置。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，不写文件、history.json 未变、git status 计数不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮将选中）：bill-split（life，105 天陈旧）/ bmi-calculator（calc，105 天）/ countdown-timer（life，105 天，候选池 278）——与 10-30 skipped 计划同批（硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。

---

# 2026-11-18 每日工具升级（20:00 定时槽）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（10 个已跟踪 M，与 11-11~11-17 完全同一批、已晾 8 天，无任何新增人工改动）：
  - **v0.10.2 上线批次（11-11 09:25-09:28 改动，站点 09:51 已上线、代码未入库）**：`package.json`（0.10.1→0.10.2）、`src/pages/index.astro`（+411）、`src/pages/blog/index.astro`、`src/data/changelog.ts`（+16）、`src/components/ChangelogRelease.astro`、`public/download/mokakit-doc-desensitize.html`。
  - **记忆文件 4 个**：`.workbuddy/memory/2026-11-04.md`、`KNOWLEDGE_BASE.md`、`MEMORY.md`、`TODAY.md`（自动化自身跳过日志）。
  - 另有 4 个未跟踪新文件（不触发护栏，但属 v0.10.2 批次建议一并入库）：`.workbuddy/memory/2026-11-11.md`、`docs/PubHub-匹配度分析-2026-11-04.md`、`src/content/blog/timezone-conversion-pitfalls.md`、`src/content/tips/sensitive-file-local-desensitize.md`。
- git 状态：HEAD 仍为 `fd3695f`（本地与 origin/master 对齐），全部改动未 commit / 未 push。
- ⚠️ **死锁第 18 天（有效跳过：11-02~11-08 七次 + 11-10 两次 + 11-11 三次 + 11-12 + 11-13 + 11-14 + 11-15 + 11-17 两次 + 今日；11-16 未运行）**：主拦截仍为 v0.10.2 上线批次（10 个已跟踪文件），即使只提交 TODAY.md 也不解锁；需一次性显式路径提交（解锁命令见 11-11 20:16 段，禁 git add -A；commit 即解锁，push 留人工走 KB 代理流程）。v0.10.2 已上线 8 天代码仍未入库，回滚风险与遗忘成本逐日上升，建议旺财优先处置。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，不写文件、history.json 未变、git status 计数不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮将选中）：bill-split（life，105 天陈旧）/ bmi-calculator（calc，105 天）/ countdown-timer（life，105 天，候选池 279）——与 10-30 skipped 计划同批（硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。

---

# 2026-11-19 每日工具升级（20:00 定时槽 · 21:51 触发执行）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（10 个已跟踪 M，与 11-11~11-18 完全同一批、已晾 9 天，无任何新增人工改动）：
  - **v0.10.2 上线批次（11-11 09:25-09:28 改动，站点 09:51 已上线、代码未入库）**：`package.json`（0.10.1→0.10.2）、`src/pages/index.astro`（+411）、`src/pages/blog/index.astro`、`src/data/changelog.ts`（+16）、`src/components/ChangelogRelease.astro`、`public/download/mokakit-doc-desensitize.html`。
  - **记忆文件 4 个**：`.workbuddy/memory/2026-11-04.md`、`KNOWLEDGE_BASE.md`、`MEMORY.md`、`TODAY.md`（自动化自身跳过日志）。
  - 另有 4 个未跟踪新文件（不触发护栏，但属 v0.10.2 批次建议一并入库）：`.workbuddy/memory/2026-11-11.md`、`docs/PubHub-匹配度分析-2026-11-04.md`、`src/content/blog/timezone-conversion-pitfalls.md`、`src/content/tips/sensitive-file-local-desensitize.md`。
- git 状态：HEAD 仍为 `fd3695f`（本地与 origin/master 对齐），全部改动未 commit / 未 push。
- ⚠️ **死锁第 20 天（有效跳过：11-02~11-08 七次 + 11-10 两次 + 11-11 三次 + 11-12 + 11-13 + 11-14 + 11-15 + 11-17 两次 + 11-18 + 今日；11-16 未运行）**：主拦截仍为 v0.10.2 上线批次（10 个已跟踪文件），即使只提交 TODAY.md 也不解锁；需一次性显式路径提交（解锁命令见 11-11 20:16 段，禁 git add -A；commit 即解锁，push 留人工走 KB 代理流程）。v0.10.2 已上线 9 天代码仍未入库，回滚风险与遗忘成本逐日上升，建议旺财优先处置。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，不写文件、history.json 未变、git status 计数不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮将选中）：bill-split（life，106 天陈旧）/ bmi-calculator（calc，106 天）/ countdown-timer（life，106 天，候选池 282）——与 10-30 skipped 计划同批（硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。

---

# 2026-11-20 每日工具升级（20:00 定时槽）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（10 个已跟踪 M，与 11-11~11-19 完全同一批、已晾 10 天，无任何新增人工改动）：
  - **v0.10.2 上线批次（11-11 09:25-09:28 改动，站点 09:51 已上线、代码未入库）**：`package.json`（0.10.1→0.10.2）、`src/pages/index.astro`（+411）、`src/pages/blog/index.astro`、`src/data/changelog.ts`（+16）、`src/components/ChangelogRelease.astro`、`public/download/mokakit-doc-desensitize.html`。
  - **记忆文件 4 个**：`.workbuddy/memory/2026-11-04.md`、`KNOWLEDGE_BASE.md`、`MEMORY.md`、`TODAY.md`（自动化自身跳过日志）。
  - 另有 4 个未跟踪新文件（不触发护栏，但属 v0.10.2 批次建议一并入库）：`.workbuddy/memory/2026-11-11.md`、`docs/PubHub-匹配度分析-2026-11-04.md`、`src/content/blog/timezone-conversion-pitfalls.md`、`src/content/tips/sensitive-file-local-desensitize.md`。
- git 状态：HEAD 仍为 `fd3695f`（本地与 origin/master 对齐），全部改动未 commit / 未 push。
- ⚠️ **死锁第 21 天（有效跳过：11-02~11-08 七次 + 11-10 两次 + 11-11 三次 + 11-12 + 11-13 + 11-14 + 11-15 + 11-17 两次 + 11-18 + 11-19 + 今日；11-16 未运行）**：主拦截仍为 v0.10.2 上线批次（10 个已跟踪文件），即使只提交 TODAY.md 也不解锁；需一次性显式路径提交（解锁命令见 11-11 20:16 段，禁 git add -A；commit 即解锁，push 留人工走 KB 代理流程）。v0.10.2 已上线 10 天代码仍未入库，回滚风险与遗忘成本逐日上升，建议旺财优先处置。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，不写文件、history.json 未变、git status 计数 14 不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮将选中）：bill-split（life，107 天陈旧）/ bmi-calculator（calc，107 天）/ countdown-timer（life，107 天，候选池 282）——与 10-30 skipped 计划同批（硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。

---

# 2026-11-21 每日工具升级（20:00 定时槽）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（10 个已跟踪 M，与 11-11~11-20 完全同一批、已晾 11 天，无任何新增人工改动）：
  - **v0.10.2 上线批次（11-11 09:25-09:28 改动，站点 09:51 已上线、代码未入库）**：`package.json`（0.10.1→0.10.2）、`src/pages/index.astro`（+411）、`src/pages/blog/index.astro`、`src/data/changelog.ts`（+16）、`src/components/ChangelogRelease.astro`、`public/download/mokakit-doc-desensitize.html`。
  - **记忆文件 4 个**：`.workbuddy/memory/2026-11-04.md`、`KNOWLEDGE_BASE.md`、`MEMORY.md`、`TODAY.md`（自动化自身跳过日志）。
  - 另有 4 个未跟踪新文件（不触发护栏，但属 v0.10.2 批次建议一并入库）：`.workbuddy/memory/2026-11-11.md`、`docs/PubHub-匹配度分析-2026-11-04.md`、`src/content/blog/timezone-conversion-pitfalls.md`、`src/content/tips/sensitive-file-local-desensitize.md`。
- git 状态：HEAD 仍为 `fd3695f`（本地与 origin/master 对齐），全部改动未 commit / 未 push。
- ⚠️ **死锁第 22 天（有效跳过：11-02~11-08 七次 + 11-10 两次 + 11-11 三次 + 11-12 + 11-13 + 11-14 + 11-15 + 11-17 两次 + 11-18 + 11-19 + 11-20 + 今日；11-16 未运行）**：主拦截仍为 v0.10.2 上线批次（10 个已跟踪文件），即使只提交 TODAY.md 也不解锁；需一次性显式路径提交（解锁命令见 11-11 20:16 段，禁 git add -A；commit 即解锁，push 留人工走 KB 代理流程）。v0.10.2 已上线 11 天代码仍未入库，回滚风险与遗忘成本逐日上升，建议旺财优先处置。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，不写文件、history.json 未变、git status 计数 10 不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮将选中）：bill-split（life，108 天陈旧）/ bmi-calculator（calc，108 天）/ countdown-timer（life，108 天，候选池 282）——与 10-30 skipped 计划同批（硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。

---

# 2026-11-22 每日工具升级（20:00 定时槽）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（10 个已跟踪 M，与 11-11~11-21 完全同一批、已晾 12 天，无任何新增人工改动）：
  - **v0.10.2 上线批次（11-11 09:25-09:28 改动，站点 09:51 已上线、代码未入库）**：`package.json`（0.10.1→0.10.2）、`src/pages/index.astro`（+411）、`src/pages/blog/index.astro`、`src/data/changelog.ts`（+16）、`src/components/ChangelogRelease.astro`、`public/download/mokakit-doc-desensitize.html`。
  - **记忆文件 4 个**：`.workbuddy/memory/2026-11-04.md`、`KNOWLEDGE_BASE.md`、`MEMORY.md`、`TODAY.md`（自动化自身跳过日志）。
  - 另有 4 个未跟踪新文件（不触发护栏，但属 v0.10.2 批次建议一并入库）：`.workbuddy/memory/2026-11-11.md`、`docs/PubHub-匹配度分析-2026-11-04.md`、`src/content/blog/timezone-conversion-pitfalls.md`、`src/content/tips/sensitive-file-local-desensitize.md`。
- git 状态：HEAD 仍为 `fd3695f`（本地与 origin/master 对齐），全部改动未 commit / 未 push。
- ⚠️ **死锁第 23 天（有效跳过：11-02~11-08 七次 + 11-10 两次 + 11-11 三次 + 11-12~11-15 四次 + 11-17 两次 + 11-18 + 11-19 + 11-20 + 11-21 + 今日；11-16 未运行）**：主拦截仍为 v0.10.2 上线批次（10 个已跟踪文件），即使只提交 TODAY.md 也不解锁；需一次性显式路径提交（解锁命令见 11-11 20:16 段，禁 git add -A；commit 即解锁，push 留人工走 KB 代理流程）。v0.10.2 已上线 12 天代码仍未入库，回滚风险与遗忘成本逐日上升，建议旺财优先处置。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，不写文件、history.json 未变、git status 计数 14 不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮将选中）：bill-split（life，110 天陈旧）/ bmi-calculator（calc，110 天）/ countdown-timer（life，110 天，候选池 282）——与 10-30 skipped 计划同批（硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。

---

# 2026-11-23 每日工具升级（20:00 定时槽 · 22:32 延迟触发执行）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（10 个已跟踪 M，与 11-11~11-22 完全同一批、已晾 12 天，无任何新增人工改动）：
  - **v0.10.2 上线批次（11-11 09:25-09:28 改动，站点 09:51 已上线、代码未入库）**：`package.json`（0.10.1→0.10.2）、`src/pages/index.astro`（+411）、`src/pages/blog/index.astro`、`src/data/changelog.ts`（+16）、`src/components/ChangelogRelease.astro`、`public/download/mokakit-doc-desensitize.html`。
  - **记忆文件 4 个**：`.workbuddy/memory/2026-11-04.md`、`KNOWLEDGE_BASE.md`、`MEMORY.md`、`TODAY.md`（自动化自身跳过日志）。
  - 另有 4 个未跟踪新文件（不触发护栏，但属 v0.10.2 批次建议一并入库）：`.workbuddy/memory/2026-11-11.md`、`docs/PubHub-匹配度分析-2026-11-04.md`、`src/content/blog/timezone-conversion-pitfalls.md`、`src/content/tips/sensitive-file-local-desensitize.md`。
- git 状态：HEAD 仍为 `fd3695f`（本地与 origin/master 对齐），全部改动未 commit / 未 push。
- ⚠️ **死锁第 24 天（有效跳过：11-02~11-08 七次 + 11-10 两次 + 11-11 三次 + 11-12~11-15 四次 + 11-17 两次 + 11-18 + 11-19 + 11-20 + 11-21 + 11-22 + 今日；11-16 未运行）**：主拦截仍为 v0.10.2 上线批次（10 个已跟踪文件），即使只提交 TODAY.md 也不解锁；需一次性显式路径提交（解锁命令见 11-11 20:16 段，禁 git add -A；commit 即解锁，push 留人工走 KB 代理流程）。v0.10.2 已上线 12 天代码仍未入库，回滚风险与遗忘成本逐日上升，建议旺财优先处置。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，不写文件、history.json 未变、git status 已跟踪 M 计数 10 不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮将选中）：bill-split（life，110 天陈旧）/ bmi-calculator（calc，110 天）/ countdown-timer（life，110 天，候选池 282）——与 10-30 skipped 计划同批（硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。

---

# 2026-11-24 每日工具升级（20:00 定时槽）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（10 个已跟踪 M，与 11-11~11-23 完全同一批、已晾 13 天，无任何新增人工改动）：
  - **v0.10.2 上线批次（11-11 09:25-09:28 改动，站点 09:51 已上线、代码未入库）**：`package.json`（0.10.1→0.10.2）、`src/pages/index.astro`（+411）、`src/pages/blog/index.astro`、`src/data/changelog.ts`（+16）、`src/components/ChangelogRelease.astro`、`public/download/mokakit-doc-desensitize.html`。
  - **记忆文件 4 个**：`.workbuddy/memory/2026-11-04.md`、`KNOWLEDGE_BASE.md`、`MEMORY.md`、`TODAY.md`（自动化自身跳过日志）。
  - 另有 4 个未跟踪新文件（不触发护栏，但属 v0.10.2 批次建议一并入库）：`.workbuddy/memory/2026-11-11.md`、`docs/PubHub-匹配度分析-2026-11-04.md`、`src/content/blog/timezone-conversion-pitfalls.md`、`src/content/tips/sensitive-file-local-desensitize.md`。
- git 状态：HEAD 仍为 `fd3695f`（本地与 origin/master 对齐），全部改动未 commit / 未 push。
- ⚠️ **死锁第 25 天（有效跳过：11-02~11-08 七次 + 11-10 两次 + 11-11 三次 + 11-12~11-15 四次 + 11-17 两次 + 11-18~11-23 六次 + 今日；11-16 未运行）**：主拦截仍为 v0.10.2 上线批次（10 个已跟踪文件），即使只提交 TODAY.md 也不解锁；需一次性显式路径提交（解锁命令见 11-11 20:16 段，禁 git add -A；commit 即解锁，push 留人工走 KB 代理流程）。v0.10.2 已上线 13 天代码仍未入库，回滚风险与遗忘成本逐日上升，建议旺财优先处置。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，不写文件、history.json 未变、git status 已跟踪 M 计数 10 不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮将选中）：bill-split（life，111 天陈旧）/ bmi-calculator（calc，111 天）/ countdown-timer（life，111 天，候选池 282）——与 10-30 skipped 计划同批（硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。

---

# 2026-11-26 每日工具升级（早间槽）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（10 个已跟踪 M，与 11-11~11-24 完全同一批、已晾 14 天，无任何新增人工改动；11-25 两个定时槽本机未运行，未产生记录）：
  - **v0.10.2 上线批次（11-11 09:25-09:28 改动，站点 09:51 已上线、代码未入库）**：`package.json`（0.10.1→0.10.2）、`src/pages/index.astro`（+411）、`src/pages/blog/index.astro`、`src/data/changelog.ts`（+16）、`src/components/ChangelogRelease.astro`、`public/download/mokakit-doc-desensitize.html`。
  - **记忆文件 4 个**：`.workbuddy/memory/2026-11-04.md`、`KNOWLEDGE_BASE.md`、`MEMORY.md`、`TODAY.md`（自动化自身跳过日志）。
  - 另有 4 个未跟踪新文件（不触发护栏，但属 v0.10.2 批次建议一并入库）：`.workbuddy/memory/2026-11-11.md`、`docs/PubHub-匹配度分析-2026-11-04.md`、`src/content/blog/timezone-conversion-pitfalls.md`、`src/content/tips/sensitive-file-local-desensitize.md`。
- git 状态：HEAD 仍为 `fd3695f`（本地与 origin/master 对齐），全部改动未 commit / 未 push。
- ⚠️ **死锁第 26 天（有效跳过：11-02~11-08 七次 + 11-10 两次 + 11-11 三次 + 11-12~11-15 四次 + 11-17 两次 + 11-18~11-24 七次 + 今日；11-16、11-25 未运行）**：主拦截仍为 v0.10.2 上线批次（10 个已跟踪文件），即使只提交 TODAY.md 也不解锁；需一次性显式路径提交（解锁命令见 11-11 20:16 段，禁 git add -A；commit 即解锁，push 留人工走 KB 代理流程）。v0.10.2 已上线 15 天代码仍未入库，回滚风险与遗忘成本逐日上升，建议旺财优先处置。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，不写文件、history.json 未变、git status 已跟踪 M 计数 10 不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮将选中）：bill-split（life，114 天陈旧）/ bmi-calculator（calc，114 天）/ countdown-timer（life，114 天，候选池 282）——与 10-30 skipped 计划同批（硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。

---

# 2026-11-26 每日工具升级（20:00 定时槽）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（10 个已跟踪 M，与 11-11~11-26 早间完全同一批、已晾 15 天，无任何新增人工改动）：
  - **v0.10.2 上线批次（11-11 09:25-09:28 改动，站点 09:51 已上线、代码未入库）**：`package.json`（0.10.1→0.10.2）、`src/pages/index.astro`（+411）、`src/pages/blog/index.astro`、`src/data/changelog.ts`（+16）、`src/components/ChangelogRelease.astro`、`public/download/mokakit-doc-desensitize.html`。
  - **记忆文件 4 个**：`.workbuddy/memory/2026-11-04.md`、`KNOWLEDGE_BASE.md`、`MEMORY.md`、`TODAY.md`（自动化自身跳过日志）。
  - 另有 4 个未跟踪新文件（不触发护栏，但属 v0.10.2 批次建议一并入库）：`.workbuddy/memory/2026-11-11.md`、`docs/PubHub-匹配度分析-2026-11-04.md`、`src/content/blog/timezone-conversion-pitfalls.md`、`src/content/tips/sensitive-file-local-desensitize.md`。
- git 状态：HEAD 仍为 `fd3695f`（本地与 origin/master 对齐），全部改动未 commit / 未 push。
- ⚠️ **死锁第 27 天（有效跳过：11-02~11-08 七次 + 11-10 两次 + 11-11 三次 + 11-12~11-15 四次 + 11-17 两次 + 11-18~11-24 七次 + 11-26 早间 + 今日；11-16、11-25 未运行）**：主拦截仍为 v0.10.2 上线批次（10 个已跟踪文件），即使只提交 TODAY.md 也不解锁；需一次性显式路径提交（解锁命令见 11-11 20:16 段，禁 git add -A；commit 即解锁，push 留人工走 KB 代理流程）。v0.10.2 已上线 15 天代码仍未入库，回滚风险与遗忘成本逐日上升，建议旺财优先处置。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，不写文件、history.json 未变、git status 已跟踪 M 计数 10 不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮将选中）：bill-split（life，114 天陈旧）/ bmi-calculator（calc，114 天）/ countdown-timer（life，114 天，候选池 282）——与 10-30 skipped 计划同批（硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。

---

# 2026-11-28 每日工具升级（13:13 触发执行）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（10 个已跟踪 M，与 11-11~11-26 完全同一批、已晾 17 天，无任何新增人工改动；11-27 定时槽本机未运行、无记录）：
  - **v0.10.2 上线批次（11-11 09:25-09:28 改动，站点 09:51 已上线、代码未入库）**：`package.json`（0.10.1→0.10.2）、`src/pages/index.astro`（+411）、`src/pages/blog/index.astro`、`src/data/changelog.ts`（+16）、`src/components/ChangelogRelease.astro`、`public/download/mokakit-doc-desensitize.html`。
  - **记忆文件 4 个**：`.workbuddy/memory/2026-11-04.md`、`KNOWLEDGE_BASE.md`、`MEMORY.md`、`TODAY.md`（自动化自身跳过日志）。
  - 另有 4 个未跟踪新文件（不触发护栏，但属 v0.10.2 批次建议一并入库）：`.workbuddy/memory/2026-11-11.md`、`docs/PubHub-匹配度分析-2026-11-04.md`、`src/content/blog/timezone-conversion-pitfalls.md`、`src/content/tips/sensitive-file-local-desensitize.md`。
- git 状态：HEAD 仍为 `fd3695f`（本地与 origin/master 双向对齐），全部改动未 commit / 未 push。
- ⚠️ **死锁第 28 天（有效跳过：11-02~11-08 七次 + 11-10 两次 + 11-11 三次 + 11-12~11-15 四次 + 11-17 两次 + 11-18~11-24 七次 + 11-26 两次 + 今日；11-16、11-25、11-27 未运行）**：主拦截仍为 v0.10.2 上线批次（10 个已跟踪文件），即使只提交 TODAY.md 也不解锁；需一次性显式路径提交（解锁命令见 11-11 20:16 段，禁 git add -A；commit 即解锁，push 留人工走 KB 代理流程）。v0.10.2 已上线 17 天代码仍未入库，回滚风险与遗忘成本逐日上升，建议旺财优先处置。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，不写文件、history.json 未变、git status 已跟踪 M 计数 10 不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮将选中）：bill-split（life，116 天陈旧）/ bmi-calculator（calc，116 天）/ countdown-timer（life，116 天，候选池 282）——与 10-30 skipped 计划同批（硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。

---

# 2026-11-28 每日工具升级（20:00 定时槽 · 同日第二次触发）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（10 个已跟踪 M，与 11-11~11-28 早间完全同一批、已晾 17 天，无任何新增人工改动；11-27 定时槽本机未运行、无记录）：
  - **v0.10.2 上线批次（11-11 09:25-09:28 改动，站点 09:51 已上线、代码未入库）**：`package.json`（0.10.1→0.10.2）、`src/pages/index.astro`（+411）、`src/pages/blog/index.astro`、`src/data/changelog.ts`（+16）、`src/components/ChangelogRelease.astro`、`public/download/mokakit-doc-desensitize.html`。
  - **记忆文件 4 个**：`.workbuddy/memory/2026-11-04.md`、`KNOWLEDGE_BASE.md`、`MEMORY.md`、`TODAY.md`（自动化自身跳过日志）。
  - 另有 4 个未跟踪新文件（不触发护栏，但属 v0.10.2 批次建议一并入库）：`.workbuddy/memory/2026-11-11.md`、`docs/PubHub-匹配度分析-2026-11-04.md`、`src/content/blog/timezone-conversion-pitfalls.md`、`src/content/tips/sensitive-file-local-desensitize.md`。
- git 状态：HEAD 仍为 `fd3695f`（本地与 origin/master 双向对齐），全部改动未 commit / 未 push。
- ⚠️ **死锁第 28 天（同日第二次，有效跳过计数不变：11-02~11-08 七次 + 11-10 两次 + 11-11 三次 + 11-12~11-15 四次 + 11-17 两次 + 11-18~11-24 七次 + 11-26 两次 + 11-28 两次；11-16、11-25、11-27 未运行）**：主拦截仍为 v0.10.2 上线批次（10 个已跟踪文件），即使只提交 TODAY.md 也不解锁；需一次性显式路径提交（解锁命令见 11-11 20:16 段，禁 git add -A；commit 即解锁，push 留人工走 KB 代理流程）。v0.10.2 已上线 17 天代码仍未入库，回滚风险与遗忘成本逐日上升，建议旺财优先处置。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，不写文件、history.json 未变、git status 已跟踪 M 计数 10 不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮将选中）：bill-split（life，116 天陈旧）/ bmi-calculator（calc，116 天）/ countdown-timer（life，116 天，候选池 282）——与 10-30 skipped 计划同批（硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。

---

# 2026-11-29 每日工具升级（20:00 定时槽）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（10 个已跟踪 M，与 11-11~11-28 完全同一批、已晾 18 天，无任何新增人工改动）：
  - **v0.10.2 上线批次（11-11 09:25-09:28 改动，站点 09:51 已上线、代码未入库）**：`package.json`（0.10.1→0.10.2）、`src/pages/index.astro`（+411）、`src/pages/blog/index.astro`、`src/data/changelog.ts`（+16）、`src/components/ChangelogRelease.astro`、`public/download/mokakit-doc-desensitize.html`。
  - **记忆文件 4 个**：`.workbuddy/memory/2026-11-04.md`、`KNOWLEDGE_BASE.md`、`MEMORY.md`、`TODAY.md`（自动化自身跳过日志）。
  - 另有 4 个未跟踪新文件（不触发护栏，但属 v0.10.2 批次建议一并入库）：`.workbuddy/memory/2026-11-11.md`、`docs/PubHub-匹配度分析-2026-11-04.md`、`src/content/blog/timezone-conversion-pitfalls.md`、`src/content/tips/sensitive-file-local-desensitize.md`。
- git 状态：HEAD 仍为 `fd3695f`（本地与 origin/master 双向对齐），全部改动未 commit / 未 push。
- ⚠️ **死锁第 29 天（有效跳过 30 次：11-02~11-08 七次 + 11-10 两次 + 11-11 三次 + 11-12~11-15 四次 + 11-17 两次 + 11-18~11-24 七次 + 11-26 两次 + 11-28 两次 + 11-29；11-16、11-25、11-27 未运行）**：主拦截仍为 v0.10.2 上线批次（10 个已跟踪文件），即使只提交 TODAY.md 也不解锁；需一次性显式路径提交（解锁命令见 11-11 20:16 段，禁 git add -A；commit 即解锁，push 留人工走 KB 代理流程）。v0.10.2 已上线 18 天代码仍未入库，回滚风险与遗忘成本逐日上升，建议旺财优先处置。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，不写文件、history.json 未变、git status 已跟踪 M 计数 10 不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮将选中）：bill-split（life，116 天陈旧）/ bmi-calculator（calc，116 天）/ countdown-timer（life，116 天，候选池 282）——与 10-30 skipped 计划同批（硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。

---

# 2026-11-30 每日工具升级（20:00 定时槽）

- 结果：**跳过**（安全前提不满足：git 已跟踪文件存在未提交改动，触发硬护栏，未执行任何升级）。
- 未提交改动构成（10 个已跟踪 M，与 11-11~11-29 完全同一批、已晾 19 天，无任何新增人工改动）：
  - **v0.10.2 上线批次（11-11 09:25-09:28 改动，站点 09:51 已上线、代码未入库）**：`package.json`（0.10.1→0.10.2）、`src/pages/index.astro`（+411）、`src/pages/blog/index.astro`、`src/data/changelog.ts`（+16）、`src/components/ChangelogRelease.astro`、`public/download/mokakit-doc-desensitize.html`。
  - **记忆文件 4 个**：`.workbuddy/memory/2026-11-04.md`、`KNOWLEDGE_BASE.md`、`MEMORY.md`、`TODAY.md`（自动化自身跳过日志）。
  - 另有 4 个未跟踪新文件（不触发护栏，但属 v0.10.2 批次建议一并入库）：`.workbuddy/memory/2026-11-11.md`、`docs/PubHub-匹配度分析-2026-11-04.md`、`src/content/blog/timezone-conversion-pitfalls.md`、`src/content/tips/sensitive-file-local-desensitize.md`。
- git 状态：HEAD 仍为 `fd3695f`（本地与 origin/master 双向对齐），全部改动未 commit / 未 push。
- ⚠️ **死锁第 30 天（有效跳过 31 次：11-02~11-08 七次 + 11-10 两次 + 11-11 三次 + 11-12~11-15 四次 + 11-17 两次 + 11-18~11-24 七次 + 11-26 两次 + 11-28 两次 + 11-29 + 今日；11-16、11-25、11-27 未运行）**：主拦截仍为 v0.10.2 上线批次（10 个已跟踪文件），即使只提交 TODAY.md 也不解锁；需一次性显式路径提交（解锁命令见 11-11 20:16 段，禁 git add -A；commit 即解锁，push 留人工走 KB 代理流程）。**v0.10.2 已上线 19 天代码仍未入库，已接近一个月，回滚风险与遗忘成本极高，强烈建议旺财优先处置**。
- 未执行选人升级（仅只读跑 pick-stale-tools.mjs 取预报，不写文件、history.json 未变、git status 已跟踪 M 计数 10 不变），未改任何源码，未跑 check:all / mcp:build / build。
- 明日预报（仓库干净后下轮将选中）：bill-split（life，117 天陈旧）/ bmi-calculator（calc，117 天）/ countdown-timer（life，117 天，候选池 282）——与 10-30 skipped 计划同批（硬伤清单仍适用：bill-split 余数分摊未实现、bmi-calculator WHO/中国标准切换未实现、countdown-timer 到期弹窗与节日快捷目标未实现）。

---

# 2026-12-01 每日工具升级（20:00 定时槽 · 22:02 触发）

- 结果：**跳过**（安全前提不满足：10 个已跟踪文件未提交，`git diff --quiet` 返回 1；未执行任何升级）。
- 未提交改动与 11-11~11-30 完全同一批、已晾 20 天：v0.10.2 上线批次 6 个（package.json、src/pages/index.astro、src/pages/blog/index.astro、src/data/changelog.ts、src/components/ChangelogRelease.astro、public/download/mokakit-doc-desensitize.html）+ 记忆文件 4 个（2026-11-04.md、KNOWLEDGE_BASE.md、MEMORY.md、TODAY.md）；另有 4 个未跟踪文件不触发护栏。HEAD 仍为 `fd3695f`。
- 未运行选人脚本、未修改 history.json、未改源码、未跑 check:all / mcp:build / build，未 add / commit / push / 部署。
- ⚠️ **死锁第 31 天（有效跳过 32 次）**：v0.10.2 已上线 20 天代码仍未入库。需旺财显式路径提交上述 10 个已跟踪文件（禁 git add -A）方能解锁；仅提交 TODAY.md 无效。push 与部署继续留人工。

---

# 2026-12-02 每日工具升级（20:00 定时槽）

- 结果：**跳过**（安全前提不满足：10 个已跟踪文件未提交，`git diff --quiet` 返回 1，暂存区干净；与 11-11~12-01 完全同一批、已晾 21 天）。
- 未提交构成：v0.10.2 上线批次 6 个（package.json、src/pages/index.astro、src/pages/blog/index.astro、src/data/changelog.ts、src/components/ChangelogRelease.astro、public/download/mokakit-doc-desensitize.html）+ 记忆文件 4 个；另有 4 个未跟踪文件不触发护栏。HEAD 仍为 `fd3695f`。
- 未运行选人脚本、未修改 history.json、未改源码、未跑 check:all / mcp:build / build，未 add / commit / push / 部署。
- ⚠️ **死锁第 32 天（有效跳过 33 次）**：v0.10.2 已上线 21 天代码仍未入库。需显式路径提交上述 10 个已跟踪文件（禁 git add -A）；push 与部署留人工。

---

# 2026-12-03 每日工具升级（20:00 定时槽 · 21:31 触发）

- 结果：**跳过**（安全前提不满足：10 个已跟踪文件未提交，`git diff --quiet` 返回 1；暂存区干净，`git diff --cached --quiet` 返回 0）。
- 未提交构成与 11-11~12-02 完全同一批、已晾 22 天：v0.10.2 上线批次 6 个（package.json、src/pages/index.astro、src/pages/blog/index.astro、src/data/changelog.ts、src/components/ChangelogRelease.astro、public/download/mokakit-doc-desensitize.html）+ 记忆文件 4 个；另有 4 个未跟踪文件不触发护栏。HEAD 仍为 `fd3695f`。
- 未运行选人脚本、未修改 history.json、未改源码、未跑 check:all / mcp:build / build，未 add / commit / push / 部署。
- ⚠️ **死锁第 33 天（有效跳过 34 次）**：v0.10.2 已上线 22 天代码仍未入库。需显式路径提交上述 10 个已跟踪文件（禁 git add -A）；push 与部署留人工。

---

# 2026-12-04 每日工具升级（20:00 定时槽）

- 结果：**跳过**（安全前提不满足：13 个已跟踪文件未提交，`git diff --quiet` 返回 1；暂存区干净，`git diff --cached --quiet` 返回 0）。
- 未提交构成：原 10 个（v0.10.2 上线批次 6 个 + 记忆文件 4 个）+ 12-03/12-04 手动 3D 打印工具批次 3 个已跟踪文件（`deploy/mcp/catalog.json`、`src/components/WidgetHost.astro`、`src/config/site.ts`）。另有 12 个未跟踪文件/目录，不触发护栏，包括 12-03/12-04 日志、3D 打印五工具目录及既有未跟踪内容。HEAD 仍为 `fd3695f`。
- 未运行选人脚本、未修改 history.json、未改源码、未跑 check:all / mcp:build / build，未 add / commit / push / 部署。
- ⚠️ **死锁第 34 天（有效跳过 35 次）**：v0.10.2 已上线 23 天代码仍未入库，12-03/12-04 新工具批次也未入库。需人工核对后显式路径提交全部已跟踪改动（禁 git add -A）；push 与部署留人工。

---

# 2026-12-05 每日工具升级（20:00 定时槽）

- 结果：**跳过**（安全前提不满足：13 个已跟踪文件未提交，`git diff --quiet` 返回 1；暂存区干净，`git diff --cached --quiet` 返回 0）。
- 未提交构成与 12-04 完全同一批：v0.10.2 上线批次 6 个 + 记忆文件 4 个 + 3D 打印工具批次 3 个已跟踪文件（`deploy/mcp/catalog.json`、`src/components/WidgetHost.astro`、`src/config/site.ts`）；另有未跟踪 3D 打印工具目录及既有内容，不触发护栏。HEAD 仍为 `fd3695f`。
- 未运行选人脚本、未修改 history.json、未改源码、未跑 check:all / mcp:build / build，未 add / commit / push / 部署。
- ⚠️ **死锁第 35 天（有效跳过 36 次）**：v0.10.2 已上线 24 天代码仍未入库，3D 打印工具批次亦未入库。需人工核对后显式路径提交全部 13 个已跟踪文件（禁 git add -A）；push 与部署留人工。

---

# 2026-12-06 每日工具升级（20:00 定时槽）

- 结果：**跳过**（安全前提不满足：13 个已跟踪文件未提交，`git diff --quiet` 返回 1；暂存区干净，`git diff --cached --quiet` 返回 0）。
- 未提交构成与 12-04/12-05 完全同一批：v0.10.2 上线批次 6 个 + 记忆文件 4 个 + 3D 打印工具批次 3 个已跟踪文件（`deploy/mcp/catalog.json`、`src/components/WidgetHost.astro`、`src/config/site.ts`）；另有 12 个未跟踪文件/目录，不触发护栏。HEAD 仍为 `fd3695f`。
- 未运行选人脚本、未修改 history.json、未改源码、未跑 check:all / mcp:build / build，未 add / commit / push / 部署。
- ⚠️ **死锁第 36 天（有效跳过 37 次）**：v0.10.2 已上线 25 天代码仍未入库，3D 打印工具批次亦未入库。需人工核对后显式路径提交全部 13 个已跟踪文件（禁 git add -A）；push 与部署留人工。

---

# 2026-12-07 每日工具升级（20:00 定时槽 · 22:26 触发）

- 结果：**跳过**（安全前提不满足：13 个已跟踪文件未提交，`git diff --quiet` 返回 1；暂存区干净，`git diff --cached --quiet` 返回 0）。与 12-04~12-06 完全同一批、已晾 4 天。
- 未提交构成：v0.10.2 上线批次 6 个 + 记忆文件 4 个 + 3D 打印工具批次 3 个已跟踪文件（`deploy/mcp/catalog.json`、`src/components/WidgetHost.astro`、`src/config/site.ts`）；另有 12 个未跟踪文件/目录，不触发护栏。HEAD 仍为 `fd3695f`。
- 未运行选人脚本、未修改 history.json、未改源码、未跑 check:all / mcp:build / build，未 add / commit / push / 部署。
- ⚠️ **死锁第 37 天（有效跳过 38 次）**：v0.10.2 已上线 26 天代码仍未入库，3D 打印工具批次亦未入库。需人工核对后显式路径提交全部 13 个已跟踪文件（禁 git add -A）；push 与部署留人工。

---

# 2026-12-08 每日工具升级（20:00 定时槽 · 20:25 触发）

- 结果：**跳过**（安全前提不满足：13 个已跟踪文件未提交，`git diff --quiet` 返回 1；暂存区干净，`git diff --cached --quiet` 返回 0）。与 12-04~12-07 完全同一批、已晾 5 天。
- 未提交构成：v0.10.2 上线批次 6 个 + 记忆文件 4 个 + 3D 打印工具批次 3 个已跟踪文件（`deploy/mcp/catalog.json`、`src/components/WidgetHost.astro`、`src/config/site.ts`）；另有 12 个未跟踪文件/目录，不触发护栏。HEAD 仍为 `fd3695f`。
- 未运行选人脚本、未修改 history.json、未改源码、未跑 check:all / mcp:build / build，未 add / commit / push / 部署。
- ⚠️ **死锁第 38 天（有效跳过 39 次）**：v0.10.2 已上线 27 天代码仍未入库，3D 打印工具批次亦未入库。需人工核对后显式路径提交全部 13 个已跟踪文件（禁 git add -A）；push 与部署留人工。

---

# 2026-12-09 每日工具升级（20:00 定时槽）

- 结果：**跳过**（安全前提不满足：13 个已跟踪文件未提交，`git diff --quiet` 返回 1；暂存区干净，`git diff --cached --quiet` 返回 0）。与 12-04~12-08 完全同一批、已晾 6 天。
- 未提交构成：v0.10.2 上线批次 6 个 + 记忆文件 4 个 + 3D 打印工具批次 3 个已跟踪文件（`deploy/mcp/catalog.json`、`src/components/WidgetHost.astro`、`src/config/site.ts`）；另有未跟踪文件/目录，不触发护栏。HEAD 仍为 `fd3695f`。
- 未运行选人脚本、未修改 history.json、未改源码、未跑 check:all / mcp:build / build，未 add / commit / push / 部署。
- ⚠️ **死锁第 39 天（有效跳过 40 次）**：v0.10.2 已上线 28 天代码仍未入库，3D 打印工具批次亦未入库。需人工核对后显式路径提交全部 13 个已跟踪文件（禁 git add -A）；push 与部署留人工。

---

# 2026-12-10 每日工具升级（20:00 定时槽 · 22:30 触发）

- 结果：**跳过**（安全前提不满足：13 个已跟踪文件未提交，`git diff --quiet` 返回 1；暂存区干净，`git diff --cached --quiet` 返回 0）。与 12-04~12-09 完全同一批、已晾 7 天。
- 未提交构成：v0.10.2 上线批次 6 个 + 记忆文件 4 个 + 3D 打印工具批次 3 个已跟踪文件（`deploy/mcp/catalog.json`、`src/components/WidgetHost.astro`、`src/config/site.ts`）；另有未跟踪文件/目录，不触发护栏。HEAD 仍为 `fd3695f`。
- 未运行选人脚本、未修改 history.json、未改源码、未跑 check:all / mcp:build / build，未 add / commit / push / 部署。
- ⚠️ **死锁第 40 天（有效跳过 41 次）**：v0.10.2 已上线 29 天代码仍未入库，3D 打印工具批次亦未入库。需人工核对后显式路径提交全部 13 个已跟踪文件（禁 git add -A）；push 与部署留人工。

---

# 2026-12-11 每日工具升级（20:00 定时槽 · 22:26 触发）

- 结果：**跳过**（安全前提不满足：14 个已跟踪文件未提交，`git diff --quiet` 返回 1；暂存区干净，`git diff --cached --quiet` 返回 0）。HEAD 仍为 `fd3695f`。
- 未提交构成：原 13 个（v0.10.2 上线批次 6 个 + 记忆文件 4 个 + 3D 打印工具批次 3 个）之外，新增 `src/tools/qrcode-generator/Tool.tsx` 1 个已跟踪改动；另有未跟踪文件/目录，不触发护栏。
- 未运行选人脚本、未修改 history.json、未改源码、未跑 check:all / mcp:build / build，未 add / commit / push / 部署。
- ⚠️ **死锁第 41 天（有效跳过 42 次）**：v0.10.2 已上线 30 天代码仍未入库，3D 打印及二维码工具相关改动亦未入库。需人工核对后显式路径提交全部 14 个已跟踪文件解锁（禁 git add -A）；push 与部署留人工。

---

# 2026-12-12 每日工具升级（20:00 定时槽）

- 结果：**跳过**（安全前提不满足：14 个已跟踪文件未提交，`git diff --quiet` 返回 1；暂存区干净，`git diff --cached --quiet` 返回 0）。与 12-11 完全同一批、已晾 1 天，HEAD 仍为 `fd3695f`。
- 未提交构成：v0.10.2 上线批次 6 个 + 记忆文件 4 个 + 3D 打印工具批次 3 个 + `src/tools/qrcode-generator/Tool.tsx`；另有未跟踪文件/目录，不触发护栏。
- 未运行选人脚本、未修改 history.json、未改源码、未跑 check:all / mcp:build / build，未 add / commit / push / 部署。
- ⚠️ **死锁第 42 天（有效跳过 43 次）**：v0.10.2 已上线 31 天代码仍未入库，3D 打印及二维码工具相关改动亦未入库。需人工核对后显式路径提交全部 14 个已跟踪文件解锁（禁 git add -A）；push 与部署留人工。

---

# 2026-12-17 每日工具升级（20:00 定时槽）

- 结果：**跳过**（安全前提不满足：17 个已跟踪文件未提交，`git diff --quiet` 返回 1；暂存区干净，`git diff --cached --quiet` 返回 0）。与 12-14~12-16 为同一批手动改动，HEAD 仍为 `fd3695f`。
- 未运行选人脚本、未修改 history.json、未改源码、未跑 check:all / mcp:build / build，未 add / commit / push / 部署。
- ⚠️ 自动升级持续受阻：v0.10.2 及后续多批手动工具改动仍未入库。需人工核对后用显式路径提交全部 17 个已跟踪文件解锁（禁 git add -A）；push 与部署留人工。
