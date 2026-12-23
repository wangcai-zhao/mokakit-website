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
  nextRotation,
  type PdfMeta,
  type Rotation,
} from '@/tools/_shared/pdf-engine';

export default function PdfRotateTool() {
  const [file, setFile] = useState<File | null>(null);
  const [meta, setMeta] = useState<PdfMeta | null>(null);
  const [thumbs, setThumbs] = useState<string[]>([]);
  /** 每页的累计旋转角（不含原文档自带角度） */
  const [rot, setRot] = useState<Rotation[]>([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  const reset = () => {
    setFile(null);
    setMeta(null);
    setThumbs([]);
    setRot([]);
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
      setRot(new Array(info.pageCount).fill(0) as Rotation[]);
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

  const rotateOne = (i: number) => {
    setRot((prev) => prev.map((r, idx) => (idx === i ? nextRotation(r) : r)));
    setDone('');
  };

  const rotateAll = (dir: 'cw' | 'ccw') => {
    setRot((prev) =>
      prev.map((r) =>
        dir === 'cw' ? nextRotation(r) : (((r + 270) % 360) as Rotation),
      ),
    );
    setDone('');
  };

  const clearAll = () => {
    setRot((prev) => prev.map(() => 0 as Rotation));
    setDone('');
  };

  const changed = rot.filter((r) => r !== 0).length;
  const showCount = meta ? Math.min(meta.pageCount, 60) : 0;

  const run = async () => {
    if (!file || !meta) return;
    setBusy(true);
    setError('');
    try {
      const { PDFDocument, degrees } = await loadPdfLib();
      const doc = await PDFDocument.load(await readFileBuffer(file));
      doc.getPages().forEach((page, i) => {
        const add = rot[i] ?? 0;
        if (!add) return;
        // 在原角度上累加，不能覆盖 —— 原文档可能自带旋转标记
        const cur = page.getRotation().angle;
        page.setRotation(degrees((cur + add) % 360));
      });
      const bytes = await doc.save();
      const name = `${baseName(file.name)}-旋转.pdf`;
      downloadBytes(bytes, name);
      setDone(name);
    } catch (e) {
      setError(e instanceof Error ? e.message : '旋转失败');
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

          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              class="btn btn-sm"
              onClick={() => rotateAll('ccw')}
            >
              全部左转 90°
            </button>
            <button
              type="button"
              class="btn btn-sm"
              onClick={() => rotateAll('cw')}
            >
              全部右转 90°
            </button>
            <button
              type="button"
              class="btn btn-sm btn-ghost"
              disabled={changed === 0}
              onClick={clearAll}
            >
              还原
            </button>
            <span class="ml-auto text-xs opacity-60">
              点单页缩略图可单独旋转，角度会叠加
            </span>
          </div>

          <div class="max-h-96 overflow-y-auto rounded-xl border border-base-300 p-3">
            <div class="grid grid-cols-3 gap-3 sm:grid-cols-5 md:grid-cols-6">
              {thumbs.slice(0, showCount).map((src, i) => {
                const angle = rot[i] ?? 0;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => rotateOne(i)}
                    class={`group relative rounded-lg border p-1 text-center transition ${
                      angle
                        ? 'border-primary bg-primary/10'
                        : 'border-base-300 hover:border-base-content/30'
                    }`}
                  >
                    {src ? (
                      <img
                        src={src}
                        alt={`第 ${i + 1} 页`}
                        style={{ transform: `rotate(${angle}deg)` }}
                        class="mx-auto h-24 w-full rounded bg-white object-contain transition-transform"
                      />
                    ) : (
                      <div class="flex h-24 w-full items-center justify-center rounded bg-base-200 text-xs opacity-40">
                        {loading ? '渲染中' : '—'}
                      </div>
                    )}
                    <span class="mt-1 block text-xs">
                      {i + 1}
                      {angle ? ` · ${angle}°` : ''}
                    </span>
                  </button>
                );
              })}
            </div>
            {meta.pageCount > showCount && (
              <p class="mt-3 text-center text-xs opacity-60">
                文档共 {meta.pageCount} 页，这里只显示前 {showCount} 页。超出部分请先用拆分工具分开处理。
              </p>
            )}
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-base-200 px-4 py-3">
            <span class="text-sm">
              已调整 <span class="font-medium">{changed}</span> 页
            </span>
            <button
              type="button"
              class="btn btn-sm btn-primary"
              disabled={busy || changed === 0}
              onClick={run}
            >
              {busy ? '处理中…' : '保存旋转后的 PDF'}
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
