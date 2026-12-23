import { useState } from 'preact/hooks';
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

export default function PdfExtractPagesTool() {
  const [file, setFile] = useState<File | null>(null);
  const [meta, setMeta] = useState<PdfMeta | null>(null);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [rangeText, setRangeText] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  const reset = () => {
    setFile(null);
    setMeta(null);
    setThumbs([]);
    setRangeText('');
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

  const toggle = (idx: number) => {
    const next = new Set(picked);
    if (next.has(idx)) next.delete(idx);
    else next.add(idx);
    setRangeText(formatPageRange([...next]));
    setDone('');
  };

  const selectAll = () => {
    if (!meta) return;
    setRangeText(`1-${meta.pageCount}`);
    setDone('');
  };

  const run = async () => {
    if (!file || !meta) return;
    if (!parsed.pages.length) {
      setError('请先点选要保留的页面，或输入页码');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { PDFDocument } = await loadPdfLib();
      const src = await PDFDocument.load(await readFileBuffer(file));
      const out = await PDFDocument.create();
      const copied = await out.copyPages(src, parsed.pages);
      copied.forEach((p) => out.addPage(p));
      const bytes = await out.save();
      const name = `${baseName(file.name)}-提取${parsed.pages.length}页.pdf`;
      downloadBytes(bytes, name);
      setDone(name);
    } catch (e) {
      setError(e instanceof Error ? e.message : '提取失败');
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

          <div class="space-y-2">
            <label class="form-control w-full">
              <span class="label-text mb-1 text-sm">
                要保留的页码，例如 <code>1, 5, 8-10</code>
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
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs opacity-60">
                已选 {parsed.pages.length} / {meta.pageCount} 页
              </span>
              <button type="button" class="btn btn-xs btn-ghost" onClick={selectAll}>
                全选
              </button>
              {parsed.pages.length > 0 && (
                <button
                  type="button"
                  class="btn btn-xs btn-ghost"
                  onClick={() => setRangeText('')}
                >
                  清空
                </button>
              )}
            </div>
          </div>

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
                        : 'border-base-300 opacity-60 hover:opacity-100'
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

          <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-base-200 px-4 py-3">
            <span class="text-sm">
              将导出 <span class="font-medium">{parsed.pages.length}</span> 页
            </span>
            <button
              type="button"
              class="btn btn-sm btn-primary"
              disabled={busy || parsed.pages.length === 0}
              onClick={run}
            >
              {busy ? '处理中…' : '提取并下载'}
            </button>
          </div>
        </>
      )}

      {done && (
        <p class="rounded-xl bg-success/10 px-4 py-3 text-sm">
          已生成 <span class="font-medium">{done}</span>，浏览器已开始下载。
          原文件没有被改动。
        </p>
      )}
    </div>
  );
}
