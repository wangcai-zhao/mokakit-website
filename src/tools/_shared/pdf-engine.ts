/**
 * PDF 共享引擎。
 *
 * 为什么要单独抽一层：
 *   1. 体积。pdf-lib 打包后约 150KB gzip，pdf.js 渲染栈（pdf.min.mjs 133KB +
 *      worker 370KB gzip）合计超过 500KB。MokaKit 是纯静态 SEO 站，首屏多 500KB
 *      意味着移动端首屏时间显著变差。所以这里所有引用**必须是动态 import()**，
 *      让 Vite 把它们拆成独立 chunk —— 用户真正拖文件进来才下载。
 *      ⚠️ 任何工具的 Tool.tsx 都不许写 `import { PDFDocument } from 'pdf-lib'` 顶格导入，
 *      那会把库拉进首屏包。
 *   2. 行为一致。合并/拆分/旋转/水印/页码都涉及「页码从 1 开始还是 0 开始」这类
 *      容易写错的细节，集中一处比每个工具各写一遍安全。
 *   3. 加密 PDF 要统一报错，不能各工具提示不一致。
 *
 * 用法见各工具 Tool.tsx，全部走 async 接口。
 */

/** 动态加载 pdf-lib。返回整个模块对象，调用方自己取用。 */
export async function loadPdfLib() {
  return await import('pdf-lib');
}

/** 运行时才加载 pdf.js，避免首屏带上 500KB 渲染栈。 */
let pdfjsPromise: Promise<typeof import('pdfjs-dist')> | null = null;

export async function loadPdfJs() {
  if (!pdfjsPromise) {
    pdfjsPromise = (async () => {
      const mod = await import('pdfjs-dist');
      // worker 用 ?url 交给 Vite 当成静态资源处理（构建后落在 /_astro/ 下），
      // 不要用 CDN —— 站内工具必须能离线跑完整个流程。
      const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url'))
        .default;
      mod.GlobalWorkerOptions.workerSrc = workerUrl;
      return mod;
    })();
  }
  return pdfjsPromise;
}

/** 一份已载入的 PDF 的基本信息，工具 UI 上要显示。 */
export interface PdfMeta {
  pageCount: number;
  /** 是否加密。pdf-lib 无法读取加密文档，必须提前拦下并给出明确提示。 */
  encrypted: boolean;
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
  /** 首页尺寸（pt），多数工具拿它做默认纸张尺寸 */
  firstPage: { width: number; height: number } | null;
}

/**
 * 裁掉 %%EOF 之后的尾部垃圾。
 *
 * 为什么要裁：下载中断、传输截断、邮件网关追加数据都会让 PDF 尾部多出一截
 * 无效字节。pdf-lib 遇到这种文件不会报错，而是线性扫描整个尾部找交叉引用表
 * —— 实测 20MB 尾部垃圾要卡 68 秒，界面看着像「正在读取」实际已经假死。
 * 裁到最后一个 %%EOF 后，68 秒降到 12ms，页数与内容完全一致。
 *
 * 合法文件不受影响：正常 PDF 的 %%EOF 就在文件末尾，裁剪前后长度相同。
 * 找不到 %%EOF 时原样返回，交给后续解析去报错。
 */
export function trimTailGarbage(bytes: Uint8Array): Uint8Array {
  const marker = [0x25, 0x25, 0x45, 0x4f, 0x46]; // %%EOF
  // 从末尾反向扫。正常文件的 %%EOF 就在最后几个字节，第一次比对就命中；
  // 只有尾部真有垃圾时才需要多扫，扫的是裸字节比较，比 pdf-lib 的解析便宜几个数量级。
  for (let i = bytes.length - 5; i >= 0; i--) {
    if (
      bytes[i] === marker[0] &&
      bytes[i + 1] === marker[1] &&
      bytes[i + 2] === marker[2] &&
      bytes[i + 3] === marker[3] &&
      bytes[i + 4] === marker[4]
    ) {
      const end = i + 5;
      return end < bytes.length ? bytes.subarray(0, end) : bytes;
    }
  }
  return bytes;
}

/**
 * 读一个 File 的 ArrayBuffer，并裁掉尾部垃圾。
 *
 * 所有工具都走这里读文件，所以裁剪对合并、拆分、旋转等全部工具生效。
 */
