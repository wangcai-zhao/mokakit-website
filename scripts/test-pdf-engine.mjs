/**
 * PDF 引擎纯函数回归测试。
 *
 * 覆盖最易写错的三块：页码范围解析、范围回显、旋转角度累加。
 * 这些是纯函数，不依赖浏览器，直接在 node 里跑。
 *
 * 用法：node scripts/test-pdf-engine.mjs
 */
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

function pathToUrl(p) {
  return new URL('file:///' + p.replace(/\\/g, '/')).href;
}

const eng = await import(
  pathToUrl(join(root, 'src', 'tools', '_shared', 'pdf-engine.ts'))
);
const {
  parsePageRange,
  formatPageRange,
  nextRotation,
  baseName,
  hasPdfHeader,
  isEncrypted,
  trimTailGarbage,
} = eng;

let pass = 0;
let fail = 0;

function check(name, got, want) {
  const a = JSON.stringify(got);
  const b = JSON.stringify(want);
  if (a === b) {
    pass++;
  } else {
    fail++;
    console.log(`  x ${name}\n      期望 ${b}\n      实际 ${a}`);
  }
}

console.log('=== parsePageRange ===');
// 单页
check('单页', parsePageRange('3', 10).pages, [2]);
// 区间
check('区间', parsePageRange('1-3', 10).pages, [0, 1, 2]);
// 组合
check('组合', parsePageRange('1-3, 5, 8-10', 10).pages, [0, 1, 2, 4, 7, 8, 9]);
// 半开区间（关键：不用自己数总页数）
check('半开-尾', parsePageRange('8-', 10).pages, [7, 8, 9]);
check('半开-首', parsePageRange('-3', 10).pages, [0, 1, 2]);
// 越界必须被记入 skipped，不能静默丢弃
check('越界被记录', parsePageRange('1, 99', 10).skipped, ['99']);
check('越界不产出页', parsePageRange('1, 99', 10).pages, [0]);
// 区间整体越界
check('区间越界', parsePageRange('20-25', 10).skipped, ['20-25']);
// 区间部分越界：只取合法部分
check('区间部分越界', parsePageRange('8-12', 10).pages, [7, 8, 9]);
// 去重
check('重复去重', parsePageRange('1, 1, 1-2', 10).pages, [0, 1]);
// 乱序输入要排序
check('乱序排序', parsePageRange('5, 2, 8', 10).pages, [1, 4, 7]);
// 反向区间是错误写法
check('反向区间报错', parsePageRange('5-2', 10).skipped, ['5-2']);
// 非数字
check('非数字报错', parsePageRange('abc', 10).skipped, ['abc']);
// 中文逗号/分号/空格都能分隔
check('中文标点分隔', parsePageRange('1，3；5 7', 10).pages, [0, 2, 4, 6]);
// 空输入
check('空输入', parsePageRange('', 10).pages, []);
check('纯空格', parsePageRange('   ', 10).pages, []);
// 边界：第 1 页和最后一页
check('边界首尾', parsePageRange('1, 10', 10).pages, [0, 9]);
// 单页文档
check('单页文档', parsePageRange('1', 1).pages, [0]);
// 全选半开写法
check('全选', parsePageRange('1-', 3).pages, [0, 1, 2]);

console.log('=== formatPageRange ===');
check('单页', formatPageRange([2]), '3');
check('连续', formatPageRange([0, 1, 2]), '1-3');
check('混合', formatPageRange([0, 1, 2, 4, 7, 8, 9]), '1-3, 5, 8-10');
check('空', formatPageRange([]), '');
check('乱序输入', formatPageRange([4, 0, 1]), '1-2, 5');
// 往返一致性：parse → format → parse 必须稳定
const roundTrip = parsePageRange('1-3, 5, 8-10', 10).pages;
check(
  '往返一致',
  parsePageRange(formatPageRange(roundTrip), 10).pages,
  roundTrip,
);

console.log('=== nextRotation ===');
check('0→90', nextRotation(0), 90);
check('90→180', nextRotation(90), 180);
check('180→270', nextRotation(180), 270);
check('270→0', nextRotation(270), 0);
// 点四次必须回到原点
let r = 0;
for (let i = 0; i < 4; i++) r = nextRotation(r);
check('点四次回原点', r, 0);

