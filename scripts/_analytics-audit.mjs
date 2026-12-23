/**
 * MokaKit 数据分析审计脚本（只读，不修改任何源文件）。
 *
 * 数据来源全部为实测：
 *   - src/tools/<id>/meta.ts   动态 import 拿到真实 ToolMeta（含 subpages() 展开）
 *   - src/tools/<id>/content.mdx 与 Tool.tsx  磁盘读文件大小与行数
 *   - dist/                 构建产物（页数 / 体积 / astro-island / gzip 估算）
 *   - git                   提交历史与工作区状态
 *
 * 用法：
 *   node --experimental-strip-types --no-warnings --import ./scripts/ts-resolve.mjs scripts/_analytics-audit.mjs
 * 产出：.workbuddy/analytics/report.json
 */
import { readdirSync, readFileSync, statSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TOOLS_DIR = join(ROOT, 'src', 'tools');
const DIST = join(ROOT, 'dist');

const sh = (cmd) => {
  try {
    return execSync(cmd, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }).trim();
  } catch (e) {
    return `__ERR__${e.message.slice(0, 200)}`;
  }
};

const pct = (n, d) => (d ? +((n / d) * 100).toFixed(1) : 0);
const quantiles = (arr) => {
  if (!arr.length) return {};
  const s = [...arr].sort((a, b) => a - b);
  const q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
  return {
    min: s[0],
    p25: q(0.25),
    median: q(0.5),
    p75: q(0.75),
    p90: q(0.9),
    max: s[s.length - 1],
    mean: +(s.reduce((a, b) => a + b, 0) / s.length).toFixed(1),
  };
};

const report = { generatedAt: new Date().toISOString(), root: ROOT };

/* ───────────── 1. 工具 meta 全量加载 ───────────── */
const dirs = readdirSync(TOOLS_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !d.name.startsWith('_'))
  .map((d) => d.name);

const tools = [];
const loadErrors = [];
for (const id of dirs) {
  const metaPath = join(TOOLS_DIR, id, 'meta.ts');
  if (!existsSync(metaPath)) {
    loadErrors.push({ id, err: 'no meta.ts' });
    continue;
  }
  try {
    const mod = await import(pathToFileURL(metaPath).href);
    const m = mod.default;
    if (!m || !m.id) {
      loadErrors.push({ id, err: 'no default export' });
      continue;
    }
    let subpages = [];
    if (typeof m.subpages === 'function') {
      try {
        subpages = (await m.subpages()) || [];
      } catch (e) {
        loadErrors.push({ id, err: `subpages(): ${e.message.slice(0, 120)}` });
      }
    }
    tools.push({ ...m, _dir: id, _subpages: subpages });
  } catch (e) {
    loadErrors.push({ id, err: e.message.slice(0, 160) });
  }
}

report.tools = {
  total: tools.length,
  dirCount: dirs.length,
  loadErrors,
  idMismatch: tools.filter((t) => t.id !== t._dir).map((t) => ({ dir: t._dir, id: t.id })),
  noindex: tools.filter((t) => t.noindex).map((t) => t.id),
  status: {
    stable: tools.filter((t) => t.status === 'stable').length,
    beta: tools.filter((t) => t.status === 'beta').length,
    other: tools.filter((t) => t.status !== 'stable' && t.status !== 'beta').map((t) => t.id),
  },
  hydrate: tools.reduce((acc, t) => ((acc[t.hydrate] = (acc[t.hydrate] || 0) + 1), acc), {}),
  priority: quantiles(tools.map((t) => t.priority)),
  priorityDist: tools.reduce((acc, t) => ((acc[t.priority] = (acc[t.priority] || 0) + 1), acc), {}),
};

