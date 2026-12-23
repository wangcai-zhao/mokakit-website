import { useState } from 'preact/hooks';
import PdfDropzone from '@/tools/_shared/PdfDropzone';
import {
  loadPdfLib,
  downloadBytes,
  formatBytes,
} from '@/tools/_shared/pdf-engine';

type Paper = 'a4' | 'letter' | 'fit';
type Orient = 'portrait' | 'landscape';

/** 纸张尺寸（pt，1pt = 1/72 英寸）。A4 = 595×842，Letter = 612×792。 */
const PAPERS: Record<Exclude<Paper, 'fit'>, [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
};

interface ImgItem {
  id: string;
  file: File;
  url: string;
  width: number;
  height: number;
  error?: string;
}

let seq = 0;

function loadImage(file: File): Promise<{ img: HTMLImageElement; url: string }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('图片解码失败'));
    };
    img.src = url;
  });
}

/** 把任意图片转成 JPEG 字节。PDF 不直接支持 WebP，统一走这一步。 */
function toJpeg(img: HTMLImageElement, quality = 0.92): Promise<Uint8Array> {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('canvas 不可用');
  ctx.fillStyle = '#ffffff'; // 透明底压成白底，否则 JPEG 会把透明变黑
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0);
  return new Promise((resolve, reject) => {
    c.toBlob(
      (b) => {
        if (!b) return reject(new Error('图片转换失败'));
        b.arrayBuffer().then((buf) => resolve(new Uint8Array(buf)));
      },
      'image/jpeg',
      quality,
    );
  });
}

