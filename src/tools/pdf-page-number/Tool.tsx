import { useState } from 'preact/hooks';
import PdfDropzone from '@/tools/_shared/PdfDropzone';
import {
  loadPdfLib,
  loadPdfInfo,
  readFileBuffer,
  downloadBytes,
  baseName,
  formatBytes,
  type PdfMeta,
} from '@/tools/_shared/pdf-engine';

type Pos = 'bottom-center' | 'bottom-left' | 'bottom-right' | 'top-center';
type Fmt = 'n' | 'n-of-total' | 'cn';

/**
 * 页码用 pdf-lib 标准字体直接写 —— 页码是纯数字/拉丁字符，
 * 不涉及中文，所以不需要走水印那条 canvas 渲染的路（那样会变成图片、不能选中）。
 * 若用户选了中文格式，这里用 canvas 兜底，保证不出乱码。
 */
const CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

function toCn(n: number): string {
  if (n <= 10) return CN[n];
  if (n < 20) return '十' + (n % 10 === 0 ? '' : CN[n % 10]);
  if (n < 100) {
    const t = Math.floor(n / 10);
    const u = n % 10;
    return CN[t] + '十' + (u === 0 ? '' : CN[u]);
  }
  return String(n);
}

/**
 * 把中文页码渲染成 PNG。
 *
 * ⚠️ 中文格式不能直接 drawText：pdf-lib 的 StandardFonts 只有 Latin 字符集，
 * 写「第 1 页」会直接输出乱码。这里和 pdf-watermark 一样走 canvas，
 * 用系统自带中文字体渲染后贴图，保证任何字符都正常显示。
 */
async function cnLabelToPng(
  text: string,
  size: number,
): Promise<{ bytes: Uint8Array; width: number; height: number }> {
  const scale = 3; // 页码字号小，多给点分辨率才清晰
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas 不可用');
  const font = `${size * scale}px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC","Hiragino Sans GB",sans-serif`;
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + 8 * scale;
  const h = Math.ceil(size * scale * 1.4);
  canvas.width = Math.max(1, w);
  canvas.height = Math.max(1, h);
  ctx.font = font; // 改尺寸会重置上下文状态，必须重设
  ctx.fillStyle = '#404040';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 4 * scale, canvas.height / 2);
  const blob = await new Promise<Blob | null>((res) =>
    canvas.toBlob(res, 'image/png'),
  );
  if (!blob) throw new Error('页码生成失败');
  return {
    bytes: new Uint8Array(await blob.arrayBuffer()),
    width: canvas.width / scale,
    height: canvas.height / scale,
  };
}

