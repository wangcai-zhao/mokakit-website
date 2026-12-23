import { useState, useEffect } from 'preact/hooks';
import PdfDropzone from '@/tools/_shared/PdfDropzone';
import {
  loadPdfLib,
  loadPdfInfo,
  readFileBuffer,
  renderThumbnail,
  parsePageRange,
  formatPageRange,
  downloadBytes,
  baseName,
  formatBytes,
  type PdfMeta,
} from '@/tools/_shared/pdf-engine';

type Mode = 'range' | 'each' | 'fixed';

export default function PdfSplitTool() {
  const [file, setFile] = useState<File | null>(null);
  const [meta, setMeta] = useState<PdfMeta | null>(null);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [mode, setMode] = useState<Mode>('range');
  const [rangeText, setRangeText] = useState('');
  const [fixedSize, setFixedSize] = useState(1);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<string[]>([]);

  const reset = () => {
    setFile(null);
    setMeta(null);
    setThumbs([]);
    setRangeText('');
    setResult([]);
    setError('');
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
      // 缩略图按页逐张出，不阻塞主流程；页数多时用户能边看边等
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

  // 范围框与缩略图点选双向同步：改文字会重画勾选状态
  const parsed = meta
    ? parsePageRange(rangeText, meta.pageCount)
    : { pages: [], skipped: [] };
  const selected = new Set(parsed.pages);

  const togglePage = (idx: number) => {
    const next = new Set(selected);
    if (next.has(idx)) next.delete(idx);
    else next.add(idx);
    setRangeText(formatPageRange([...next]));
  };

  // 缩略图太多时只画前 60 页，避免超大文档卡住界面
  const showCount = meta ? Math.min(meta.pageCount, 60) : 0;

  useEffect(() => {
    if (meta && fixedSize > meta.pageCount) setFixedSize(1);
  }, [meta, fixedSize]);

  /** 把一批页下标导出成独立 PDF。 */
  const exportPages = async (pages: number[], suffix: string) => {
    if (!file || !pages.length) return;
    const { PDFDocument } = await loadPdfLib();
    const src = await PDFDocument.load(await readFileBuffer(file));
    const out = await PDFDocument.create();
    const copied = await out.copyPages(src, pages);
    copied.forEach((p) => out.addPage(p));
    const bytes = await out.save();
    const name = `${baseName(file.name)}${suffix}.pdf`;
    downloadBytes(bytes, name);
    return name;
  };

  const run = async () => {
    if (!file || !meta) return;
    setBusy(true);
    setError('');
    const names: string[] = [];
    try {
      if (mode === 'range') {
        if (!parsed.pages.length) {
          setError('请先输入页码范围，或在缩略图上点选页面');
          setBusy(false);
          return;
        }
        const n = await exportPages(
          parsed.pages,
          `-第${formatPageRange(parsed.pages).replace(/\s/g, '')}页`,
        );
        if (n) names.push(n);
      } else if (mode === 'each') {
        // 逐页导出：浏览器会连弹多个下载，部分浏览器会拦截，所以分批提示
        for (let i = 0; i < meta.pageCount; i++) {
          const n = await exportPages([i], `-第${i + 1}页`);
          if (n) names.push(n);
          await new Promise((r) => setTimeout(r, 350));
        }
      } else {
        for (let start = 0; start < meta.pageCount; start += fixedSize) {
          const pages: number[] = [];
          for (let i = start; i < Math.min(start + fixedSize, meta.pageCount); i++)
            pages.push(i);
          const n = await exportPages(
            pages,
            `-第${start + 1}${pages.length > 1 ? '-' + (start + pages.length) : ''}页`,
          );
          if (n) names.push(n);
          await new Promise((r) => setTimeout(r, 350));
        }
      }
      setResult(names);
    } catch (e) {
      setError(e instanceof Error ? e.message : '拆分失败');
    } finally {
      setBusy(false);
    }
  };

  const groups =
    mode === 'each'
      ? meta?.pageCount ?? 0
      : mode === 'fixed'
        ? Math.ceil((meta?.pageCount ?? 0) / Math.max(1, fixedSize))
        : parsed.pages.length
          ? 1
          : 0;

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

          <div class="flex flex-wrap gap-2">
            {(
              [
                ['range', '提取指定页'],
                ['each', '每页一个文件'],
                ['fixed', '每 N 页一个文件'],
              ] as [Mode, string][]
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                class={`btn btn-sm ${mode === m ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => {
                  setMode(m);
                  setResult([]);
                  setError('');
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {mode === 'range' && (
            <div class="space-y-2">
              <label class="form-control w-full">
                <span class="label-text mb-1 text-sm">
                  页码范围，例如 <code>1-3, 5, 8-10</code>
                </span>
                <input
                  type="text"
                  class="input input-bordered w-full"
                  placeholder={`1-${meta.pageCount}`}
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
                已选 {parsed.pages.length} 页。也可以直接在下面点缩略图勾选。
              </p>
            </div>
          )}

          {mode === 'each' && (
            <p class="text-xs opacity-70">
              会拆成 {meta.pageCount} 个文件，每页一个。浏览器可能提示「允许下载多个文件」，点允许即可。
            </p>
          )}

          {mode === 'fixed' && (
            <label class="form-control w-full max-w-xs">
              <span class="label-text mb-1 text-sm">每几个页合成一个文件</span>
              <input
                type="number"
                min={1}
                max={meta.pageCount}
                class="input input-bordered w-full"
                value={fixedSize}
                onInput={(e) => {
                  const v = parseInt((e.target as HTMLInputElement).value, 10);
                  setFixedSize(Number.isNaN(v) || v < 1 ? 1 : v);
                }}
              />
            </label>
          )}

          {mode === 'range' && showCount > 0 && (
            <div class="max-h-96 overflow-y-auto rounded-xl border border-base-300 p-3">
              <div class="grid grid-cols-3 gap-3 sm:grid-cols-5 md:grid-cols-6">
                {thumbs.slice(0, showCount).map((src, i) => {
                  const on = selected.has(i);
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => togglePage(i)}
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
                  文档共 {meta.pageCount} 页，这里只显示前 {showCount} 页。超出部分请用页码范围输入。
                </p>
              )}
            </div>
          )}

          <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-base-200 px-4 py-3">
            <span class="text-sm">
              将生成 <span class="font-medium">{groups}</span> 个文件
            </span>
            <button
              type="button"
              class="btn btn-sm btn-primary"
              disabled={busy || groups === 0}
              onClick={run}
            >
              {busy ? '处理中…' : '开始拆分'}
            </button>
          </div>
        </>
      )}

      {result.length > 0 && (
        <div class="rounded-xl bg-success/10 px-4 py-3 text-sm">
          <p class="mb-1">
            已生成 {result.length} 个文件，浏览器已开始下载：
          </p>
          <ul class="list-inside list-disc space-y-0.5 text-xs opacity-80">
            {result.slice(0, 8).map((n) => (
              <li key={n}>{n}</li>
            ))}
            {result.length > 8 && <li>…等共 {result.length} 个</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
