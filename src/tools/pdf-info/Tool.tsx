import { useState } from 'preact/hooks';
import PdfDropzone from '@/tools/_shared/PdfDropzone';
import {
  loadPdfLib,
  loadPdfInfo,
  readFileBuffer,
  renderThumbnail,
  formatBytes,
  type PdfMeta,
} from '@/tools/_shared/pdf-engine';

interface PageSize {
  w: number;
  h: number;
  rotation: number;
}

const A4: [number, number] = [595.28, 841.89];

/** 判断页面接近哪种标准纸张。差 2pt 以内算命中。 */
function paperOf(w: number, h: number): string {
  const a = Math.min(w, h);
  const b = Math.max(w, h);
  const hit = (name: string, pw: number, ph: number) =>
    Math.abs(a - pw) < 2 && Math.abs(b - ph) < 2 ? name : '';
  return (
    hit('A4', ...A4) ||
    hit('A3', 841.89, 1190.55) ||
    hit('A5', 419.53, 595.28) ||
    hit('Letter', 612, 792) ||
    hit('Legal', 612, 1008) ||
    ''
  );
}

export default function PdfInfoTool() {
  const [file, setFile] = useState<File | null>(null);
  const [meta, setMeta] = useState<PdfMeta | null>(null);
  const [pages, setPages] = useState<PageSize[]>([]);
  const [thumb, setThumb] = useState('');
  const [showPages, setShowPages] = useState(false);
  const [error, setError] = useState('');

  const reset = () => {
    setFile(null);
    setMeta(null);
    setPages([]);
    setThumb('');
    setShowPages(false);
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
    try {
      const info = await loadPdfInfo(f);
      setMeta(info);

      // 逐页尺寸要重新打开文档读，单独一次
      const { PDFDocument } = await loadPdfLib();
      const doc = await PDFDocument.load(await readFileBuffer(f));
      setPages(
        doc.getPages().map((p) => {
          const s = p.getSize();
          return { w: s.width, h: s.height, rotation: p.getRotation().angle };
        }),
      );
      setThumb(await renderThumbnail(f, 0, 180).catch(() => ''));
    } catch (e) {
      setError(e instanceof Error ? e.message : '读取失败');
      setFile(null);
      setMeta(null);
    }
  };

  const rows: [string, string][] = meta
    ? [
        ['页数', `${meta.pageCount} 页`],
        ['文件大小', formatBytes(file?.size ?? 0)],
        [
          '首页尺寸',
          meta.firstPage
            ? `${meta.firstPage.width.toFixed(1)} × ${meta.firstPage.height.toFixed(1)} pt${paperOf(meta.firstPage.width, meta.firstPage.height) ? `（${paperOf(meta.firstPage.width, meta.firstPage.height)}）` : ''}`
            : '—',
        ],
        ['加密状态', '未加密'],
        ['标题', meta.title || '（未填写）'],
        ['作者', meta.author || '（未填写）'],
        ['主题', meta.subject || '（未填写）'],
        ['关键词', meta.keywords || '（未填写）'],
        ['创建程序', meta.creator || '（未填写）'],
        ['生成程序', meta.producer || '（未填写）'],
      ]
    : [];

  const uniform =
    pages.length > 1 &&
    pages.every(
      (p) =>
        Math.abs(p.w - pages[0].w) < 0.5 && Math.abs(p.h - pages[0].h) < 0.5,
    );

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
            <span class="truncate">{file.name}</span>
            <button type="button" class="btn btn-xs btn-ghost" onClick={reset}>
              换一个文件
            </button>
          </div>

          <div class="grid gap-4 md:grid-cols-[180px_1fr]">
            {thumb && (
              <div class="flex flex-col items-center gap-2">
                <img
                  src={thumb}
                  alt="首页预览"
                  class="w-full max-w-[180px] rounded border border-base-300 bg-white"
                />
                <span class="text-xs opacity-60">首页预览</span>
              </div>
            )}

            <div class="overflow-x-auto">
              <table class="table table-sm">
                <tbody>
                  {rows.map(([k, v]) => (
                    <tr key={k}>
                      <th class="w-28 whitespace-nowrap text-xs opacity-70">
                        {k}
                      </th>
                      <td class="text-sm">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {pages.length > 0 && (
            <div class="space-y-2">
              <button
                type="button"
                class="btn btn-sm btn-ghost"
                onClick={() => setShowPages(!showPages)}
              >
                {showPages ? '收起' : '查看'}每页尺寸（{pages.length} 页）
              </button>

              {uniform && !showPages && (
                <p class="text-xs opacity-60">
                  所有页面尺寸一致，都是 {pages[0].w.toFixed(1)} ×{' '}
                  {pages[0].h.toFixed(1)} pt。
                </p>
              )}

              {showPages && (
                <div class="max-h-72 overflow-y-auto rounded-xl border border-base-300">
                  <table class="table table-xs">
                    <thead>
                      <tr>
                        <th>页</th>
                        <th>宽 (pt)</th>
                        <th>高 (pt)</th>
                        <th>纸张</th>
                        <th>旋转</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pages.map((p, i) => (
                        <tr key={i}>
                          <td>{i + 1}</td>
                          <td>{p.w.toFixed(1)}</td>
                          <td>{p.h.toFixed(1)}</td>
                          <td>{paperOf(p.w, p.h) || '自定义'}</td>
                          <td>{p.rotation ? `${p.rotation}°` : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
