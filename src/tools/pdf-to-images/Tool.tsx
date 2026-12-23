import { useState } from 'preact/hooks';
import PdfDropzone from '@/tools/_shared/PdfDropzone';
import {
  loadPdfInfo,
  renderThumbnail,
  renderPageBlob,
  parsePageRange,
  formatPageRange,
  downloadBlob,
  baseName,
  formatBytes,
  type PdfMeta,
} from '@/tools/_shared/pdf-engine';

type Mime = 'image/png' | 'image/jpeg';

export default function PdfToImagesTool() {
  const [file, setFile] = useState<File | null>(null);
  const [meta, setMeta] = useState<PdfMeta | null>(null);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [mime, setMime] = useState<Mime>('image/png');
  const [scale, setScale] = useState(2);
  const [rangeText, setRangeText] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ name: string; size: number }[]>([]);

  const reset = () => {
    setFile(null);
    setMeta(null);
    setThumbs([]);
    setRangeText('');
    setResult([]);
    setError('');
    setProgress('');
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
    setLoading(true);
    try {
      const info = await loadPdfInfo(f);
      setMeta(info);
      const list: string[] = new Array(info.pageCount).fill('');
      setThumbs([...list]);
      for (let i = 0; i < info.pageCount; i++) {
        const url = await renderThumbnail(f, i, 130).catch(() => '');
        if (!url) continue;
        list[i] = url;
        setThumbs([...list]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '读取失败');
      setFile(null);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  };

  const parsed = meta
    ? parsePageRange(rangeText, meta.pageCount)
    : { pages: [], skipped: [] };
  const picked = new Set(parsed.pages);
  const showCount = meta ? Math.min(meta.pageCount, 60) : 0;
  const ext = mime === 'image/png' ? 'png' : 'jpg';

  const toggle = (idx: number) => {
    const next = new Set(picked);
    if (next.has(idx)) next.delete(idx);
    else next.add(idx);
    setRangeText(formatPageRange([...next]));
    setResult([]);
  };

  const run = async () => {
    if (!file || !meta) return;
    // 没指定页码就转全部
    const pages = parsed.pages.length
      ? parsed.pages
      : Array.from({ length: meta.pageCount }, (_, i) => i);
    if (pages.length > 60) {
      setError(
        `一次最多转 60 页，当前选了 ${pages.length} 页。缩小范围或分批处理，大文档建议先用拆分工具分开。`,
      );
      return;
    }
    setBusy(true);
    setError('');
    const out: { name: string; size: number }[] = [];
    try {
      for (let n = 0; n < pages.length; n++) {
        const i = pages[n];
        setProgress(`正在渲染第 ${n + 1} / ${pages.length} 页…`);
        const blob = await renderPageBlob(file, i, scale, mime, 0.92);
        const name = `${baseName(file.name)}-第${String(i + 1).padStart(3, '0')}页.${ext}`;
        downloadBlob(blob, name);
        out.push({ name, size: blob.size });
        setResult([...out]);
        // 给浏览器喘口气，避免连续下载被拦截
        await new Promise((r) => setTimeout(r, 400));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '转换失败');
    } finally {
      setBusy(false);
      setProgress('');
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

          <div class="space-y-3 rounded-xl bg-base-200 px-4 py-3">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-sm">格式</span>
              {(
                [
                  ['image/png', 'PNG（清晰）'],
                  ['image/jpeg', 'JPEG（体积小）'],
                ] as [Mime, string][]
              ).map(([v, l]) => (
                <button
                  key={v}
                  type="button"
                  class={`btn btn-sm ${mime === v ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => {
                    setMime(v);
                    setResult([]);
                  }}
                >
                  {l}
                </button>
              ))}
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <span class="text-sm">清晰度</span>
              {(
                [
                  [1, '1 倍（约 96 DPI）'],
                  [2, '2 倍（约 144 DPI）'],
                  [3, '3 倍（约 216 DPI）'],
                ] as [number, string][]
              ).map(([v, l]) => (
                <button
                  key={v}
                  type="button"
                  class={`btn btn-sm ${scale === v ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => {
                    setScale(v);
                    setResult([]);
                  }}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          <div class="space-y-2">
            <label class="form-control w-full">
              <span class="label-text mb-1 text-sm">
                要转的页码，留空则转全部，例如 <code>1, 3, 5-8</code>
              </span>
              <input
                type="text"
                class="input input-bordered w-full"
                placeholder={`全部 ${meta.pageCount} 页`}
                value={rangeText}
                onInput={(e) =>
                  setRangeText((e.target as HTMLInputElement).value)
                }
              />
            </label>
            {parsed.skipped.length > 0 && (
              <p class="text-xs text-warning">
                这些页码超出范围或写法有误，已忽略：{parsed.skipped.join('、')}
              </p>
            )}
            <p class="text-xs opacity-60">
              将导出{' '}
              {parsed.pages.length
                ? `${parsed.pages.length} 页`
                : `全部 ${meta.pageCount} 页`}
              。也可以在下面点缩略图勾选。
            </p>
          </div>

          {showCount > 0 && (
            <div class="max-h-96 overflow-y-auto rounded-xl border border-base-300 p-3">
              <div class="grid grid-cols-3 gap-3 sm:grid-cols-5 md:grid-cols-6">
                {thumbs.slice(0, showCount).map((src, i) => {
                  const on = picked.has(i);
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => toggle(i)}
                      class={`group relative rounded-lg border p-1 text-center transition ${
                        on
                          ? 'border-primary bg-primary/10'
                          : 'border-base-300 hover:border-base-content/30'
                      }`}
                    >
                      {src ? (
                        <img
                          src={src}
                          alt={`第 ${i + 1} 页`}
                          class="mx-auto h-24 w-full rounded bg-white object-contain"
                        />
                      ) : (
                        <div class="flex h-24 w-full items-center justify-center rounded bg-base-200 text-xs opacity-40">
                          {loading ? '渲染中' : '—'}
                        </div>
                      )}
                      <span class="mt-1 block text-xs">{i + 1}</span>
                      {on && (
                        <span class="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] text-primary-content">
                          ✓
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              {meta.pageCount > showCount && (
                <p class="mt-3 text-center text-xs opacity-60">
                  文档共 {meta.pageCount} 页，这里只显示前 {showCount} 页。超出部分请用页码输入。
                </p>
              )}
            </div>
          )}

          <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-base-200 px-4 py-3">
            <span class="text-sm">
              {busy ? progress || '处理中…' : '一次最多 60 页'}
            </span>
            <button
              type="button"
              class="btn btn-sm btn-primary"
              disabled={busy}
              onClick={run}
            >
              {busy ? '渲染中…' : '导出图片'}
            </button>
          </div>
        </>
      )}

      {result.length > 0 && (
        <div class="rounded-xl bg-success/10 px-4 py-3 text-sm">
          <p class="mb-1">已导出 {result.length} 张图片，浏览器已开始下载：</p>
          <ul class="list-inside list-disc space-y-0.5 text-xs opacity-80">
            {result.slice(0, 6).map((r) => (
              <li key={r.name}>
                {r.name} · {formatBytes(r.size)}
              </li>
            ))}
            {result.length > 6 && <li>…等共 {result.length} 张</li>}
          </ul>
          <p class="mt-2 text-xs opacity-70">
            浏览器若提示「该网站想下载多个文件」，点允许即可。
          </p>
        </div>
      )}
    </div>
  );
}
