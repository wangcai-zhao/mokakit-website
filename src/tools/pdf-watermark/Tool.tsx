import { useState } from 'preact/hooks';
import PdfDropzone from '@/tools/_shared/PdfDropzone';
import {
  loadPdfLib,
  loadPdfInfo,
  readFileBuffer,
  renderThumbnail,
  downloadBytes,
  baseName,
  formatBytes,
  type PdfMeta,
} from '@/tools/_shared/pdf-engine';

type Position = 'center' | 'tile' | 'bottom-right' | 'top-left';

/**
 * 把水印文字画到 canvas 上再转成 PNG。
 *
 * 为什么不用 pdf-lib 自带的 drawText：pdf-lib 只内置 Latin 标准字体
 * （Helvetica / Courier / Times），写中文会直接变成乱码或方块。
 * 走 canvas 可以用系统自带中文字体渲染，任何字符都能正常显示，
 * 而且不用往站里塞几 MB 的 CJK 字体文件。
 */
async function textToPng(
  text: string,
  fontSize: number,
  color: string,
): Promise<{ bytes: Uint8Array; width: number; height: number }> {
  const scale = 2; // 2 倍分辨率，清晰度够用且体积不失控
  const pad = Math.round(fontSize * 0.4);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas 不可用');

  const font = `bold ${fontSize * scale}px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC","Hiragino Sans GB",sans-serif`;
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + pad * 2 * scale;
  const h = Math.ceil(fontSize * scale * 1.3) + pad * 2 * scale;
  canvas.width = Math.max(1, w);
  canvas.height = Math.max(1, h);

  // 重新设字体（改 canvas 尺寸会重置上下文状态）
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, pad * scale, canvas.height / 2);

  const blob = await new Promise<Blob | null>((res) =>
    canvas.toBlob(res, 'image/png'),
  );
  if (!blob) throw new Error('水印生成失败');
  const buf = await blob.arrayBuffer();
  return {
    bytes: new Uint8Array(buf),
    width: canvas.width / scale,
    height: canvas.height / scale,
  };
}

const POSITIONS: { value: Position; label: string }[] = [
  { value: 'center', label: '页面正中' },
  { value: 'tile', label: '满页平铺' },
  { value: 'bottom-right', label: '右下角' },
  { value: 'top-left', label: '左上角' },
];

const PRESETS = ['内部资料', '仅供审批', '样稿', 'CONFIDENTIAL', '请勿外传'];