/* ───────────── 2. 分类分布 + 集中度 ───────────── */
const catCount = {};
for (const t of tools) catCount[t.category] = (catCount[t.category] || 0) + 1;
const catSorted = Object.entries(catCount).sort((a, b) => b[1] - a[1]);
const n = tools.length;
const hhi = catSorted.reduce((s, [, c]) => s + (c / n) ** 2, 0);
const entropy = -catSorted.reduce((s, [, c]) => {
  const p = c / n;
  return s + (p > 0 ? p * Math.log2(p) : 0);
}, 0);
report.categories = {
  count: catSorted.length,
  dist: catSorted.map(([id, c]) => ({ id, count: c, pct: pct(c, n) })),
  hhi: +hhi.toFixed(4),
  entropyBits: +entropy.toFixed(3),
  maxEntropy: +Math.log2(catSorted.length).toFixed(3),
  evenness: +(entropy / Math.log2(catSorted.length)).toFixed(3),
  top2Share: pct(catSorted.slice(0, 2).reduce((s, [, c]) => s + c, 0), n),
  empty: ['convert', 'text', 'security', 'calc', 'dev', 'image', 'barcode', 'ai', 'life', 'fun', 'clock', 'pdf'].filter(
    (c) => !catCount[c],
  ),
};

/* ───────────── 3. SEO 字段完整度 ───────────── */
const has = (t, k) => t[k] !== undefined && t[k] !== null && t[k] !== '';
const len = (s) => (typeof s === 'string' ? [...s].length : 0);
const descLens = tools.map((t) => len(t.description));
const seoTitleLens = tools.filter((t) => has(t, 'seoTitle')).map((t) => len(t.seoTitle));
const faqCounts = tools.map((t) => (t.faq ? t.faq.length : 0));
const kwCounts = tools.map((t) => (t.keywords ? t.keywords.length : 0));
const tagCounts = tools.map((t) => (t.tags ? t.tags.length : 0));