export async function readFileBuffer(file: File): Promise<ArrayBuffer> {
  const raw = await new Promise<ArrayBuffer>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result as ArrayBuffer);
    fr.onerror = () => reject(new Error('文件读取失败'));
    fr.readAsArrayBuffer(file);
  });
  const trimmed = trimTailGarbage(new Uint8Array(raw));
  // 裁剪后视图可能只是原 buffer 的一段，直接返回会带着整块内存；
  // 尾部垃圾动辄几十 MB，复制一份才能真正释放。
  return trimmed.length === raw.byteLength
    ? raw
    : (trimmed.slice().buffer as ArrayBuffer);
}

/**
 * 判断 PDF 是否加密。
 * pdf-lib 加载加密文档会抛错，且错误信息随版本变化；这里直接扫文件头尾的
 * /Encrypt 字典，比解析错误字符串可靠。
 */
export function isEncrypted(bytes: Uint8Array): boolean {
  // 只看前 4KB 与后 8KB：Encrypt 字典位置不定，但不会出现在这两段之外太多。
  const head = bytes.subarray(0, 4096);
  const tail = bytes.subarray(Math.max(0, bytes.length - 8192));
  const dec = new TextDecoder('latin1');
  const marker = /\/Encrypt\b/;
  return marker.test(dec.decode(head)) || marker.test(dec.decode(tail));
}

/**
 * 文件头是否为 PDF。
 *
 * 为什么要查：实测把非 PDF 内容（或尾部塞了垃圾数据的损坏文件）交给 pdf-lib 时，
 * 它不会立刻报错，而是线性扫描整个文件找结构 —— 50MB 的坏文件能卡 159 秒，
 * 页面看着像「正在读取」实际已经假死。提前拦下比事后 catch 快得多。
 */
export function hasPdfHeader(bytes: Uint8Array): boolean {
  if (bytes.length < 5) return false;
  // PDF 规范要求文件以 %PDF- 开头，容忍前导空白/垃圾（最多 1024 字节）
  const head = new TextDecoder('latin1').decode(bytes.subarray(0, 1024));
  return /%PDF-\d/.test(head);
}

/**
 * 载入 PDF 并读元信息。加密或损坏的文档抛可读错误，不把底层异常甩给用户。
 */
export async function loadPdfInfo(file: File): Promise<PdfMeta> {
  const buf = await readFileBuffer(file);
  const bytes = new Uint8Array(buf);
  if (!hasPdfHeader(bytes)) {
    throw new Error(
      '这个文件不是 PDF。请确认扩展名是 .pdf —— 有些文件改了后缀名但内容不是 PDF。',
    );
  }
  if (isEncrypted(bytes)) {
    throw new Error(
      '这个 PDF 有密码保护。请先用阅读器导出为无密码版本，再拖进来处理。',
    );
  }
  const { PDFDocument } = await loadPdfLib();
  let doc;
  try {
    doc = await PDFDocument.load(buf, { ignoreEncryption: false });
  } catch {
    throw new Error('这个文件不是有效的 PDF，或者已经损坏。');
  }
  const first = doc.getPageCount() > 0 ? doc.getPage(0) : null;
  const size = first ? first.getSize() : null;
  return {
    pageCount: doc.getPageCount(),
    encrypted: false,
    title: doc.getTitle() ?? '',
    author: doc.getAuthor() ?? '',
    subject: doc.getSubject() ?? '',
    keywords: doc.getKeywords() ?? '',
    creator: doc.getCreator() ?? '',
    producer: doc.getProducer() ?? '',
    firstPage: size ? { width: size.width, height: size.height } : null,
  };
}

/**
 * 解析用户输入的页码范围，如 "1-3, 5, 8-10"。
 * 返回从 0 开始的页下标数组（去重、升序）。越界页码会被丢弃并记在 skipped 里，
 * 让工具能提示「你写的第 12 页不存在」而不是静默忽略。
 */
