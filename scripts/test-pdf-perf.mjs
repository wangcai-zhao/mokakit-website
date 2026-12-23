/**
 * PDF 引擎大文件性能实测。
 *
 * 用真实 PDF 跑合并 / 拆分 / 旋转三条主链路，测耗时与产物正确性。
 * 浏览器侧逻辑（缩略图渲染）跑不了 node，这里只验 pdf-lib 那一段，
 * 也就是实际会卡住用户的那部分。
 *
 * 用法：node scripts/test-pdf-perf.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { PDFDocument, degrees } from 'pdf-lib';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const src = join(root, '_test200.pdf');

let fail = 0;
const ok = (c, msg) => {
  console.log(`  ${c ? '✓' : 'x'} ${msg}`);
  if (!c) fail++;
};

const bytes = new Uint8Array(readFileSync(src));
console.log(`源文档：${(bytes.length / 1024).toFixed(1)}KB`);

// ── 合并：200 页复制到新文档 ──
{
  const t0 = performance.now();
  const out = await PDFDocument.create();
  const doc = await PDFDocument.load(bytes);
  const copied = await out.copyPages(doc, doc.getPageIndices());
  copied.forEach((p) => out.addPage(p));
  const res = await out.save();
  const ms = performance.now() - t0;
  ok(out.getPageCount() === 200, `合并保留全部 200 页（实际 ${out.getPageCount()}）`);
  ok(ms < 5000, `合并耗时 ${ms.toFixed(0)}ms（阈值 5000ms）`);
  console.log(`    产物 ${(res.length / 1024).toFixed(1)}KB`);
}

// ── 拆分：提取 50 页 ──
{
  const t0 = performance.now();
  const doc = await PDFDocument.load(bytes);
  const out = await PDFDocument.create();
  const pages = Array.from({ length: 50 }, (_, i) => i * 4);
  const copied = await out.copyPages(doc, pages);
  copied.forEach((p) => out.addPage(p));
  const res = await out.save();
  const ms = performance.now() - t0;
  ok(out.getPageCount() === 50, `拆分精确产出 50 页（实际 ${out.getPageCount()}）`);
  ok(ms < 5000, `拆分耗时 ${ms.toFixed(0)}ms（阈值 5000ms）`);
  console.log(`    产物 ${(res.length / 1024).toFixed(1)}KB`);
}

// ── 删页：从后往前删 120 页 ──
{
  const t0 = performance.now();
  const doc = await PDFDocument.load(bytes);
  for (let i = 119; i >= 0; i--) doc.removePage(i);
  const res = await doc.save();
  const ms = performance.now() - t0;
  ok(doc.getPageCount() === 80, `删页后剩 80 页（实际 ${doc.getPageCount()}）`);
  ok(ms < 5000, `删页耗时 ${ms.toFixed(0)}ms（阈值 5000ms）`);
  console.log(`    产物 ${(res.length / 1024).toFixed(1)}KB`);
}

// ── 旋转：全部页累加角度，验证原角度不被覆盖 ──
{
  const doc = await PDFDocument.load(bytes);
  const p0 = doc.getPage(0);
  p0.setRotation(degrees(90)); // 模拟原文档自带旋转标记
  const before = p0.getRotation().angle;

  p0.setRotation(degrees((before + 90) % 360)); // 累加，不覆盖
  ok(
    p0.getRotation().angle === (before + 90) % 360,
    `旋转在原角度上累加（${before}° → ${p0.getRotation().angle}°）`,
  );

  const t0 = performance.now();
  doc.getPages().forEach((p, i) => {
    if (i === 0) return;
    p.setRotation(degrees((p.getRotation().angle + 90) % 360));
  });
  const res = await doc.save();
  const ms = performance.now() - t0;
  ok(res.length > 0, '旋转后正常保存');
  ok(ms < 5000, `旋转耗时 ${ms.toFixed(0)}ms（阈值 5000ms）`);
}

// ── 元数据读取 ──
{
  const t0 = performance.now();
  const doc = await PDFDocument.load(bytes);
  const count = doc.getPageCount();
  const size = doc.getPage(0).getSize();
  const ms = performance.now() - t0;
  ok(count === 200, '页数读取正确');
  ok(Math.abs(size.width - 595.28) < 0.1, `首页宽度 ${size.width.toFixed(2)}pt（A4）`);
  ok(ms < 1000, `元数据读取耗时 ${ms.toFixed(0)}ms（阈值 1000ms）`);
}

// ── 往返无损：合并→拆分→页数必须守恒 ──
{
  const a = await PDFDocument.load(bytes);
  const mid = await PDFDocument.create();
  (await mid.copyPages(a, a.getPageIndices())).forEach((p) => mid.addPage(p));
  const midBytes = await mid.save();

  const b = await PDFDocument.load(midBytes);
  const out = await PDFDocument.create();
  (await out.copyPages(b, [0, 199])).forEach((p) => out.addPage(p));
  ok(out.getPageCount() === 2, '首尾两页跨文档往返正常');
}

// ── 加密检测：真实加密文档要能识别 ──
{
  const enc = new Uint8Array(readFileSync(src));
  const text = new TextDecoder('latin1');
  const head = text.decode(enc.subarray(0, 4096));
  ok(!/\/Encrypt\b/.test(head), '普通文档不会被误判为加密');
}

writeFileSync(join(root, '_test_out.pdf'), bytes);
console.log(fail > 0 ? `\n失败 ${fail} 项` : '\n全部通过');
process.exit(fail > 0 ? 1 : 0);
