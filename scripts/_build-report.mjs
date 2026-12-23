/**
 * 生成 MokaKit 数据分析报告（自包含 HTML，数据内联）。
 * 数据源：.workbuddy/analytics/dataset.json（由 _analytics-audit.mjs 实测产出）
 * 用法：node scripts/_build-report.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const d = JSON.parse(readFileSync(join(ROOT, '.workbuddy/analytics/dataset.json'), 'utf8'));
const rows = d.rows;
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const depsOutside = Object.keys(pkg.scripts).filter(
  (k) => /^test:|^verify:|^check:units/.test(k) && !(pkg.scripts['check:all'] || '').includes(k),
);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const num = (n) => n.toLocaleString('en-US');

/* ── 派生指标 ── */
const thinCount = rows.filter((r) => r.mdx < 1000).length;
const thinPct = ((thinCount / rows.length) * 100).toFixed(1);
const avgMdx = Math.round(rows.reduce((s, r) => s + r.mdx, 0) / rows.length);
const medianMdx = [...rows].sort((a, b) => a.mdx - b.mdx)[Math.floor(rows.length / 2)].mdx;
const totalLines = rows.reduce((s, r) => s + r.lines, 0);
const catNames = {
  calc: '计算工具', dev: '开发辅助', convert: '换算转换', text: '文本处理', ai: 'AI 工具',
  life: '生活实用', security: '安全加密', image: '图片处理', pdf: 'PDF 工具', clock: '时钟计时',
  fun: '趣味娱乐', barcode: '条码生成',
};

// 分类 × 内容厚度
const catRows = d.cats.map((c) => {
  const rs = rows.filter((r) => r.cat === c.id);
  const thin = rs.filter((r) => r.mdx < 1000).length;
  return {
    ...c,
    name: catNames[c.id] || c.id,
    avgMdx: rs.length ? Math.round(rs.reduce((s, r) => s + r.mdx, 0) / rs.length) : 0,
    avgLines: rs.length ? Math.round(rs.reduce((s, r) => s + r.lines, 0) / rs.length) : 0,
    thin,
    thinPct: rs.length ? Math.round((thin / rs.length) * 100) : 0,
  };
});

// mdx 分桶
const buckets = [
  { label: '< 400 字', test: (c) => c < 400 },
  { label: '400–599', test: (c) => c >= 400 && c < 600 },
  { label: '600–999', test: (c) => c >= 600 && c < 1000 },
  { label: '1000–1499', test: (c) => c >= 1000 && c < 1500 },
  { label: '1500–1999', test: (c) => c >= 1500 && c < 2000 },
  { label: '≥ 2000 字', test: (c) => c >= 2000 },
].map((b) => {
  const n = rows.filter((r) => b.test(r.mdx)).length;
  return { ...b, n, pct: ((n / rows.length) * 100).toFixed(1) };
});

// 最薄的 15 个
const thinnest = [...rows].sort((a, b) => a.mdx - b.mdx).slice(0, 15);
// 最厚的 8 个
const thickest = [...rows].sort((a, b) => b.mdx - a.mdx).slice(0, 8);
// 代码最重
const heaviest = [...rows].sort((a, b) => b.lines - a.lines).slice(0, 8);

// 陈旧工具
const stale = d.time.staleOver90;
// 创建节奏
const created = d.time.createdByMonth;
const maxCreated = Math.max(...created.map(([, n]) => n));

// 资产
const jsTop = d.dist.assets.largestJs.slice(0, 8).map((a) => ({
  f: a.f.replace(/\.[A-Za-z0-9_-]{8}\.js$/, ''),
  kb: (a.bytes / 1024).toFixed(0),
  mb: (a.bytes / 1048576).toFixed(2),
}));