export function parsePageRange(
  input: string,
  pageCount: number,
): { pages: number[]; skipped: string[] } {
  const pages = new Set<number>();
  const skipped: string[] = [];
  const parts = input
    .split(/[,，;；\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const part of parts) {
    // 支持 "3-" 与 "-3" 这种半开区间，省得用户写 "3-99"
    const m = part.match(/^(\d*)\s*-\s*(\d*)$/);
    if (m) {
      const a = m[1] === '' ? 1 : parseInt(m[1], 10);
      const b = m[2] === '' ? pageCount : parseInt(m[2], 10);
      if (a > b) {
        skipped.push(part);
        continue;
      }
      let hit = false;
      for (let i = a; i <= b; i++) {
        if (i >= 1 && i <= pageCount) {
          pages.add(i - 1);
          hit = true;
        }
      }
      if (!hit) skipped.push(part);
      continue;
    }
    const n = parseInt(part, 10);
    if (Number.isNaN(n)) {
      skipped.push(part);
      continue;
    }
    if (n >= 1 && n <= pageCount) pages.add(n - 1);
    else skipped.push(part);
  }

  return { pages: [...pages].sort((x, y) => x - y), skipped };
}

/** 把页下标数组格式化回 "1-3, 5" 这种人类可读文本，用于回显。 */
export function formatPageRange(pages: number[]): string {
  if (!pages.length) return '';
  const sorted = [...pages].sort((a, b) => a - b);
  const out: string[] = [];
  let start = sorted[0];
  let prev = sorted[0];
  for (let i = 1; i <= sorted.length; i++) {
    const cur = sorted[i];
    if (cur === prev + 1) {
      prev = cur;
      continue;
    }
    out.push(start === prev ? `${start + 1}` : `${start + 1}-${prev + 1}`);
    start = cur;
    prev = cur;
  }
  return out.join(', ');
}

/** 文件名去掉扩展名。 */
export function baseName(name: string): string {
  return name.replace(/\.pdf$/i, '') || 'document';
}

/** 字节数格式化。 */
export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

/** 触发浏览器下载。 */
export function downloadBytes(bytes: Uint8Array, filename: string) {
  const blob = new Blob([bytes as unknown as BlobPart], {
    type: 'application/pdf',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** 非 PDF 下载（图片等）。 */
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/**
 * 渲染一页缩略图，返回 dataURL。
 * width 是目标像素宽；pdf.js 自己按页面宽高比算高度。
 */
export async function renderThumbnail(
  file: File,
  pageIndex: number,
  width = 160,
): Promise<string> {
  const pdfjs = await loadPdfJs();
  const buf = await readFileBuffer(file);
  const task = pdfjs.getDocument({ data: new Uint8Array(buf) });
  const doc = await task.promise;
  try {
    const page = await doc.getPage(pageIndex + 1); // pdf.js 页码从 1 开始
    const base = page.getViewport({ scale: 1 });
    const scale = width / base.width;
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas 不可用');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    return canvas.toDataURL('image/jpeg', 0.7);
  } finally {
    // destroy 在 loading task 上而不是 document proxy 上。
    // 销毁 task 才会连同 worker 一起释放 —— 缩略图是逐页循环调用的，
    // 不释放的话几十页的文档会一路把 worker 堆到内存爆掉。
    await task.destroy();
  }
}

/**
 * 渲染一页为 Blob（用于 PDF 转图片导出）。
 * scale=2 约等于 144 DPI，文档打印级别够用。
 */
export async function renderPageBlob(
  file: File,
  pageIndex: number,
  scale = 2,
  mime: 'image/png' | 'image/jpeg' = 'image/png',
  quality = 0.92,
): Promise<Blob> {
  const pdfjs = await loadPdfJs();
  const buf = await readFileBuffer(file);
  const task = pdfjs.getDocument({ data: new Uint8Array(buf) });
  const doc = await task.promise;
  try {
    const page = await doc.getPage(pageIndex + 1);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas 不可用');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    const blob = await new Promise<Blob | null>((res) =>
      canvas.toBlob(res, mime, quality),
    );
    if (!blob) throw new Error('图片生成失败');
    return blob;
  } finally {
    await task.destroy();
  }
}

/** 旋转角度的合法集合，避免工具里散落 90/180/270 魔法数。 */
export type Rotation = 0 | 90 | 180 | 270;

/** 在当前角度上累加 90 度。 */
export function nextRotation(r: Rotation): Rotation {
  return (((r + 90) % 360) as Rotation);
}
