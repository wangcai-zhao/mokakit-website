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

export default function PdfDeletePagesTool() {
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
  const marked = new Set(parsed.pages);
  const showCount = meta ? Math.min(meta.pageCount, 60) : 0;
  const keepCount = meta ? meta.pageCount - parsed.pages.length : 0;

  const toggle = (idx: number) => {
    const next = new Set(marked);
    if (next.has(idx)) next.delete(idx);
    else next.add(idx);
    setRangeText(formatPageRange([...next]));
    setDone('');
  };

  const run = async () => {
    if (!file || !meta) return;
    if (!parsed.pages.length) {
      setError('请先点选要删除的页面，或输入页码');
      return;
    }
    if (keepCount === 0) {
      setError('不能删掉全部页面，至少保留一页');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { PDFDocument } = await loadPdfLib();
      const doc = await PDFDocument.load(await readFileBuffer(file));
      // 从后往前删，避免下标错位
      [...parsed.pages].sort((a, b) => b - a).forEach((i) => doc.removePage(i));
      const bytes = await doc.save();
      const name = `${baseName(file.name)}-已删${parsed.pages.length}页.pdf`;
      downloadBytes(bytes, name);
      setDone(name);
    } catch (e) {
      setError(e instanceof Error ? e.message : '删除失败');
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
                要删除的页码，例如 <code>2, 5, 9-11</code>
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
                已标记删除 {parsed.pages.length} 页，将保留 {keepCount} 页
              </span>
              {parsed.pages.length > 0 && (
                <button
                  type="button"
                  class="btn btn-xs btn-ghost"
                  onClick={() => setRangeText('')}
                >
                  清空标记
                </button>
              )}
            </div>
          </div>

          <div class="max-h-96 overflow-y-auto rounded-xl border border-base-300 p-3">
            <div class="grid grid-cols-3 gap-3 sm:grid-cols-5 md:grid-cols-6">
              {thumbs.slice(0, showCount).map((src, i) => {
                const del = marked.has(i);
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => toggle(i)}
                    class={`group relative rounded-lg border p-1 text-center transition ${
                      del
                        ? 'border-error bg-error/10'
                        : 'border-base-300 hover:border-base-content/30'
                    }`}
                  >
                    {src ? (
                      <img
                        src={src}
                        alt={`第 ${i + 1} 页`}
                        class={`mx-auto h-24 w-full rounded bg-white object-contain transition ${
                          del ? 'opacity-30 grayscale' : ''
                        }`}
                      />
                    ) : (
                      <div class="flex h-24 w-full items-center justify-center rounded bg-base-200 text-xs opacity-40">
                        {loading ? '渲染中' : '—'}
                      </div>
                    )}
                    <span
                      class={`mt-1 block text-xs ${del ? 'line-through opacity-60' : ''}`}
                    >
                      {i + 1}
                    </span>
                    {del && (
                      <span class="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-error text-[10px] text-error-content">
                        ✕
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
              删除 <span class="font-medium">{parsed.pages.length}</span> 页 →
              保留 <span class="font-medium">{keepCount}</span> 页
            </span>
            <button
              type="button"
              class="btn btn-sm btn-error"
              disabled={busy || parsed.pages.length === 0 || keepCount === 0}
              onClick={run}
            >
              {busy ? '处理中…' : '删除并下载'}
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