console.log('=== baseName ===');
check('去掉扩展名', baseName('合同.pdf'), '合同');
check('大小写扩展名', baseName('合同.PDF'), '合同');
check('无扩展名', baseName('合同'), '合同');
check('多点文件名', baseName('v1.2.合同.pdf'), 'v1.2.合同');
check('空名兜底', baseName(''), 'document');

console.log('=== hasPdfHeader ===');
// 2026-12-13 实测事故：尾部塞垃圾数据的坏文件交给 pdf-lib 会卡 159 秒假死，
// 这个函数负责提前拦下
const pdfBytes = new TextEncoder().encode('%PDF-1.7\n...content...');
check('正常 PDF', hasPdfHeader(pdfBytes), true);
check('1.4 版本', hasPdfHeader(new TextEncoder().encode('%PDF-1.4')), true);
check(
  '前导垃圾仍识别',
  hasPdfHeader(new TextEncoder().encode('\n\n  %PDF-1.7 rest')),
  true,
);
check(
  '改后缀的文本文件',
  hasPdfHeader(new TextEncoder().encode('Hello this is not a pdf at all')),
  false,
);
check('空文件', hasPdfHeader(new Uint8Array(0)), false);
check('过短文件', hasPdfHeader(new Uint8Array([0x25, 0x50])), false);
check('JPEG 文件', hasPdfHeader(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), false);
check(
  'PDF 标记在 1024 字节之后不算',
  hasPdfHeader(new TextEncoder().encode('x'.repeat(1100) + '%PDF-1.7')),
  false,
);

console.log('=== isEncrypted ===');
check(
  '无加密标记',
  isEncrypted(new TextEncoder().encode('%PDF-1.7 normal content here')),
  false,
);
check(
  '头部有 Encrypt',
  isEncrypted(new TextEncoder().encode('%PDF-1.7 trailer /Encrypt 5 0 R')),
  true,
);
check(
  '尾部有 Encrypt',
  isEncrypted(
    new TextEncoder().encode('%PDF-1.7 ' + 'x'.repeat(9000) + ' /Encrypt 5 0 R'),
  ),
  true,
);
// 词边界：/Encrypted 不应误判为 /Encrypt
check(
  'Encrypted 不误判',
  isEncrypted(new TextEncoder().encode('%PDF-1.7 /EncryptedWord')),
  false,
);

console.log('=== trimTailGarbage ===');
{
  const enc = new TextEncoder();
  const mk = (s) => enc.encode(s);

  // 正常文件：%%EOF 在末尾，裁剪不应改变长度
  const clean = mk('%PDF-1.7\nbody\n%%EOF');
  check('合法文件零改动', trimTailGarbage(clean).length, clean.length);

  // 尾部换行也算垃圾，裁到 %%EOF 结束
  const nl = mk('%PDF-1.7\nbody\n%%EOF\n');
  check('裁掉末尾换行', trimTailGarbage(nl).length, clean.length);

  // 核心场景：尾部塞大量垃圾（下载中断/网关追加）
  const junk = mk('%PDF-1.7\nbody\n%%EOF' + 'x'.repeat(50000));
  const t = trimTailGarbage(junk);
  check('裁掉 5 万字节垃圾', t.length, clean.length);
  check(
    '裁后结尾仍是 %%EOF',
    new TextDecoder('latin1').decode(t.subarray(t.length - 5)),
    '%%EOF',
  );

  // 多个 %%EOF（增量更新）应保留最后一个之前的内容
  const multi = mk('%PDF-1.7\n%%EOF\nmore\n%%EOF');
  check('多 EOF 取最后一个', trimTailGarbage(multi).length, multi.length);

  // 完全没有 %%EOF：原样返回，交给后续解析报错
  const none = mk('%PDF-1.7\nbody without eof');
  check('无 EOF 原样返回', trimTailGarbage(none).length, none.length);

  // 空输入不炸
  check('空数组', trimTailGarbage(new Uint8Array(0)).length, 0);

  // %%EOF 恰好在末尾 5 字节边界
  const edge = mk('abc%%EOF');
  check('EOF 贴边', trimTailGarbage(edge).length, edge.length);
}

console.log(`\n通过 ${pass} 项，失败 ${fail} 项`);
process.exit(fail > 0 ? 1 : 0);