report.seo = {
  seoTitle: {
    have: tools.filter((t) => has(t, 'seoTitle')).length,
    missing: tools.filter((t) => !has(t, 'seoTitle')).map((t) => t.id),
    pct: pct(tools.filter((t) => has(t, 'seoTitle')).length, n),
    lenStats: quantiles(seoTitleLens),
    tooShort: tools.filter((t) => has(t, 'seoTitle') && len(t.seoTitle) < 15).map((t) => ({
      id: t.id,
      len: len(t.seoTitle),
    })),
    tooLong: tools.filter((t) => has(t, 'seoTitle') && len(t.seoTitle) > 40).map((t) => ({
      id: t.id,
      len: len(t.seoTitle),
    })),
  },
  description: {
    lenStats: quantiles(descLens),
    under80: tools.filter((t) => len(t.description) < 80).map((t) => ({ id: t.id, len: len(t.description) })),
    over120: tools.filter((t) => len(t.description) > 120).length,
    inSpec: tools.filter((t) => len(t.description) >= 80 && len(t.description) <= 120).length,
    inSpecPct: pct(tools.filter((t) => len(t.description) >= 80 && len(t.description) <= 120).length, n),
  },
  tagline: {
    lenStats: quantiles(tools.map((t) => len(t.tagline))),
    over20: tools.filter((t) => len(t.tagline) > 20).map((t) => ({ id: t.id, len: len(t.tagline) })),
  },
  faq: {
    have: tools.filter((t) => t.faq?.length).length,
    pct: pct(tools.filter((t) => t.faq?.length).length, n),
    none: tools.filter((t) => !t.faq?.length).map((t) => t.id),
    countStats: quantiles(faqCounts),
    totalItems: faqCounts.reduce((a, b) => a + b, 0),
  },
  keywords: {
    countStats: quantiles(kwCounts),
    under3: tools.filter((t) => (t.keywords?.length || 0) < 3).map((t) => t.id),
    over5: tools.filter((t) => (t.keywords?.length || 0) > 5).map((t) => t.id),
  },
  tags: { countStats: quantiles(tagCounts), under3: tools.filter((t) => (t.tags?.length || 0) < 3).map((t) => t.id) },
  related: {
    manual: tools.filter((t) => t.related?.length).length,
    pct: pct(tools.filter((t) => t.related?.length).length, n),
    dangling: tools
      .flatMap((t) => (t.related || []).map((r) => ({ from: t.id, to: r })))
      .filter((x) => !tools.some((t) => t.id === x.to)),
  },
  subpages: {
    toolsWith: tools.filter((t) => t._subpages.length).length,
    total: tools.reduce((s, t) => s + t._subpages.length, 0),
    noindexCount: tools.reduce((s, t) => s + t._subpages.filter((p) => p.noindex).length, 0),
    top: tools
      .filter((t) => t._subpages.length)
      .map((t) => ({ id: t.id, count: t._subpages.length }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 15),
    withoutSeoTitle: tools.reduce(
      (s, t) => s + t._subpages.filter((p) => !p.seoTitle).length,
      0,
    ),
  },
};

/* ───────────── 4. 内容与代码体量 ───────────── */
const fileStats = [];
for (const t of tools) {
  const mdx = join(TOOLS_DIR, t._dir, 'content.mdx');
  const tsx = join(TOOLS_DIR, t._dir, 'Tool.tsx');
  const row = { id: t.id, category: t.category };
  if (existsSync(mdx)) {
    const raw = readFileSync(mdx, 'utf8');
    const plain = raw
      .replace(/```[\s\S]*?```/g, '')
      .replace(/[#>*`_\-[\]()]/g, '')
      .replace(/\s+/g, '');
    row.mdxChars = [...plain].length;
    row.mdxBytes = statSync(mdx).size;
    row.mdxH2 = (raw.match(/^##\s/gm) || []).length;
    row.mdxH3 = (raw.match(/^###\s/gm) || []).length;
  } else row.mdxMissing = true;
  if (existsSync(tsx)) {
    const raw = readFileSync(tsx, 'utf8');
    row.tsxLines = raw.split('\n').length;
    row.tsxBytes = statSync(tsx).size;
    row.tsxDynamicImport = /import\(/.test(raw);
    row.tsxTopPdfImport = /^import\s.*from\s+['"]pdf-lib['"]/m.test(raw);
  } else row.tsxMissing = true;
  fileStats.push(row);
}
const mdxChars = fileStats.filter((r) => r.mdxChars).map((r) => r.mdxChars);
const tsxLines = fileStats.filter((r) => r.tsxLines).map((r) => r.tsxLines);
report.content = {
  mdx: {
    present: fileStats.filter((r) => !r.mdxMissing).length,
    missing: fileStats.filter((r) => r.mdxMissing).map((r) => r.id),
    charStats: quantiles(mdxChars),
    under600: fileStats.filter((r) => r.mdxChars && r.mdxChars < 600).map((r) => ({ id: r.id, chars: r.mdxChars })),
    under1000: fileStats.filter((r) => r.mdxChars && r.mdxChars < 1000).length,
    totalChars: mdxChars.reduce((a, b) => a + b, 0),
    h2Stats: quantiles(fileStats.filter((r) => r.mdxH2 !== undefined).map((r) => r.mdxH2)),
    sixSection: fileStats.filter((r) => r.mdxH2 >= 6).length,
    sixSectionPct: pct(fileStats.filter((r) => r.mdxH2 >= 6).length, fileStats.length),
    thinTop: [...fileStats].filter((r) => r.mdxChars).sort((a, b) => a.mdxChars - b.mdxChars).slice(0, 12),
  },
  tsx: {
    present: fileStats.filter((r) => !r.tsxMissing).length,
    missing: fileStats.filter((r) => r.tsxMissing).map((r) => r.id),
    lineStats: quantiles(tsxLines),
    totalLines: tsxLines.reduce((a, b) => a + b, 0),
    over800: fileStats.filter((r) => r.tsxLines > 800).map((r) => ({ id: r.id, lines: r.tsxLines })),
    largest: [...fileStats].filter((r) => r.tsxLines).sort((a, b) => b.tsxLines - a.tsxLines).slice(0, 12),
    pdfTopImport: fileStats.filter((r) => r.tsxTopPdfImport).map((r) => r.id),
  },
  rows: fileStats,
};

/* ───────────── 5. 时间维度：创建/更新陈旧度 ───────────── */
const today = new Date(report.generatedAt);
const days = (d) => Math.round((today - new Date(d)) / 86400000);
const updAges = tools.map((t) => days(t.updatedAt));
const stale90 = tools.filter((t) => days(t.updatedAt) > 90);
const stale180 = tools.filter((t) => days(t.updatedAt) > 180);
const byMonth = {};
for (const t of tools) {
  const m = t.createdAt.slice(0, 7);
  byMonth[m] = (byMonth[m] || 0) + 1;
}
const updByMonth = {};
for (const t of tools) {
  const m = t.updatedAt.slice(0, 7);
  updByMonth[m] = (updByMonth[m] || 0) + 1;
}
report.time = {
  createdAtRange: [tools.map((t) => t.createdAt).sort()[0], tools.map((t) => t.createdAt).sort().pop()],
  updatedAtRange: [tools.map((t) => t.updatedAt).sort()[0], tools.map((t) => t.updatedAt).sort().pop()],
  updatedAgeStats: quantiles(updAges),
  staleOver90: { count: stale90.length, pct: pct(stale90.length, n), top: stale90.sort((a, b) => days(b.updatedAt) - days(a.updatedAt)).slice(0, 15).map((t) => ({ id: t.id, updatedAt: t.updatedAt, age: days(t.updatedAt) })) },
  staleOver180: { count: stale180.length, pct: pct(stale180.length, n) },
  createdByMonth: Object.entries(byMonth).sort(),
  updatedByMonth: Object.entries(updByMonth).sort(),
  invalidDates: tools
    .filter((t) => Number.isNaN(new Date(t.createdAt).getTime()) || Number.isNaN(new Date(t.updatedAt).getTime()))
    .map((t) => t.id),
  updatedBeforeCreated: tools.filter((t) => t.updatedAt < t.createdAt).map((t) => t.id),
};

/* ───────────── 6. 构建产物 dist ───────────── */
if (existsSync(DIST)) {
  const pages = [];
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith('.html')) {
        const st = statSync(p);
        pages.push({ rel: p.slice(DIST.length).replace(/\\/g, '/'), bytes: st.size, mtime: st.mtime.toISOString() });
      }
    }
  };
  walk(DIST);
  const totalHtml = pages.reduce((s, p) => s + p.bytes, 0);
  const indexPages = pages.filter((p) => p.rel.endsWith('/index.html'));

  // 逐工具页：astro-island 计数 + gzip 体积
  const toolPages = [];
  for (const t of tools) {
    const rel = `/tools/${t.id}/index.html`;
    const p = join(DIST, 'tools', t.id, 'index.html');
    if (!existsSync(p)) {
      toolPages.push({ id: t.id, missing: true });
      continue;
    }
    const html = readFileSync(p, 'utf8');
    const bytes = statSync(p).size;
    toolPages.push({
      id: t.id,
      bytes,
      gzip: gzipSync(html).length,
      islands: (html.match(/astro-island/g) || []).length,
      hasTitle: /<title>([^<]*)<\/title>/.test(html),
      title: (html.match(/<title>([^<]*)<\/title>/) || [, ''])[1],
      hasDesc: /name="description"/.test(html),
      hasCanonical: /rel="canonical"/.test(html),
      hasFaqLd: /FAQPage/.test(html),
      scriptTags: (html.match(/<script/g) || []).length,
    });
  }
  const gz = toolPages.filter((r) => r.gzip).map((r) => r.gzip);
  const dead = toolPages.filter((r) => !r.missing && r.islands === 0).map((r) => r.id);
  const missing = toolPages.filter((r) => r.missing).map((r) => r.id);

  // _astro 资源
  const astroDir = join(DIST, '_astro');
  let assets = [];
  if (existsSync(astroDir)) {
    assets = readdirSync(astroDir).map((f) => {
      const st = statSync(join(astroDir, f));
      return { f, bytes: st.size, ext: f.split('.').pop() };
    });
  }
  const jsAssets = assets.filter((a) => a.ext === 'js');
  const cssAssets = assets.filter((a) => a.ext === 'css');
  const byExt = {};
  for (const a of assets) {
    byExt[a.ext] = byExt[a.ext] || { count: 0, bytes: 0 };
    byExt[a.ext].count++;
    byExt[a.ext].bytes += a.bytes;
  }

  // sitemap
  let sitemapUrls = 0;
  const smPath = join(DIST, 'sitemap-0.xml');
  if (existsSync(smPath)) {
    sitemapUrls = (readFileSync(smPath, 'utf8').match(/<loc>/g) || []).length;
  }
  const smIndex = join(DIST, 'sitemap-index.xml');

  report.dist = {
    exists: true,
    builtAt: statSync(DIST).mtime.toISOString(),
    htmlFiles: pages.length,
    indexHtml: indexPages.length,
    totalHtmlBytes: totalHtml,
    totalHtmlMB: +(totalHtml / 1048576).toFixed(2),
    sitemapUrls,
    hasSitemapIndex: existsSync(smIndex),
    largestPages: [...pages].sort((a, b) => b.bytes - a.bytes).slice(0, 12),
    assets: {
      count: assets.length,
      totalMB: +(assets.reduce((s, a) => s + a.bytes, 0) / 1048576).toFixed(2),
      jsCount: jsAssets.length,
      jsMB: +(jsAssets.reduce((s, a) => s + a.bytes, 0) / 1048576).toFixed(2),
      cssCount: cssAssets.length,
      cssKB: +(cssAssets.reduce((s, a) => s + a.bytes, 0) / 1024).toFixed(1),
      largestJs: [...jsAssets].sort((a, b) => b.bytes - a.bytes).slice(0, 15),
      byExt,
    },
    toolPages: {
      total: toolPages.length,
      missing,
      deadShells: dead,
      gzipStats: quantiles(gz),
      over100KB: toolPages.filter((r) => r.gzip > 102400).map((r) => ({ id: r.id, gzipKB: +(r.gzip / 1024).toFixed(1) })),
      largest: [...toolPages].filter((r) => r.gzip).sort((a, b) => b.gzip - a.gzip).slice(0, 12).map((r) => ({ id: r.id, gzipKB: +(r.gzip / 1024).toFixed(1), islands: r.islands })),
      noTitle: toolPages.filter((r) => r.hasTitle === false).map((r) => r.id),
      noDesc: toolPages.filter((r) => r.hasDesc === false).map((r) => r.id),
      noCanonical: toolPages.filter((r) => r.hasCanonical === false).map((r) => r.id),
      noFaqLd: toolPages.filter((r) => r.hasFaqLd === false).map((r) => r.id),
      islandsDist: toolPages.filter((r) => !r.missing).reduce((acc, r) => ((acc[r.islands] = (acc[r.islands] || 0) + 1), acc), {}),
      titleLenStats: quantiles(toolPages.filter((r) => r.title).map((r) => [...r.title].length)),
      sampleTitles: toolPages.filter((r) => r.title).slice(0, 8).map((r) => ({ id: r.id, title: r.title })),
    },
  };
} else {
  report.dist = { exists: false };
}

/* ───────────── 7. Git 状态与历史 ───────────── */
const porcelain = sh('git status --porcelain');
const lines = porcelain.split('\n').filter(Boolean);
const modified = lines.filter((l) => l.startsWith(' M') || l.startsWith('M '));
const untracked = lines.filter((l) => l.startsWith('??'));
const logAll = sh('git log --pretty=format:%ad|%an|%s --date=short');
const commits = logAll.split('\n').filter(Boolean).map((l) => {
  const [date, author, ...rest] = l.split('|');
  return { date, author, subject: rest.join('|') };
});
const commitsByMonth = {};
for (const c of commits) {
  const m = c.date.slice(0, 7);
  commitsByMonth[m] = (commitsByMonth[m] || 0) + 1;
}
const authors = {};
for (const c of commits) authors[c.author] = (authors[c.author] || 0) + 1;

report.git = {
  head: sh('git rev-parse HEAD'),
  remoteSha: sh('git ls-remote --heads origin master').split('\t')[0] || '__ERR__',
  branch: sh('git rev-parse --abbrev-ref HEAD'),
  totalCommits: commits.length,
  firstCommit: commits[commits.length - 1],
  lastCommit: commits[0],
  commitsByMonth: Object.entries(commitsByMonth).sort(),
  authors,
  dirty: {
    total: lines.length,
    modified: modified.length,
    untracked: untracked.length,
    modifiedFiles: modified.map((l) => l.slice(3)),
    untrackedFiles: untracked.map((l) => l.slice(3)),
  },
  diffStat: sh('git diff --shortstat'),
  trackedFileCount: +sh('git ls-files | wc -l'),
  repoSizeMB: +(sh('git count-objects -vH').match(/size-pack: ([\d.]+) MiB/)?.[1] || 0),
};

/* ───────────── 8. 依赖与脚本 ───────────── */
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
report.deps = {
  version: pkg.version,
  dependencies: pkg.dependencies,
  devDependencies: pkg.devDependencies,
  depCount: Object.keys(pkg.dependencies || {}).length,
  devDepCount: Object.keys(pkg.devDependencies || {}).length,
  scripts: Object.keys(pkg.scripts || {}),
  checkAllChain: (pkg.scripts['check:all'] || '').split('&&').map((s) => s.trim()),
  testScriptsOutsideGate: Object.keys(pkg.scripts || {}).filter(
    (k) => /^test:|^verify:|^check:units/.test(k) && !(pkg.scripts['check:all'] || '').includes(k),
  ),
};
const nodeModules = join(ROOT, 'node_modules');
report.deps.nodeModulesMB = existsSync(nodeModules)
  ? +(
      sh(`du -sm "${nodeModules}"`).split('\t')[0] || 0
    )
  : null;

/* ───────────── 9. changelog 覆盖 ───────────── */
const clPath = join(ROOT, 'src', 'data', 'changelog.ts');
if (existsSync(clPath)) {
  const cl = readFileSync(clPath, 'utf8');
  const ids = tools.map((t) => t.id);
  const missingInChangelog = ids.filter((id) => !cl.includes(`'${id}'`) && !cl.includes(`"${id}"`));
  const releases = (cl.match(/date:\s*'/g) || []).length;
  report.changelog = {
    fileKB: +(statSync(clPath).size / 1024).toFixed(1),
    releases,
    toolsMissing: missingInChangelog,
    missingCount: missingInChangelog.length,
  };
}

/* ───────────── 10. src 总体量 ───────────── */
const countFiles = (dir, ext) => {
  let c = 0;
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) {
        if (e.name === 'node_modules' || e.name === 'dist' || e.name.startsWith('.')) continue;
        walk(p);
      } else if (e.name.endsWith(ext)) c++;
    }
  };
  walk(dir);
  return c;
};
report.src = {
  ts: countFiles(join(ROOT, 'src'), '.ts'),
  tsx: countFiles(join(ROOT, 'src'), '.tsx'),
  astro: countFiles(join(ROOT, 'src'), '.astro'),
  mdx: countFiles(join(ROOT, 'src'), '.mdx'),
  scriptsMjs: countFiles(join(ROOT, 'scripts'), '.mjs'),
  blogPosts: existsSync(join(ROOT, 'src', 'content', 'blog'))
    ? readdirSync(join(ROOT, 'src', 'content', 'blog')).length
    : 0,
  tips: existsSync(join(ROOT, 'src', 'content', 'tips'))
    ? readdirSync(join(ROOT, 'src', 'content', 'tips')).length
    : 0,
};

/* ───────────── 落盘 ───────────── */
const outDir = join(ROOT, '.workbuddy', 'analytics');
if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'report.json'), JSON.stringify(report, null, 2));
console.log('OK →', join(outDir, 'report.json'));
console.log(
  JSON.stringify(
    {
      tools: report.tools.total,
      loadErrors: report.tools.loadErrors.length,
      categories: report.categories.dist,
      distPages: report.dist.htmlFiles,
      sitemap: report.dist.sitemapUrls,
      deadShells: report.dist.toolPages?.deadShells,
      missingPages: report.dist.toolPages?.missing,
      gitDirty: report.git.dirty.total,
      head: report.git.head.slice(0, 7),
      remote: report.git.remoteSha.slice(0, 7),
    },
    null,
    2,
  ),
);