export default function PdfWatermarkTool() {
  const [file, setFile] = useState<File | null>(null);
  const [meta, setMeta] = useState<PdfMeta | null>(null);
  const [thumb, setThumb] = useState('');
  const [text, setText] = useState('内部资料');
  const [size, setSize] = useState(48);
  const [opacity, setOpacity] = useState(0.25);
  const [angle, setAngle] = useState(-30);
  const [position, setPosition] = useState<Position>('center');
  const [color, setColor] = useState('#888888');
  const [firstOnly, setFirstOnly] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  const reset = () => {
    setFile(null);
    setMeta(null);
    setThumb('');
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
      const info = await loadPdfInfo(f);
      setMeta(info);
      setThumb(await renderThumbnail(f, 0, 200).catch(() => ''));
    } catch (e) {
      setError(e instanceof Error ? e.message : '读取失败');
      setFile(null);
      setMeta(null);
    }
  };

  const run = async () => {
    if (!file || !meta) return;
    const t = text.trim();
    if (!t) {
      setError('请输入水印文字');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { PDFDocument, degrees } = await loadPdfLib();
      const mark = await textToPng(t, size, color);
      const doc = await PDFDocument.load(await readFileBuffer(file));
      const img = await doc.embedPng(mark.bytes);
      const pages = doc.getPages();
      const target = firstOnly ? pages.slice(0, 1) : pages;

      for (const page of target) {
        const { width: pw, height: ph } = page.getSize();
        const draw = (x: number, y: number, w: number, h: number) =>
          page.drawImage(img, {
            x,
            y,
            width: w,
            height: h,
            opacity,
            rotate: degrees(angle),
          });

        if (position === 'center') {
          draw((pw - mark.width) / 2, (ph - mark.height) / 2, mark.width, mark.height);
        } else if (position === 'bottom-right') {
          draw(pw - mark.width - 24, 24, mark.width, mark.height);
        } else if (position === 'top-left') {
          draw(24, ph - mark.height - 24, mark.width, mark.height);
        } else {
          // 满页平铺：留出间距，避免水印互相压住看不清
          const stepX = Math.max(mark.width + 60, pw / 2);
          const stepY = Math.max(mark.height + 60, ph / 3);
          for (let y = stepY / 2; y < ph + stepY; y += stepY) {
            for (let x = stepX / 2; x < pw + stepX; x += stepX) {
              draw(x - mark.width / 2, y - mark.height / 2, mark.width, mark.height);
            }
          }
        }
      }

      const bytes = await doc.save();
      const name = `${baseName(file.name)}-水印.pdf`;
      downloadBytes(bytes, name);
      setDone(name);
    } catch (e) {
      setError(e instanceof Error ? e.message : '加水印失败');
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

          <div class="grid gap-4 md:grid-cols-[1fr_200px]">
            <div class="space-y-3">
              <label class="form-control w-full">
                <span class="label-text mb-1 text-sm">水印文字</span>
                <input
                  type="text"
                  class="input input-bordered w-full"
                  maxLength={40}
                  value={text}
                  placeholder="支持中文、英文、数字"
                  onInput={(e) => setText((e.target as HTMLInputElement).value)}
                />
              </label>

              <div class="flex flex-wrap gap-1">
                {PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    class="btn btn-xs btn-ghost"
                    onClick={() => setText(p)}
                  >
                    {p}
                  </button>
                ))}
              </div>

              <div class="grid gap-3 sm:grid-cols-2">
                <label class="form-control">
                  <span class="label-text mb-1 text-xs">
                    字号 {size}px
                  </span>
                  <input
                    type="range"
                    min={12}
                    max={120}
                    class="range range-sm"
                    value={size}
                    onInput={(e) =>
                      setSize(parseInt((e.target as HTMLInputElement).value, 10))
                    }
                  />
                </label>
                <label class="form-control">
                  <span class="label-text mb-1 text-xs">
                    透明度 {Math.round(opacity * 100)}%
                  </span>
                  <input
                    type="range"
                    min={5}
                    max={100}
                    class="range range-sm"
                    value={Math.round(opacity * 100)}
                    onInput={(e) =>
                      setOpacity(
                        parseInt((e.target as HTMLInputElement).value, 10) / 100,
                      )
                    }
                  />
                </label>
                <label class="form-control">
                  <span class="label-text mb-1 text-xs">旋转 {angle}°</span>
                  <input
                    type="range"
                    min={-90}
                    max={90}
                    class="range range-sm"
                    value={angle}
                    onInput={(e) =>
                      setAngle(
                        parseInt((e.target as HTMLInputElement).value, 10),
                      )
                    }
                  />
                </label>
                <label class="form-control">
                  <span class="label-text mb-1 text-xs">颜色</span>
                  <input
                    type="color"
                    class="h-9 w-full cursor-pointer rounded border border-base-300"
                    value={color}
                    onInput={(e) =>
                      setColor((e.target as HTMLInputElement).value)
                    }
                  />
                </label>
              </div>

              <div class="flex flex-wrap gap-2">
                {POSITIONS.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    class={`btn btn-sm ${position === p.value ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => setPosition(p.value)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <label class="label cursor-pointer justify-start gap-2">
                <input
                  type="checkbox"
                  class="checkbox checkbox-sm"
                  checked={firstOnly}
                  onChange={(e) =>
                    setFirstOnly((e.target as HTMLInputElement).checked)
                  }
                />
                <span class="label-text text-sm">只加在第一页</span>
              </label>
            </div>

            {/* 效果示意：用首页缩略图叠加水印，直观看到角度与位置 */}
            <div class="flex flex-col items-center gap-2">
              <div class="relative w-full max-w-[200px] overflow-hidden rounded border border-base-300 bg-white">
                {thumb ? (
                  <img src={thumb} alt="首页预览" class="w-full" />
                ) : (
                  <div class="h-56 w-full bg-base-200" />
                )}
                <div class="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <span
                    style={{
                      fontSize: `${Math.max(10, Math.round(size / 3.2))}px`,
                      color,
                      opacity,
                      transform: `rotate(${angle}deg)`,
                    }}
                    class="whitespace-nowrap font-bold"
                  >
                    {text || '水印'}
                  </span>
                </div>
              </div>
              <span class="text-xs opacity-60">效果示意（以实际导出为准）</span>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-base-200 px-4 py-3">
            <span class="text-sm">
              将为 <span class="font-medium">{firstOnly ? 1 : meta.pageCount}</span> 页加水印
            </span>
            <button
              type="button"
              class="btn btn-sm btn-primary"
              disabled={busy || !text.trim()}
              onClick={run}
            >
              {busy ? '处理中…' : '加水印并下载'}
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