export default function ImagesToPdfTool() {
  const [items, setItems] = useState<ImgItem[]>([]);
  const [paper, setPaper] = useState<Paper>('a4');
  const [orient, setOrient] = useState<Orient>('portrait');
  const [margin, setMargin] = useState(24);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  const addFiles = async (files: File[]) => {
    setError('');
    setDone('');
    const imgs = files.filter((f) => f.type.startsWith('image/'));
    if (!imgs.length) {
      setError('请选择图片文件（JPEG / PNG / WebP）');
      return;
    }
    const list: ImgItem[] = [];
    for (const file of imgs) {
      try {
        const { img, url } = await loadImage(file);
        list.push({
          id: `img-${Date.now()}-${seq++}`,
          file,
          url,
          width: img.naturalWidth,
          height: img.naturalHeight,
        });
      } catch {
        list.push({
          id: `img-${Date.now()}-${seq++}`,
          file,
          url: '',
          width: 0,
          height: 0,
          error: '无法读取这张图片',
        });
      }
    }
    setItems((prev) => [...prev, ...list]);
  };

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    setItems((prev) => {
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  };

  const remove = (id: string) => {
    setItems((prev) => {
      const target = prev.find((it) => it.id === id);
      if (target?.url) URL.revokeObjectURL(target.url);
      return prev.filter((it) => it.id !== id);
    });
  };

  const clear = () => {
    items.forEach((it) => it.url && URL.revokeObjectURL(it.url));
    setItems([]);
    setDone('');
    setError('');
  };

  const valid = items.filter((it) => !it.error && it.width > 0);

  const run = async () => {
    if (!valid.length) {
      setError('请先添加图片');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { PDFDocument } = await loadPdfLib();
      const doc = await PDFDocument.create();

      for (const it of valid) {
        const img = await loadImage(it.file);
        const jpg = await toJpeg(img.img);
        const embedded = await doc.embedJpg(jpg);

        let pw: number;
        let ph: number;
        if (paper === 'fit') {
          // 原图尺寸：1px 当 1pt 太小，按 0.75 缩放成接近实际打印大小
          pw = it.width * 0.75;
          ph = it.height * 0.75;
        } else {
          const [a, b] = PAPERS[paper];
          const landscape = orient === 'landscape';
          pw = landscape ? b : a;
          ph = landscape ? a : b;
        }

        const page = doc.addPage([pw, ph]);
        const availW = pw - margin * 2;
        const availH = ph - margin * 2;
        // 等比缩放适配可用区域，只缩不放（放大会糊）
        const scale = Math.min(availW / it.width, availH / it.height, 1);
        const drawW = it.width * scale;
        const drawH = it.height * scale;

        page.drawImage(embedded, {
          x: (pw - drawW) / 2,
          y: (ph - drawH) / 2,
          width: drawW,
          height: drawH,
        });
      }

      const bytes = await doc.save();
      const name = `图片合并-${valid.length}张.pdf`;
      downloadBytes(bytes, name);
      setDone(name);
    } catch (e) {
      setError(e instanceof Error ? e.message : '转换失败');
    } finally {
      setBusy(false);
    }
  };

  // 图片项自己渲染行，不用 PdfFileRow —— 那里显示的是页数，图片要显示像素尺寸
  return (
    <div class="space-y-4">
      {error && <p class="text-sm text-error">{error}</p>}

      <PdfDropzone
        onPick={addFiles}
        hasFiles={items.length > 0}
        hint="点击选择多张图片，或把图片拖进来"
        accept="image/jpeg,image/png,image/webp"
      />

      {items.length > 0 && (
        <>
          <div class="space-y-2">
            {items.map((it, i) => (
              <div
                key={it.id}
                class="flex items-center gap-3 rounded-xl bg-base-200 px-3 py-2"
              >
                {it.url ? (
                  <img
                    src={it.url}
                    alt=""
                    class="h-14 w-14 shrink-0 rounded border border-base-300 bg-white object-contain"
                  />
                ) : (
                  <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded border border-base-300 bg-base-100 text-xs opacity-40">
                    ?
                  </div>
                )}
                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm">{it.file.name}</p>
                  <p class="text-xs opacity-60">
                    {it.error ? (
                      <span class="text-error">{it.error}</span>
                    ) : (
                      <>
                        {it.width}×{it.height} · {formatBytes(it.file.size)}
                      </>
                    )}
                  </p>
                </div>
                <div class="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    class="btn btn-xs btn-ghost"
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                    aria-label="上移"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    class="btn btn-xs btn-ghost"
                    disabled={i === items.length - 1}
                    onClick={() => move(i, 1)}
                    aria-label="下移"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    class="btn btn-xs btn-ghost text-error"
                    onClick={() => remove(it.id)}
                    aria-label="移除"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div class="space-y-3 rounded-xl bg-base-200 px-4 py-3">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-sm">纸张</span>
              {(
                [
                  ['a4', 'A4'],
                  ['letter', 'Letter'],
                  ['fit', '按原图尺寸'],
                ] as [Paper, string][]
              ).map(([v, l]) => (
                <button
                  key={v}
                  type="button"
                  class={`btn btn-sm ${paper === v ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setPaper(v)}
                >
                  {l}
                </button>
              ))}
            </div>

            {paper !== 'fit' && (
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-sm">方向</span>
                {(
                  [
                    ['portrait', '纵向'],
                    ['landscape', '横向'],
                  ] as [Orient, string][]
                ).map(([v, l]) => (
                  <button
                    key={v}
                    type="button"
                    class={`btn btn-sm ${orient === v ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => setOrient(v)}
                  >
                    {l}
                  </button>
                ))}
              </div>
            )}

            <label class="form-control max-w-xs">
              <span class="label-text mb-1 text-xs">页边距 {margin}pt</span>
              <input
                type="range"
                min={0}
                max={72}
                class="range range-sm"
                value={margin}
                onInput={(e) =>
                  setMargin(parseInt((e.target as HTMLInputElement).value, 10))
                }
              />
            </label>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-base-200 px-4 py-3">
            <span class="text-sm">
              <span class="font-medium">{valid.length}</span> 张图片 →{' '}
              <span class="font-medium">{valid.length}</span> 页 PDF
            </span>
            <div class="flex gap-2">
              <button type="button" class="btn btn-xs btn-ghost" onClick={clear}>
                清空
              </button>
              <button
                type="button"
                class="btn btn-sm btn-primary"
                disabled={busy || valid.length === 0}
                onClick={run}
              >
                {busy ? '转换中…' : '生成 PDF'}
              </button>
            </div>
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