export default function PdfPageNumberTool() {
  const [file, setFile] = useState<File | null>(null);
  const [meta, setMeta] = useState<PdfMeta | null>(null);
  const [pos, setPos] = useState<Pos>('bottom-center');
  const [fmt, setFmt] = useState<Fmt>('n');
  const [start, setStart] = useState(1);
  const [size, setSize] = useState(10);
  const [margin, setMargin] = useState(24);
  const [skipFirst, setSkipFirst] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  const reset = () => {
    setFile(null);
    setMeta(null);
    setError('');
    setDone('');
  };

  const pick = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    if (f.type !== 'application/pdf' && !/\.pdf$/i.test(f.name)) {
      setError('请选择 PDF 文件（.pdf）');
      return;
    }
    reset();
    setFile(f);
    try {
      setMeta(await loadPdfInfo(f));
    } catch (e) {
      setError(e instanceof Error ? e.message : '读取失败');
      setFile(null);
      setMeta(null);
    }
  };

  /** 生成第 n 页要显示的文本。 */
  const label = (n: number, total: number) => {
    if (fmt === 'n-of-total') return `${n} / ${total}`;
    if (fmt === 'cn') return `第 ${toCn(n)} 页`;
    return String(n);
  };

  const sample = meta
    ? label(start, meta.pageCount)
    : label(1, 20);

  const run = async () => {
    if (!file || !meta) return;
    setBusy(true);
    setError('');
    try {
      const { PDFDocument, StandardFonts, rgb } = await loadPdfLib();
      const doc = await PDFDocument.load(await readFileBuffer(file));
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const pages = doc.getPages();
      const total = pages.length;
      // 中文格式只渲染一次：同一份 PNG 贴到每页，只是位置不同
      let cnImg: Awaited<ReturnType<typeof doc.embedPng>> | null = null;
      let cnSize = { width: 0, height: 0 };
      if (fmt === 'cn') {
        const png = await cnLabelToPng(sample, size);
        cnImg = await doc.embedPng(png.bytes);
        cnSize = { width: png.width, height: png.height };
      }

      for (let i = 0; i < total; i++) {
        if (skipFirst && i === 0) continue;
        // 跳过首页时编号仍从 start 起算，封面不占号，避免正文从 1 开始错位
        const num = start + (skipFirst ? i - 1 : i);
        const text = label(num, total + start - 1);
        const page = pages[i];
        const { width, height } = page.getSize();

        const isCn = fmt === 'cn' && cnImg;
        const tw = isCn ? cnSize.width : font.widthOfTextAtSize(text, size);
        const th = isCn ? cnSize.height : size;

        let x = (width - tw) / 2;
        let y = margin;
        if (pos === 'bottom-left') x = margin;
        else if (pos === 'bottom-right') x = width - tw - margin;
        else if (pos === 'top-center') y = height - margin - th;

        if (isCn && cnImg) {
          page.drawImage(cnImg, { x, y, width: tw, height: th });
        } else {
          page.drawText(text, {
            x,
            y,
            size,
            font,
            color: rgb(0.25, 0.25, 0.25),
          });
        }
      }

      const bytes = await doc.save();
      const name = `${baseName(file.name)}-页码.pdf`;
      downloadBytes(bytes, name);
      setDone(name);
    } catch (e) {
      setError(e instanceof Error ? e.message : '加页码失败');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div class="space-y-4">
      {error && <p class="text-sm text-error">{error}</p>}

      {!file && (
        <PdfDropzone
          onPick={pick}
          hasFiles={false}
          hint="点击选择 PDF，或把文件拖进来"
          multiple={false}
        />
      )}

      {file && meta && (
        <>
          <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-base-200 px-4 py-3 text-sm">
            <span class="truncate">
              {file.name} · {meta.pageCount} 页 · {formatBytes(file.size)}
            </span>
            <button type="button" class="btn btn-xs btn-ghost" onClick={reset}>
              换一个文件
            </button>
          </div>

          <div class="space-y-3">
            <div>
              <p class="mb-1 text-sm">位置</p>
              <div class="flex flex-wrap gap-2">
                {(
                  [
                    ['bottom-center', '页脚居中'],
                    ['bottom-left', '页脚左下'],
                    ['bottom-right', '页脚右下'],
                    ['top-center', '页眉居中'],
                  ] as [Pos, string][]
                ).map(([v, l]) => (
                  <button
                    key={v}
                    type="button"
                    class={`btn btn-sm ${pos === v ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => setPos(v)}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p class="mb-1 text-sm">格式</p>
              <div class="flex flex-wrap gap-2">
                {(
                  [
                    ['n', '1'],
                    ['n-of-total', '1 / 20'],
                    ['cn', '第 1 页'],
                  ] as [Fmt, string][]
                ).map(([v, l]) => (
                  <button
                    key={v}
                    type="button"
                    class={`btn btn-sm ${fmt === v ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => setFmt(v)}
                  >
                    {l}
                  </button>
                ))}
                <span class="self-center text-xs opacity-60">
                  实际效果：{sample}
                </span>
              </div>
            </div>

            <div class="grid gap-3 sm:grid-cols-3">
              <label class="form-control">
                <span class="label-text mb-1 text-xs">起始页码</span>
                <input
                  type="number"
                  min={0}
                  max={9999}
                  class="input input-bordered input-sm w-full"
                  value={start}
                  onInput={(e) => {
                    const v = parseInt((e.target as HTMLInputElement).value, 10);
                    setStart(Number.isNaN(v) || v < 0 ? 0 : v);
                  }}
                />
              </label>
              <label class="form-control">
                <span class="label-text mb-1 text-xs">字号 {size}pt</span>
                <input
                  type="range"
                  min={6}
                  max={24}
                  class="range range-sm"
                  value={size}
                  onInput={(e) =>
                    setSize(parseInt((e.target as HTMLInputElement).value, 10))
                  }
                />
              </label>
              <label class="form-control">
                <span class="label-text mb-1 text-xs">边距 {margin}pt</span>
                <input
                  type="range"
                  min={10}
                  max={60}
                  class="range range-sm"
                  value={margin}
                  onInput={(e) =>
                    setMargin(
                      parseInt((e.target as HTMLInputElement).value, 10),
                    )
                  }
                />
              </label>
            </div>

            <label class="label cursor-pointer justify-start gap-2">
              <input
                type="checkbox"
                class="checkbox checkbox-sm"
                checked={skipFirst}
                onChange={(e) =>
                  setSkipFirst((e.target as HTMLInputElement).checked)
                }
              />
              <span class="label-text text-sm">
                跳过首页（封面不加页码，正文仍从起始号连续编号）
              </span>
            </label>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-base-200 px-4 py-3">
            <span class="text-sm">
              将为{' '}
              <span class="font-medium">
                {skipFirst ? meta.pageCount - 1 : meta.pageCount}
              </span>{' '}
              页加页码
            </span>
            <button
              type="button"
              class="btn btn-sm btn-primary"
              disabled={busy}
              onClick={run}
            >
              {busy ? '处理中…' : '加页码并下载'}
            </button>
          </div>
        </>
      )}

      {done && (
        <p class="rounded-xl bg-success/10 px-4 py-3 text-sm">
          已生成 <span class="font-medium">{done}</span>，浏览器已开始下载。
        </p>
      )}
    </div>
  );
}