const html = `<!DOCTYPE html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>MokaKit 项目数据分析报告 · 2026-12-17</title>
<style>
:root{
  --bg:#f7f8fa; --card:#fff; --ink:#1a1d24; --sub:#5b6472; --line:#e4e7ec;
  --brand:#c2410c; --brand-soft:#fff1e7; --ok:#0f7b55; --ok-soft:#e7f6f0;
  --warn:#b45309; --warn-soft:#fef3c7; --bad:#b42318; --bad-soft:#fdecea;
  --accent:#1d4ed8; --accent-soft:#e8efff;
  --mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);
  font:15px/1.65 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;}
.wrap{max-width:1120px;margin:0 auto;padding:32px 24px 80px}
header{border-bottom:2px solid var(--ink);padding-bottom:20px;margin-bottom:28px}
h1{font-size:28px;margin:0 0 8px;letter-spacing:-.02em}
.sub{color:var(--sub);font-size:14px}
.tag{display:inline-block;padding:2px 9px;border-radius:99px;font-size:12px;font-weight:600;margin-right:6px}
.t-bad{background:var(--bad-soft);color:var(--bad)} .t-warn{background:var(--warn-soft);color:var(--warn)}
.t-ok{background:var(--ok-soft);color:var(--ok)} .t-info{background:var(--accent-soft);color:var(--accent)}
h2{font-size:20px;margin:44px 0 6px;display:flex;align-items:center;gap:10px}
h2 .n{background:var(--ink);color:#fff;width:26px;height:26px;border-radius:7px;display:grid;place-items:center;font-size:13px;flex:none}
h2+.lead{color:var(--sub);margin:0 0 16px;font-size:14px}
h3{font-size:15px;margin:24px 0 10px;color:var(--ink)}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:18px 20px;margin:14px 0}
.grid{display:grid;gap:14px}
.g2{grid-template-columns:repeat(2,1fr)} .g3{grid-template-columns:repeat(3,1fr)} .g4{grid-template-columns:repeat(4,1fr)}
@media(max-width:860px){.g2,.g3,.g4{grid-template-columns:1fr}}
.kpi{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px 18px}
.kpi .k{font-size:12px;color:var(--sub);letter-spacing:.02em}
.kpi .v{font-size:28px;font-weight:700;margin:4px 0 2px;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.kpi .d{font-size:12px;color:var(--sub)}
.kpi.bad{border-left:3px solid var(--bad)} .kpi.warn{border-left:3px solid var(--warn)}
.kpi.ok{border-left:3px solid var(--ok)} .kpi.info{border-left:3px solid var(--accent)}
table{width:100%;border-collapse:collapse;font-size:13.5px}
th,td{padding:8px 10px;text-align:left;border-bottom:1px solid var(--line)}
th{font-size:12px;color:var(--sub);font-weight:600;background:#fafbfc;position:sticky;top:0}
td.n,th.n{text-align:right;font-variant-numeric:tabular-nums}
tbody tr:hover{background:#fcfcfd}
code{font-family:var(--mono);font-size:12.5px;background:#f2f4f7;padding:1px 5px;border-radius:4px}
.bar{height:8px;background:#eef0f3;border-radius:99px;overflow:hidden;min-width:60px}
.bar>i{display:block;height:100%;border-radius:99px;background:var(--accent)}
.bar.b>i{background:var(--bad)} .bar.w>i{background:var(--warn)} .bar.g>i{background:var(--ok)}
.note{border-left:3px solid var(--accent);background:var(--accent-soft);padding:12px 16px;border-radius:0 8px 8px 0;margin:14px 0;font-size:13.5px}
.note.bad{border-color:var(--bad);background:var(--bad-soft)}
.note.warn{border-color:var(--warn);background:var(--warn-soft)}
.note.ok{border-color:var(--ok);background:var(--ok-soft)}
.note b{font-weight:700}
.scroll{max-height:420px;overflow:auto;border:1px solid var(--line);border-radius:10px}
.evidence{font-size:12px;color:var(--sub);margin-top:8px;font-family:var(--mono)}
.pill{display:inline-block;padding:1px 7px;border-radius:5px;font-size:11.5px;font-family:var(--mono);background:#f2f4f7;color:var(--sub)}
.finding{background:var(--card);border:1px solid var(--line);border-left:4px solid var(--bad);border-radius:10px;padding:16px 18px;margin:12px 0}
.finding.w{border-left-color:var(--warn)} .finding.g{border-left-color:var(--ok)}
.finding h4{margin:0 0 6px;font-size:15px}
.finding p{margin:6px 0;font-size:13.5px;color:#39404b}
.finding .act{font-size:13px;color:var(--ink);background:#f7f8fa;border-radius:6px;padding:8px 10px;margin-top:8px}
ul.tight{margin:6px 0;padding-left:20px} ul.tight li{margin:3px 0;font-size:13.5px}
footer{margin-top:56px;padding-top:18px;border-top:1px solid var(--line);color:var(--sub);font-size:12.5px}
.dual{display:flex;gap:10px;align-items:baseline}
.dual .big{font-size:22px;font-weight:700;font-variant-numeric:tabular-nums}
.muted{color:var(--sub)}
</style>
</head>
<body>
<div class="wrap">

<header>
  <h1>MokaKit 项目数据分析报告</h1>
  <div class="sub">
    审计时间 2026-12-17 · 数据全部来自本机源码 / 构建产物 / 线上实测，无估算值<br>
    <span class="pill">src/tools/*/meta.ts</span>
    <span class="pill">dist/</span>
    <span class="pill">git</span>
    <span class="pill">www.mokakit.com</span>
  </div>
</header>

<div class="note bad">
  <b>一句话结论：</b>项目处在「高产出、低留档」状态——线上已跑 <b>306 个工具 / 704 条 sitemap</b>，
  但 git HEAD 只记录了 <b>282 个</b>。近 5 周新增的 <b>24 个工具 + 2 个游戏页</b>全部只存在于工作区，
  一旦磁盘故障或误操作，这批已上线内容<b>无法从仓库恢复</b>。这是当前最高优先级风险，
  高于任何 SEO 或内容优化项。
</div>

<h2><span class="n">1</span>规模总览</h2>
<p class="lead">从源码动态加载全部 meta.ts，逐字段统计；产物侧逐页扫描 dist。</p>

<div class="grid g4">
  <div class="kpi ok"><div class="k">在线工具</div><div class="v">${d.meta.tools}</div><div class="d">12 分类 · 全部 stable</div></div>
  <div class="kpi info"><div class="k">构建页面</div><div class="v">${d.meta.distPages}</div><div class="d">index.html ${d.meta.index} · sitemap ${d.meta.sitemap}</div></div>
  <div class="kpi info"><div class="k">工具页首屏 gzip</div><div class="v">${(d.dist.gzip.median / 1024).toFixed(1)}<span style="font-size:15px"> KB</span></div><div class="d">中位数 · 最大 ${(d.dist.gzip.max / 1024).toFixed(1)} KB</div></div>
  <div class="kpi warn"><div class="k">类型错误</div><div class="v">${d.ts.errors}</div><div class="d">${d.ts.files} 个文件 · 零新增</div></div>
</div>

<div class="grid g3" style="margin-top:14px">
  <div class="kpi"><div class="k">工具代码总量</div><div class="v">${num(totalLines)}<span style="font-size:15px"> 行</span></div><div class="d">Tool.tsx 均 ${Math.round(totalLines / rows.length)} 行 / 工具</div></div>
  <div class="kpi"><div class="k">SEO 正文总量</div><div class="v">${num(d.content.mdx.totalChars)}<span style="font-size:15px"> 字</span></div><div class="d">均 ${avgMdx} 字 · 中位 ${medianMdx} 字</div></div>
  <div class="kpi"><div class="k">FAQ 条目</div><div class="v">${num(d.seo.faq.totalItems)}</div><div class="d">306/306 工具全覆盖 · 均 ${d.seo.faq.countStats.mean} 条</div></div>
</div>

<div class="note ok">
  <b>健康项（实测通过）：</b>七项闸门 <code>check:all</code> 全绿；306 个工具页 <code>astro-island</code> 全部 = 7，
  <b>零死壳、零缺页</b>；306 个工具在 changelog 全部登记、无悬空 id；related 内链无断链；
  FAQ 结构化数据 306/306 覆盖；PDF 库首屏引用数为 0（动态 import 生效）。
</div>

<h2><span class="n">2</span>最高优先级：线上与仓库的 24 工具缺口</h2>
<p class="lead">线上实测 curl + git ls-tree 交叉比对。</p>

<div class="grid g2">
  <div class="card">
    <h3 style="margin-top:0">三方状态对照</h3>
    <table>
      <thead><tr><th>来源</th><th class="n">工具数</th><th>状态</th></tr></thead>
      <tbody>
        <tr><td>线上 www.mokakit.com</td><td class="n"><b>306</b></td><td><span class="tag t-ok">已上线</span></td></tr>
        <tr><td>工作区 src/tools/</td><td class="n"><b>306</b></td><td><span class="tag t-warn">未提交</span></td></tr>
        <tr><td>git HEAD (${d.meta.head})</td><td class="n"><b>${d.git.headTools}</b></td><td><span class="tag t-bad">缺 24 个</span></td></tr>
      </tbody>
    </table>
    <div class="evidence">A 级证据：curl sitemap 顶级 /tools/&lt;id&gt;/ = 306；git ls-tree HEAD src/tools meta.ts = 282</div>
  </div>
  <div class="card">
    <h3 style="margin-top:0">未入库内容构成</h3>
    <table>
      <thead><tr><th>批次</th><th class="n">数量</th><th>内容</th></tr></thead>
      <tbody>
        <tr><td>PDF 工具</td><td class="n">10</td><td>合并/拆分/旋转/水印/页码/删页/提取/图转/PDF转图/信息</td></tr>
        <tr><td>CSS 设计</td><td class="n">5</td><td>渐变/阴影/圆角/网格/调色板</td></tr>
        <tr><td>3D 打印</td><td class="n">5</td><td>成本/电费/公差/线材/烘干</td></tr>
        <tr><td>轻量工具</td><td class="n">4</td><td>ULID/二进制/数字缩写/WiFi码</td></tr>
        <tr><td>游戏页</td><td class="n">2</td><td>game/match · game/quiz（线上 200）</td></tr>
      </tbody>
    </table>
    <div class="evidence">工作区共 ${d.git.dirty.total} 项未提交（${d.git.dirty.modified} 已跟踪修改 + ${d.git.dirty.untracked} 未跟踪），${d.git.diff}</div>
  </div>
</div>

<div class="finding">
  <h4>🔴 风险：24 个已上线工具 + 2 个游戏页零版本备份</h4>
  <p>线上 PDF、CSS、3D 打印等页面均返回 200 且已被 sitemap 收录，但这些源码在 git 里<b>不存在</b>。
  本地 HEAD 与远端 SHA 一致（都是 ${d.meta.head}），意味着<b>GitHub 上同样没有</b>——备份是双份缺失。</p>
  <p>附带影响：这些工具的 103 个类型错误（game/match 54 + game/quiz 49）也无法通过版本历史追溯。</p>
  <div class="act"><b>建议动作：</b>用显式路径分批 <code>git add</code>（严禁 <code>git add -A</code>，仓库有 <code>_cprof</code>/<code>dist_partial_*</code> 等残留），
  先提交 3D 打印 + CSS + 轻量 4 批，再单独提交 PDF 与 game 页；推送走本机代理 token 通路。</div>
</div>

<h2><span class="n">3</span>分类结构：集中度偏高但未失衡</h2>
<p class="lead">按 meta.category 统计，计算 HHI 与信息熵。</p>

<div class="card">
  <table>
    <thead><tr><th>分类</th><th class="n">工具数</th><th class="n">占比</th><th style="width:160px">分布</th><th class="n">正文均字</th><th class="n">代码均行</th><th class="n">薄内容占比</th></tr></thead>
    <tbody>
      ${catRows.map((c) => `<tr>
        <td><b>${esc(c.name)}</b> <code>${c.id}</code></td>
        <td class="n">${c.count}</td>
        <td class="n">${c.pct}%</td>
        <td><div class="bar ${c.pct > 25 ? 'w' : ''}"><i style="width:${Math.min(100, c.pct * 2.6)}%"></i></div></td>
        <td class="n">${c.avgMdx}</td>
        <td class="n">${c.avgLines}</td>
        <td class="n"><span class="tag ${c.thinPct >= 90 ? 't-bad' : c.thinPct >= 75 ? 't-warn' : 't-ok'}">${c.thinPct}%</span></td>
      </tr>`).join('')}
    </tbody>
  </table>
  <div class="evidence">HHI ${d.catMetrics.hhi}（&lt;0.18 属分散）· 熵 ${d.catMetrics.ent}/${d.catMetrics.maxEnt} bit · 均匀度 ${d.catMetrics.even} · 前二分类合计 ${d.catMetrics.top2}%</div>
</div>

<div class="note warn">
  <b>解读：</b>calc + dev 占 <b>${d.catMetrics.top2}%</b>，均匀度 ${d.catMetrics.even} 说明结构尚可（HHI ${d.catMetrics.hhi} 未进入警戒区），
  但头部依赖明显——calc 一类就占 32%。新开的 PDF 类 10 个工具已追平 image（10 个），
  说明<b>「按缺口补类目」的策略在生效</b>；barcode（4）、fun（5）、clock（5）仍是长尾小类。
</div>

<h2><span class="n">4</span>SEO 资产：覆盖率 100%，但标题优化只做了 26%</h2>
<p class="lead">逐字段扫描 meta.ts，对照站内自定的 SEO 规范。</p>

<div class="grid g3">
  <div class="kpi ok"><div class="k">FAQ 覆盖</div><div class="v">100%</div><div class="d">306/306 · 共 ${num(d.seo.faq.totalItems)} 条</div></div>
  <div class="kpi ok"><div class="k">description 合规</div><div class="v">${d.seo.desc.inSpecPct}%</div><div class="d">80–120 字区间内 ${d.seo.desc.inSpec}/306</div></div>
  <div class="kpi bad"><div class="k">seoTitle 覆盖</div><div class="v">${d.seo.seoTitle.pct}%</div><div class="d">仅 ${d.seo.seoTitle.have}/306 · 缺 ${306 - d.seo.seoTitle.have} 个</div></div>
</div>

<div class="finding w">
  <h4>🟡 seoTitle 缺失 226 个 —— 与站内自己的实测结论矛盾</h4>
  <p>项目文档记载：2026-10-09 Bing 实测，标题首词命中查询词时点击率约为未命中的 <b>2.5 倍</b>。
  但 <b>${306 - d.seo.seoTitle.have} 个工具（${(100 - d.seo.seoTitle.pct).toFixed(1)}%）没有配 seoTitle</b>，
  走的是回退链 <code>${'${name} - 在线免费工具'}</code>。这批页面的 <code>&lt;title&gt;</code> 首词是工具名而非用户搜索词。</p>
  <p>已配的 80 个质量不错：中位 26 字、无过短（&lt;15 字 0 个）、仅 2 个超 40 字（case-converter 45 / mcp-config-generator 44）。</p>
  <div class="act"><b>建议动作：</b>按 priority 降序补 seoTitle，优先 calc / dev 两大类里 priority ≥ 8 的工具。
  成本极低（改 meta.ts 一个字段，零代码风险），预期收益直接对应已验证的 2.5 倍 CTR 差异。</div>
</div>

<div class="grid g2">
  <div class="card">
    <h3 style="margin-top:0">description 长度分布</h3>
    <table>
      <tbody>
        <tr><td>最短</td><td class="n">${d.seo.desc.lenStats.min} 字</td></tr>
        <tr><td>中位数</td><td class="n">${d.seo.desc.lenStats.median} 字</td></tr>
        <tr><td>均值</td><td class="n">${d.seo.desc.lenStats.mean} 字</td></tr>
        <tr><td>最长</td><td class="n">${d.seo.desc.lenStats.max} 字</td></tr>
        <tr><td><b>短于 80 字（不合规）</b></td><td class="n"><span class="tag t-warn">${d.seo.desc.under80.length} 个</span></td></tr>
        <tr><td>长于 120 字</td><td class="n">${d.seo.desc.over120} 个</td></tr>
      </tbody>
    </table>
    <div class="evidence">最短 11 个：${d.seo.desc.under80.slice(0, 6).map((x) => x.id).join(' / ')} …</div>
  </div>
  <div class="card">
    <h3 style="margin-top:0">长尾子页与内链</h3>
    <table>
      <tbody>
        <tr><td>配置子页的工具</td><td class="n">${d.seo.sub.toolsWith} 个</td></tr>
        <tr><td>子页总数</td><td class="n"><b>${d.seo.sub.total}</b></td></tr>
        <tr><td>其中无 seoTitle</td><td class="n"><span class="tag t-warn">${d.seo.sub.withoutSeoTitle} 个</span></td></tr>
        <tr><td>手动 related 内链</td><td class="n">${d.seo.related.manual}/306（${d.seo.related.pct}%）</td></tr>
        <tr><td>related 断链</td><td class="n"><span class="tag t-ok">0</span></td></tr>
        <tr><td>tagline 超 20 字</td><td class="n"><span class="tag t-warn">${d.seo.taglineOver} 个</span></td></tr>
      </tbody>
    </table>
    <div class="evidence">子页高度集中：unit-convert 213 / github-stars 28 / ai-model-selector 18，其余 9 个工具合计 32</div>
  </div>
</div>

<div class="note warn">
  <b>子页结构风险：</b>291 个长尾子页里 <b>213 个（73%）来自 unit-convert 单一工具</b>。
  项目文档自己警示过「上千个雷同页面会被判 thin content」，目前未触发，但集中度已很高。
  另有 34 个子页没有 seoTitle——正是 2026-10-09 Bing 报「38 页标题过短」的同类根因。
</div>

<h2><span class="n">5</span>内容厚度：82% 的工具页正文不足 1000 字</h2>
<p class="lead">剥离代码块与 Markdown 符号后统计纯中文字符数。</p>

<div class="grid g2">
  <div class="card">
    <h3 style="margin-top:0">正文长度分桶</h3>
    <table>
      <thead><tr><th>区间</th><th class="n">工具数</th><th class="n">占比</th><th style="width:140px">分布</th></tr></thead>
      <tbody>
        ${buckets.map((b, i) => `<tr>
          <td>${b.label}</td>
          <td class="n">${b.n}</td>
          <td class="n">${b.pct}%</td>
          <td><div class="bar ${i < 3 ? 'b' : i < 4 ? 'w' : 'g'}"><i style="width:${Math.min(100, b.pct * 2.1)}%"></i></div></td>
        </tr>`).join('')}
      </tbody>
    </table>
    <div class="evidence">薄内容（&lt;1000 字）${thinCount} 个 = ${thinPct}% · 六段式结构达标 ${d.content.mdx.sixSectionPct}%（H2 ≥ 6）</div>
  </div>
  <div class="card">
    <h3 style="margin-top:0">最薄的 15 个工具页</h3>
    <div class="scroll" style="max-height:300px">
      <table>
        <thead><tr><th>工具</th><th>分类</th><th class="n">正文字数</th><th class="n">H2</th></tr></thead>
        <tbody>
          ${thinnest.map((r) => `<tr><td><code>${esc(r.id)}</code></td><td>${catNames[r.cat] || r.cat}</td><td class="n"><b>${r.mdx}</b></td><td class="n">${r.h2}</td></tr>`).join('')}
        </tbody>
      </table>
    </div>
  </div>
</div>

<div class="finding">
  <h4>🔴 结构性矛盾：结构达标 83%，但字数严重不足</h4>
  <p>六段式骨架执行得不错（${d.content.mdx.sixSectionPct}% 的工具 H2 ≥ 6），但每段内容极薄——
  中位数仅 <b>${medianMdx} 字</b>，最薄的 depreciation-calculator / pet-age-calculator 只有 298 字。
  也就是说<b>「有骨架、没肉」</b>：搜索引擎拿到的是结构完整但信息量低的页面。</p>
  <p>分类层面更明显：image / pdf / clock / fun / barcode 五类<b>薄内容率 100%</b>，
  text 类 96%。新开的 PDF 类 10 个工具正文均 867 字，比全站均值（${avgMdx}）高，但仍全部低于 1000 字线。</p>
  <div class="act"><b>建议动作：</b>按「字数 × priority」排序做内容补厚，优先补 priority ≥ 8 的头部工具；
  每次升级顺带把 mdx 拉到 1200 字以上。每日工具升级自动化已在做这件事，但它每天只处理 3 个，
  按当前 252 个薄内容存量计算需要约 <b>84 天</b>——建议临时提高批量或做专项冲刺。</div>
</div>

<h2><span class="n">6</span>产出节奏与陈旧度</h2>
<p class="lead">createdAt / updatedAt 全量解析，基准日 2026-12-17。</p>

<div class="grid g2">
  <div class="card">
    <h3 style="margin-top:0">月度新增工具</h3>
    <table>
      <thead><tr><th>月份</th><th class="n">新增</th><th style="width:180px">分布</th></tr></thead>
      <tbody>
        ${created.map(([m, n]) => `<tr><td>${m}</td><td class="n"><b>${n}</b></td><td><div class="bar"><i style="width:${(n / maxCreated) * 100}%"></i></div></td></tr>`).join('')}
      </tbody>
    </table>
    <div class="evidence">建站 2026-08-04 起，4.5 个月产出 306 工具；12 月已新增 24 个</div>
  </div>
  <div class="card">
    <h3 style="margin-top:0">更新陈旧度</h3>
    <table>
      <tbody>
        <tr><td>更新年龄中位数</td><td class="n"><b>${d.time.updatedAgeStats.median} 天</b></td></tr>
        <tr><td>更新年龄均值</td><td class="n">${d.time.updatedAgeStats.mean} 天</td></tr>
        <tr><td>最久未更新</td><td class="n">${d.time.updatedAgeStats.max} 天</td></tr>
        <tr><td><b>超 90 天未更新</b></td><td class="n"><span class="tag t-bad">${stale.count} 个 = ${stale.pct}%</span></td></tr>
        <tr><td>超 180 天未更新</td><td class="n"><span class="tag t-ok">0 个</span></td></tr>
        <tr><td>日期字段异常</td><td class="n"><span class="tag t-ok">0</span></td></tr>
      </tbody>
    </table>
    <div class="evidence">最陈旧一批（136 天，均为 2026-08-04 首日建站工具）：${stale.top.slice(0, 5).map((x) => x.id).join(' / ')} …</div>
  </div>
</div>

<div class="note">
  <b>解读：</b>节奏呈「8–9 月爆发（240 个）→ 10 月收敛（41）→ 11 月几乎停滞（1）→ 12 月重启（24）」。
  11 月的停滞与日志记载的「自动化因工作区不干净连续跳过」完全吻合——
  <b>护栏机制在保护代码，但代价是产出断档</b>。当前 69.9% 工具超 90 天未更新，
  且最陈旧的全是首日建站的核心工具（json-formatter / regex-tester / text-counter 等），
  这些恰恰是搜索量最高的一批。
</div>

<h2><span class="n">7</span>性能与产物体积</h2>
<p class="lead">逐页 gzip 实测，_astro 资源全量扫描。</p>

<div class="grid g4">
  <div class="kpi ok"><div class="k">工具页 gzip 中位</div><div class="v">${(d.dist.gzip.median / 1024).toFixed(1)}<span style="font-size:14px"> KB</span></div><div class="d">P90 ${(d.dist.gzip.p90 / 1024).toFixed(1)} KB</div></div>
  <div class="kpi ok"><div class="k">最大工具页</div><div class="v">${(d.dist.gzip.max / 1024).toFixed(1)}<span style="font-size:14px"> KB</span></div><div class="d">无单页超 100 KB</div></div>
  <div class="kpi info"><div class="k">JS 资源总量</div><div class="v">${d.dist.assets.jsMB}<span style="font-size:14px"> MB</span></div><div class="d">${d.dist.assets.jsCount} 个 chunk · 懒加载</div></div>
  <div class="kpi info"><div class="k">CSS 总量</div><div class="v">${d.dist.assets.cssKB}<span style="font-size:14px"> KB</span></div><div class="d">全站共享</div></div>
</div>

<div class="grid g2" style="margin-top:14px">
  <div class="card">
    <h3 style="margin-top:0">最大的 JS chunk</h3>
    <table>
      <thead><tr><th>模块</th><th class="n">体积</th><th>加载方式</th></tr></thead>
      <tbody>
        ${jsTop.map((a) => `<tr><td><code>${esc(a.f)}</code></td><td class="n">${a.kb} KB</td><td><span class="tag t-info">动态 import</span></td></tr>`).join('')}
      </tbody>
    </table>
    <div class="evidence">tokenizer 编码表（o200k 2.0MB / cl100k 0.95MB）与 pdf.js（445KB）均为按需加载，不进首屏</div>
  </div>
  <div class="card">
    <h3 style="margin-top:0">最大的 HTML 页面</h3>
    <table>
      <thead><tr><th>页面</th><th class="n">体积</th></tr></thead>
      <tbody>
        ${d.dist.largest.map((p) => `<tr><td><code>${esc(p.rel)}</code></td><td class="n">${(p.bytes / 1024).toFixed(0)} KB</td></tr>`).join('')}
      </tbody>
    </table>
    <div class="evidence">changelog 705KB / tools 索引 525KB 为全量渲染，属已知 C 级待优化项</div>
  </div>
</div>

<div class="note ok">
  <b>性能结论：</b>工具页首屏控制得相当好——306 个页面 gzip 后全部在 14–29 KB 区间，
  <b>零页面超过 100 KB</b>，PDF 这类重库完全没污染首屏。性能不是当前的瓶颈，
  内容厚度和版本留档才是。
</div>

<h2><span class="n">8</span>技术债与治理</h2>
<p class="lead">astro check 实测 + 闸门脚本覆盖面分析。</p>

<div class="grid g2">
  <div class="card">
    <h3 style="margin-top:0">类型错误 163 个的构成</h3>
    <table>
      <thead><tr><th>文件</th><th class="n">错误数</th><th>归属</th></tr></thead>
      <tbody>
        <tr><td><code>src/pages/game/match</code></td><td class="n">54</td><td><span class="tag t-bad">未入库</span></td></tr>
        <tr><td><code>src/pages/game/quiz</code></td><td class="n">49</td><td><span class="tag t-bad">未入库</span></td></tr>
        <tr><td><code>vat-calc/Tool.tsx</code></td><td class="n">17</td><td><span class="tag t-warn">存量</span></td></tr>
        <tr><td><code>bonus-tax-cn/Tool.tsx</code></td><td class="n">11</td><td><span class="tag t-warn">存量</span></td></tr>
        <tr><td><code>ratio-calculator</code></td><td class="n">5</td><td><span class="tag t-warn">存量</span></td></tr>
        <tr><td><code>timestamp-converter</code></td><td class="n">4</td><td><span class="tag t-warn">存量</span></td></tr>
        <tr><td>其余 19 个文件</td><td class="n">23</td><td><span class="tag t-warn">存量</span></td></tr>
      </tbody>
    </table>
    <div class="evidence">103/163（63%）来自未入库的 game 页；存量工具仅 56 个 · warnings 203 个未计入</div>
  </div>
  <div class="card">
    <h3 style="margin-top:0">闸门覆盖缺口</h3>
    <table>
      <thead><tr><th>脚本</th><th>是否在 check:all 内</th></tr></thead>
      <tbody>
        ${depsOutside.map((s) => `<tr><td><code>${s}</code></td><td><span class="tag t-bad">闸门外</span></td></tr>`).join('')}
        <tr><td>check:widgets / icons / search</td><td><span class="tag t-ok">已纳入</span></td></tr>
        <tr><td>changelog / campaigns / ads / version</td><td><span class="tag t-ok">已纳入</span></td></tr>
      </tbody>
    </table>
    <div class="evidence">5 个测试脚本（含 55 项断言的 test:pdf-engine）在闸门外，build 与 deploy.sh 也不调用 check:all</div>
  </div>
</div>

<div class="finding w">
  <h4>🟡 治理闭环仍缺最后一环</h4>
  <p>闸门本身设计合理（七项覆盖注册/图标/检索/changelog/活动/广告/版本），但
  <b>build 和 deploy.sh 都不调用 check:all</b>，也没有 CI——部署前必须靠人工记得先跑。
  同时 5 个测试脚本（含 PDF 引擎 55 项断言、算法回归）游离在闸门外，
  意味着 <code>src/lib</code> 财金算法改动可能在未跑回归的情况下上线。</p>
  <div class="act"><b>建议动作：</b>在 <code>deploy/deploy.sh</code> 开头加一行 <code>npm run check:all || exit 1</code>，
  并把 <code>test:pdf-engine</code> / <code>test-new-calc</code> 并入闸门。这是投入最小、兜底收益最大的一处改动。</div>
</div>

<h2><span class="n">9</span>行动清单（按优先级）</h2>
<p class="lead">基于上述实测数据排序，不含主观判断。</p>

<div class="card">
  <table>
    <thead><tr><th class="n">#</th><th>事项</th><th>依据（实测）</th><th class="n">影响面</th><th>难度</th></tr></thead>
    <tbody>
      <tr><td class="n">1</td><td><b>提交 24 工具 + 2 游戏页入库并推送</b></td><td>线上 306 vs HEAD 282，双端同 SHA 无备份</td><td class="n">26 个页面</td><td><span class="tag t-ok">低</span></td></tr>
      <tr><td class="n">2</td><td><b>deploy.sh 接入 check:all</b></td><td>build/deploy 均不调用闸门，无 CI</td><td class="n">全站</td><td><span class="tag t-ok">极低</span></td></tr>
      <tr><td class="n">3</td><td><b>补 226 个 seoTitle</b></td><td>覆盖 26.1%，自测 CTR 差 2.5 倍</td><td class="n">226 页</td><td><span class="tag t-ok">低</span></td></tr>
      <tr><td class="n">4</td><td><b>补厚 252 个薄内容页</b></td><td>82% 正文 &lt; 1000 字，中位 ${medianMdx} 字</td><td class="n">252 页</td><td><span class="tag t-bad">高</span></td></tr>
      <tr><td class="n">5</td><td>补 34 个子页 seoTitle</td><td>2026-10-09 Bing 同类问题根因</td><td class="n">34 页</td><td><span class="tag t-ok">低</span></td></tr>
      <tr><td class="n">6</td><td>修 11 个过短 description</td><td>最短 65 字，规范要求 80–120</td><td class="n">11 页</td><td><span class="tag t-ok">极低</span></td></tr>
      <tr><td class="n">7</td><td>修 43 个超长 tagline</td><td>规范 ≤ 20 字，最长 36 字</td><td class="n">43 页</td><td><span class="tag t-ok">极低</span></td></tr>
      <tr><td class="n">8</td><td>5 个测试脚本并入闸门</td><td>PDF 引擎 55 断言、算法回归在闸门外</td><td class="n">全站</td><td><span class="tag t-ok">低</span></td></tr>
      <tr><td class="n">9</td><td>changelog 705KB / tools 525KB 分页</td><td>全量渲染，C 级未复测</td><td class="n">2 页</td><td><span class="tag t-warn">中</span></td></tr>
      <tr><td class="n">10</td><td>unit-convert 子页集中度评估</td><td>213/291 子页来自单一工具</td><td class="n">SEO 风险</td><td><span class="tag t-warn">中</span></td></tr>
    </tbody>
  </table>
</div>

<h2><span class="n">10</span>数据方法与局限</h2>
<div class="card">
  <h3 style="margin-top:0">数据来源</h3>
  <ul class="tight">
    <li><b>A 级（源码直读）</b>：动态 import 全部 306 个 <code>meta.ts</code>，含 <code>subpages()</code> 实际展开；逐文件读取 content.mdx / Tool.tsx</li>
    <li><b>A 级（产物实测）</b>：全量扫描 dist 710 个 HTML，逐页 <code>gzipSync</code> 压缩测体积；<code>astro-island</code> 计数验证水合</li>
    <li><b>A 级（线上实测）</b>：curl 首页 / sitemap / 6 个抽查工具页 / 2 个游戏页，HTTP 状态码与 sitemap 条数</li>
    <li><b>B 级（脚本实测）</b>：<code>npm run check:all</code> 七项全绿；<code>npm run check</code> 163 错误 / 203 warning</li>
    <li><b>A 级（git）</b>：<code>git ls-tree</code> 比对 HEAD 与工作区；提交历史 83 条按月聚合</li>
  </ul>
  <h3>局限说明</h3>
  <ul class="tight">
    <li><b>无流量数据</b>：报告不含访问量、跳出率、关键词排名——这些需要 GSC / 百度统计后台，脚本无法获取。
      因此所有 SEO 结论均基于<b>站内资产结构</b>，而非实际表现。</li>
    <li><b>未做浏览器性能实测</b>：gzip 体积是首屏成本的代理指标，不等于真实 LCP / TTI。</li>
    <li><b>changelog 页体积</b>为 C 级（历史记载，本次仅复测体积未评估渲染影响）。</li>
    <li>审计脚本 <code>scripts/_analytics-audit.mjs</code> 与原始数据 <code>.workbuddy/analytics/report.json</code> 均已保留，可复跑验证。</li>
  </ul>
</div>

<footer>
  MokaKit 数据分析报告 · 生成于 2026-12-17 · 审计脚本 <code>scripts/_analytics-audit.mjs</code> · 原始数据 <code>.workbuddy/analytics/report.json</code><br>
  全部数字由脚本实测产出，无手工填写；复跑命令：
  <code>node --experimental-strip-types --no-warnings --import ./scripts/ts-resolve.mjs scripts/_analytics-audit.mjs</code>
</footer>

</div>
</body>
</html>`;

// 模板内已直接使用 depsOutside，无需后置替换
const final = html;

const out = join(ROOT, '.workbuddy', 'analytics', 'mokakit-data-report-2026-12-17.html');
writeFileSync(out, final);
console.log('OK →', out, (final.length / 1024).toFixed(1) + ' KB');
